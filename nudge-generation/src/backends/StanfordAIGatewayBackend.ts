//
// This source file is part of the My Heart Counts LLM Evaluations open-source project
//
// SPDX-FileCopyrightText: 2025-2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { appendFileSync } from "node:fs";
import { OpenAI } from "openai";
import { type ModelBackend, type GenerateOptions } from "./ModelBackend.js";
import { type ModelConfig } from "../config/models.js";
import {
  NUDGE_MESSAGES_JSON_SCHEMA,
  NUDGE_MESSAGES_SCHEMA_NAME,
} from "../config/nudgeResponseSchema.js";

const STANFORD_AI_GATEWAY_BASE_URL = "https://aiapi-prod.stanford.edu/v1";

// Stanford's AI API Gateway (KB00019978) exposes OpenAI, Anthropic, Google and other
// providers' models behind one OpenAI-compatible chat completions endpoint, so this
// reuses the OpenAI client with the gateway's base URL.
export class StanfordAIGatewayBackend implements ModelBackend {
  readonly modelId: string;
  readonly provider = "stanford-ai-gateway" as const;
  private client: OpenAI;
  // The gateway's own model name, which differs from `modelId` so these configs don't
  // collide with the same models reached through their direct-provider backends.
  private gatewayModel: string;

  constructor(config: ModelConfig, apiKey: string) {
    this.modelId = config.id;
    this.gatewayModel =
      typeof config.config?.gatewayModel === "string" ?
        config.config.gatewayModel
      : config.id;
    this.client = new OpenAI({
      apiKey,
      baseURL: config.config?.endpoint ?? STANFORD_AI_GATEWAY_BASE_URL,
    });
  }

  async generate(prompt: string, options?: GenerateOptions): Promise<string> {
    const timeout: number =
      typeof options?.timeout === "number" ? options.timeout : 120000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const responseFormat =
        typeof options?.response_format === "object" ?
          (options.response_format as
            | {
                type: "json_schema";
                json_schema: {
                  name: string;
                  schema: Record<string, unknown>;
                };
              }
            | undefined)
        : undefined;

      // reasoning_effort is not sent, so every model runs at its default reasoning.
      // Reasoning tokens share this budget, hence the same headroom as AnthropicBackend.
      const response = await this.client.chat.completions.create(
        {
          model: this.gatewayModel,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          max_completion_tokens:
            options?.maxTokens ? Math.max(options.maxTokens, 16000) : 16000,
          // temperature is intentionally not sent: none of the gateway models honor it.
          // Claude 5.5 rejects it, Gemini 3.7 Flash ignores it, and Kimi K3 fixes it at 1.0.
          response_format: responseFormat ?? {
            type: "json_schema",
            json_schema: {
              name: NUDGE_MESSAGES_SCHEMA_NAME,
              schema: NUDGE_MESSAGES_JSON_SCHEMA,
            },
          },
        },
        {
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);
      // Optional per-call token log (JSONL) for cost accounting, as in AnthropicBackend.
      // `usage` includes reasoning tokens where the gateway reports them.
      const usageLogPath = process.env.STANFORD_AI_GATEWAY_USAGE_LOG;
      if (usageLogPath) {
        appendFileSync(
          usageLogPath,
          JSON.stringify({
            timestamp: new Date().toISOString(),
            model: this.modelId,
            gatewayModel: this.gatewayModel,
            finishReason: response.choices[0]?.finish_reason,
            usage: response.usage,
          }) + "\n",
        );
      }
      const choice = response.choices[0];
      if (choice.finish_reason === "length") {
        throw new Error("Stanford AI Gateway response truncated at max tokens");
      }
      return choice.message.content ?? "";
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error) {
        if (error.name === "AbortError") {
          throw new Error(`Request timeout after ${timeout / 1000} seconds`, {
            cause: error,
          });
        }
        throw error;
      }
      throw new Error(`Unknown error: ${String(error)}`, { cause: error });
    }
  }

  supportsModel(modelId: string): boolean {
    return modelId === this.modelId;
  }
}
