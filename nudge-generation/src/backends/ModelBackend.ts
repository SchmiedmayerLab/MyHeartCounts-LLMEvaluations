//
// This source file is part of the My Heart Counts LLM Evaluations open-source project
//
// SPDX-FileCopyrightText: 2025-2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

export interface GenerateOptions {
  maxTokens?: number;
  temperature?: number;
  timeout?: number;
  // Extensible for provider-specific options
  [key: string]: unknown;
}

export type ModelProvider =
  | "openai"
  | "huggingface"
  | "securegpt"
  | "gemini"
  | "anthropic"
  | "stanford-ai-gateway";

export interface BatchPrompt {
  customId: string;
  prompt: string;
}

export type BatchOutcome = { text: string } | { error: string };

export interface ModelBackend {
  readonly modelId: string;
  readonly provider: ModelProvider;
  generate(prompt: string, options?: GenerateOptions): Promise<string>;
  // Optional: submit many prompts as one asynchronous batch (e.g. the Anthropic
  // Message Batches API). Outcomes are keyed by customId.
  generateBatch?(
    prompts: BatchPrompt[],
    options?: GenerateOptions,
  ): Promise<Map<string, BatchOutcome>>;
  supportsModel(modelId: string): boolean;
}
