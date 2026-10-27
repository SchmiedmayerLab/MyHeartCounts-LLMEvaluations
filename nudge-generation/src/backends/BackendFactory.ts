//
// This source file is part of the My Heart Counts LLM Evaluations open-source project
//
// SPDX-FileCopyrightText: 2025-2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { AnthropicBackend } from "./AnthropicBackend.js";
import { GeminiBackend } from "./GeminiBackend.js";
import { HuggingFacePythonBackend } from "./HuggingFacePythonBackend.js";
import { type ModelBackend } from "./ModelBackend.js";
import { OpenAIBackend } from "./OpenAIBackend.js";
import { SecureGPTBackend } from "./SecureGPTBackend.js";
import { StanfordAIGatewayBackend } from "./StanfordAIGatewayBackend.js";
import { type ModelConfig } from "../config/models.js";

const createBackend = (
  config: ModelConfig,
  openAIApiKey?: string,
  pythonServiceUrl?: string,
  secureGPTApiKey?: string,
  geminiApiKey?: string,
  anthropicApiKey?: string,
  stanfordAIGatewayApiKey?: string,
): ModelBackend => {
  switch (config.provider) {
    case "openai":
      if (!openAIApiKey) {
        throw new Error("OpenAI API key is required for OpenAI models");
      }
      return new OpenAIBackend(config, openAIApiKey);
    case "huggingface":
      return new HuggingFacePythonBackend(config, pythonServiceUrl);
    case "securegpt":
      if (!secureGPTApiKey) {
        throw new Error("SecureGPT API key is required for SecureGPT models");
      }
      return new SecureGPTBackend(config, secureGPTApiKey);
    case "gemini":
      if (!geminiApiKey) {
        throw new Error("Gemini API key is required for Gemini models");
      }
      return new GeminiBackend(config, geminiApiKey);
    case "anthropic":
      if (!anthropicApiKey) {
        throw new Error("Anthropic API key is required for Anthropic models");
      }
      return new AnthropicBackend(config, anthropicApiKey);
    case "stanford-ai-gateway":
      if (!stanfordAIGatewayApiKey) {
        throw new Error(
          "Stanford AI Gateway API key is required for Stanford AI Gateway models",
        );
      }
      return new StanfordAIGatewayBackend(config, stanfordAIGatewayApiKey);
    default: {
      const _exhaustive: never = config.provider;
      throw new Error(`Unsupported provider: ${String(_exhaustive)}`);
    }
  }
};

export const BackendFactory = {
  create: createBackend,
};
