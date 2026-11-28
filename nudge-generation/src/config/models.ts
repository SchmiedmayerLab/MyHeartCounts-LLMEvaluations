//
// This source file is part of the My Heart Counts LLM Evaluations open-source project
//
// SPDX-FileCopyrightText: 2025-2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { type ModelProvider } from "../backends/ModelBackend.js";

export interface ModelConfig {
  id: string;
  provider: ModelProvider;
  displayName: string;
  quantization?: string;
  size?: string;
  enabled: boolean;
  config?: {
    apiKey?: string; // For API-based providers
    endpoint?: string; // For local/remote services
    timeout?: number; // Generation timeout in seconds
    apiVersion?: string;
    deploymentName?: string;
    [key: string]: unknown; // Allow provider-specific options
  };
}

export const MODEL_CONFIGS: ModelConfig[] = [
  // OpenAI models
  {
    id: "gpt-5.4-2026-03-05",
    provider: "openai",
    displayName: "GPT-5.4",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "gpt-5.2-2025-12-11",
    provider: "openai",
    displayName: "GPT-5.2",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  // MLX models
  {
    id: "mlx-community/Llama-3.2-1B-Instruct-4bit",
    provider: "huggingface",
    displayName: "Llama 3.2 1B Instruct 4bit",
    quantization: "4bit",
    size: "1B",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/Llama-3.2-3B-Instruct-4bit",
    provider: "huggingface",
    displayName: "Llama 3.2 3B Instruct 4bit",
    quantization: "4bit",
    size: "3B",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  {
    id: "mlx-community/Phi-4-mini-instruct-4bit",
    provider: "huggingface",
    displayName: "Phi-4 Mini Instruct 4bit",
    quantization: "4bit",
    size: "1B",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/gemma-3-270m-it-4bit",
    provider: "huggingface",
    displayName: "Gemma 3 270M IT 4bit",
    quantization: "4bit",
    size: "270M",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/gemma-3-1b-it-qat-4bit",
    provider: "huggingface",
    displayName: "Gemma 3 1B IT QAT 4bit",
    quantization: "qat-4bit",
    size: "1B",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/gemma-3-4b-it-qat-4bit",
    provider: "huggingface",
    displayName: "Gemma 3 4B IT QAT 4bit",
    quantization: "qat-4bit",
    size: "4B",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  {
    id: "mlx-community/Qwen2.5-0.5B-Instruct-4bit",
    provider: "huggingface",
    displayName: "Qwen2.5 0.5B Instruct 4bit",
    quantization: "4bit",
    size: "0.5B",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/Qwen2.5-1.5B-Instruct-4bit",
    provider: "huggingface",
    displayName: "Qwen2.5 1.5B Instruct 4bit",
    quantization: "4bit",
    size: "1.5B",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/Qwen2.5-3B-Instruct-4bit",
    provider: "huggingface",
    displayName: "Qwen2.5 3B Instruct 4bit",
    quantization: "4bit",
    size: "3B",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  {
    id: "mlx-community/Qwen3-4B-Instruct-2507-4bit",
    provider: "huggingface",
    displayName: "Qwen3 4B Instruct 4bit",
    quantization: "4bit",
    size: "4B",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  {
    id: "mlx-community/DeepSeek-R1-Distill-Qwen-1.5B-4bit",
    provider: "huggingface",
    displayName: "DeepSeek R1 Distill Qwen 1.5B 4bit",
    quantization: "4bit",
    size: "1.5B",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/Ministral-3-3B-Instruct-2512-4bit",
    provider: "huggingface",
    displayName: "Ministral 3 3B Instruct 4bit",
    quantization: "4bit",
    size: "3B",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  {
    id: "mlx-community/SmolLM2-360M-Instruct",
    provider: "huggingface",
    displayName: "SmolLM2 360M Instruct",
    size: "360M",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/SmolLM2-1.7B-Instruct",
    provider: "huggingface",
    displayName: "SmolLM2 1.7B Instruct",
    size: "1.7B",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "mlx-community/SmolLM3-3B-4bit",
    provider: "huggingface",
    displayName: "SmolLM3 3B 4bit",
    quantization: "4bit",
    size: "3B",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  {
    id: "SriyaM/MHC-Coach",
    provider: "huggingface",
    displayName: "MHC-Coach",
    size: "70B",
    enabled: true,
    config: {
      timeout: 300,
    },
  },
  // SecureGPT models
  {
    id: "gpt-5",
    provider: "securegpt",
    displayName: "SecureGPT GPT-5",
    enabled: true,
    config: {
      timeout: 120,
      deploymentName: "gpt-5",
      apiVersion: "2024-12-01-preview",
    },
  },
  {
    id: "gpt-5-mini",
    provider: "securegpt",
    displayName: "SecureGPT GPT-5 Mini",
    enabled: true,
    config: {
      timeout: 120,
      deploymentName: "gpt-5-mini",
      apiVersion: "2024-12-01-preview",
    },
  },
  {
    id: "gpt-5-nano",
    provider: "securegpt",
    displayName: "SecureGPT GPT-5 Nano",
    enabled: true,
    config: {
      timeout: 120,
      deploymentName: "gpt-5-nano",
      apiVersion: "2024-12-01-preview",
    },
  },
  {
    id: "securegpt-gemini-2.5-pro",
    provider: "securegpt",
    displayName: "SecureGPT Gemini 2.5 Pro",
    enabled: true,
    config: {
      timeout: 120,
      endpoint:
        "https://apim.stanfordhealthcare.org/gemini-25-pro/gemini-25-pro",
    },
  },
  {
    id: "llama4-maverick",
    provider: "securegpt",
    displayName: "SecureGPT Llama 4 Maverick",
    enabled: true,
    config: {
      timeout: 120,
      endpoint:
        "https://apim.stanfordhealthcare.org/llama4-maverick/v1/chat/completions",
    },
  },
  // Gemini Developer API models
  {
    id: "gemini-2.5-pro",
    provider: "gemini",
    displayName: "Gemini 2.5 Pro",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  {
    id: "gemini-3.5-flash",
    provider: "gemini",
    displayName: "Gemini 3.5 Flash",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  {
    id: "gemini-3.1-pro-preview",
    provider: "gemini",
    displayName: "Gemini 3.1 Pro Preview",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  // Anthropic Claude API models (model-default effort; set config.effort to override)
  {
    id: "claude-opus-5-5",
    provider: "anthropic",
    displayName: "Claude Opus 5.5",
    enabled: true,
    config: {
      timeout: 180,
    },
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    displayName: "Claude Sonnet 5.5",
    enabled: true,
    config: {
      timeout: 120,
    },
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    displayName: "Claude Haiku 5.5",
    enabled: true,
    config: {
      timeout: 60,
    },
  },
  // Stanford AI API Gateway models (STANFORD_AI_GATEWAY_API_KEY). `gatewayModel` is the
  // gateway's model name; the `stanford-` id keeps each distinct from its direct-provider config.
  {
    id: "stanford-kimi-k3",
    provider: "stanford-ai-gateway",
    displayName: "Kimi K3 (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "Kimi K3",
      timeout: 180,
    },
  },
  {
    id: "stanford-gemini-3.7-flash",
    provider: "stanford-ai-gateway",
    displayName: "Gemini 3.7 Flash (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "gemini-3.7-flash",
      timeout: 60,
    },
  },
  {
    id: "stanford-gpt-6.1-sol",
    provider: "stanford-ai-gateway",
    displayName: "GPT-6.1 Sol (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "gpt-6.1-sol",
      timeout: 120,
    },
  },
  {
    id: "stanford-gpt-5",
    provider: "stanford-ai-gateway",
    displayName: "GPT-5 (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "gpt-5",
      timeout: 180,
    },
  },
  {
    id: "stanford-gpt-5.2",
    provider: "stanford-ai-gateway",
    displayName: "GPT-5.2 (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "gpt-5.2",
      timeout: 180,
    },
  },
  {
    id: "stanford-gpt-5.6-luna",
    provider: "stanford-ai-gateway",
    displayName: "GPT-5.6 Luna (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "gpt-5.6-luna",
      timeout: 180,
    },
  },
  {
    id: "stanford-gpt-5.6-terra",
    provider: "stanford-ai-gateway",
    displayName: "GPT-5.6 Terra (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "gpt-5.6-terra",
      timeout: 180,
    },
  },
  {
    id: "stanford-gpt-5.6-sol",
    provider: "stanford-ai-gateway",
    displayName: "GPT-5.6 Sol (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "gpt-5.6-sol",
      timeout: 180,
    },
  },
  {
    id: "stanford-gpt-6-luna",
    provider: "stanford-ai-gateway",
    displayName: "GPT-6 Luna (Stanford AI Gateway)",
    enabled: true,
    config: {
      gatewayModel: "gpt-6-luna",
      timeout: 180,
    },
  },
];
