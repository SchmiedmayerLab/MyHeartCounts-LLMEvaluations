//
// This source file is part of the My Heart Counts LLM Evaluations open-source project
//
// SPDX-FileCopyrightText: 2025-2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { appendFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema";
import {
  type ModelBackend,
  type GenerateOptions,
  type BatchPrompt,
  type BatchOutcome,
} from "./ModelBackend.js";
import { type ModelConfig } from "../config/models.js";
import { NUDGE_MESSAGES_JSON_SCHEMA } from "../config/nudgeResponseSchema.js";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

const BATCH_POLL_INTERVAL_MS = 30_000;

export class AnthropicBackend implements ModelBackend {
  readonly modelId: string;
  readonly provider = "anthropic" as const;
  private anthropic: Anthropic;
  // Unset means the model's own default effort (Opus 5.5 and Haiku 5.5: "medium",
  // Sonnet 5.5: "high"), matching how the other backends leave reasoning at default.
  private effort: Effort | undefined;

  constructor(config: ModelConfig, apiKey: string) {
    this.modelId = config.id;
    this.effort = config.config?.effort as Effort | undefined;
    // Retries are handled by the SDK (429/5xx/connection errors).
    this.anthropic = new Anthropic({ apiKey, maxRetries: 4 });
  }

  // Shared by the synchronous and batch paths so both send identical request bodies.
  private buildRequest(
    prompt: string,
    options?: GenerateOptions,
  ): Anthropic.MessageCreateParamsNonStreaming {
    const responseSchema =
      typeof options?.response_format === "object" ?
        (
          options.response_format as {
            type: string;
            json_schema: { name: string; schema: Record<string, unknown> };
          }
        ).json_schema.schema
      : (NUDGE_MESSAGES_JSON_SCHEMA as unknown as Record<string, unknown>);

    // Thinking is always on for the 5.5 models and shares max_tokens with the answer,
    // so leave more headroom than the other backends.
    const maxTokens =
      options?.maxTokens ? Math.max(options.maxTokens, 16000) : 16000;

    // temperature is intentionally not sent: the Messages API rejects sampling
    // parameters as of API version 2026-10-21.
    return {
      model: this.modelId,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
      output_config: {
        ...(this.effort ? { effort: this.effort } : {}),
        // Moves constraints structured outputs can't enforce (e.g. minItems: 7)
        // into the schema descriptions instead of rejecting the request.
        format: jsonSchemaOutputFormat(
          responseSchema as Parameters<typeof jsonSchemaOutputFormat>[0],
        ),
      },
    };
  }

  // Shared by both paths: logs usage, rejects refusals/truncation, returns the text.
  private readResponse(
    response: Anthropic.Message,
    maxTokens: number,
    batch: boolean,
  ): string {
    // Optional per-call token log (JSONL) for cost accounting across a batch run.
    // `batch: true` rows are billed at the Batch API's discounted rate.
    const usageLogPath = process.env.ANTHROPIC_USAGE_LOG;
    if (usageLogPath) {
      appendFileSync(
        usageLogPath,
        JSON.stringify({
          timestamp: new Date().toISOString(),
          model: this.modelId,
          batch,
          stopReason: response.stop_reason,
          usage: response.usage,
        }) + "\n",
      );
    }

    // No refusal fallback on purpose: a nudge written by a fallback model would be
    // attributed to the wrong generator/judge in the experiment results.
    if (response.stop_reason === "refusal") {
      throw new Error(
        `Anthropic refused the request (category: ${response.stop_details?.category ?? "unknown"})`,
      );
    }
    if (response.stop_reason === "max_tokens") {
      throw new Error(
        `Anthropic response truncated at max_tokens=${maxTokens}`,
      );
    }

    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");
    if (!text) {
      throw new Error("Anthropic returned an empty response");
    }
    return text;
  }

  async generate(prompt: string, options?: GenerateOptions): Promise<string> {
    const timeout: number =
      typeof options?.timeout === "number" ? options.timeout : 120000;
    const request = this.buildRequest(prompt, options);
    const response = await this.anthropic.messages.create(request, {
      timeout,
    });
    return this.readResponse(response, request.max_tokens, false);
  }

  async generateBatch(
    prompts: BatchPrompt[],
    options?: GenerateOptions,
  ): Promise<Map<string, BatchOutcome>> {
    const requests = prompts.map(({ customId, prompt }) => ({
      custom_id: customId,
      params: this.buildRequest(prompt, options),
    }));
    const maxTokensById = new Map(
      requests.map((request) => [request.custom_id, request.params.max_tokens]),
    );

    let batch = await this.anthropic.messages.batches.create({ requests });
    console.log(
      `Submitted Anthropic message batch ${batch.id} (${requests.length} requests, expires ${batch.expires_at})`,
    );

    while (batch.processing_status !== "ended") {
      await new Promise((resolve) =>
        setTimeout(resolve, BATCH_POLL_INTERVAL_MS),
      );
      batch = await this.anthropic.messages.batches.retrieve(batch.id);
      const counts = batch.request_counts;
      console.log(
        `Batch ${batch.id}: ${batch.processing_status} (processing=${counts.processing}, succeeded=${counts.succeeded}, errored=${counts.errored}, canceled=${counts.canceled}, expired=${counts.expired})`,
      );
    }

    // Results arrive in any order; key them by custom_id.
    const outcomes = new Map<string, BatchOutcome>();
    for await (const entry of await this.anthropic.messages.batches.results(
      batch.id,
    )) {
      const { result } = entry;
      if (result.type === "succeeded") {
        try {
          outcomes.set(entry.custom_id, {
            text: this.readResponse(
              result.message,
              maxTokensById.get(entry.custom_id) ?? 0,
              true,
            ),
          });
        } catch (error) {
          outcomes.set(entry.custom_id, {
            error: error instanceof Error ? error.message : String(error),
          });
        }
      } else if (result.type === "errored") {
        outcomes.set(entry.custom_id, {
          error: `Batch request errored: ${result.error.error.type}: ${result.error.error.message}`,
        });
      } else {
        outcomes.set(entry.custom_id, {
          error: `Batch request ${result.type}`,
        });
      }
    }
    return outcomes;
  }

  supportsModel(modelId: string): boolean {
    return modelId === this.modelId;
  }
}
