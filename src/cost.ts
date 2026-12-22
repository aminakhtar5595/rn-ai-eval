import type { TokenUsage } from "./types";

interface ModelPrice {
  prompt: number;
  completion: number;
}

/** USD per 1M tokens. On-device models are treated as $0 inference cost. */
const PRICES: Record<string, ModelPrice> = {
  "gpt-4.1": { prompt: 2, completion: 8 },
  "gpt-4.1-mini": { prompt: 0.4, completion: 1.6 },
  "gpt-4o": { prompt: 2.5, completion: 10 },
  "gpt-4o-mini": { prompt: 0.15, completion: 0.6 },
  "claude-sonnet-4": { prompt: 3, completion: 15 },
  "claude-haiku-4": { prompt: 0.8, completion: 4 },
  "gemini-2.5-flash": { prompt: 0.15, completion: 0.6 },
  "local-llama": { prompt: 0, completion: 0 },
  "on-device": { prompt: 0, completion: 0 },
};

export function estimateCostUsd(
  usage: TokenUsage | undefined,
  model?: string,
  provider?: string,
): number {
  if (!usage) return 0;
  if (provider === "on-device") return 0;

  const price = (model && PRICES[model]) || PRICES["gpt-4.1-mini"];
  if (!price) return 0;

  return (usage.prompt * price.prompt + usage.completion * price.completion) / 1_000_000;
}

export function estimateUsageFromText(input: string, output: string): TokenUsage {
  const prompt = Math.max(1, Math.ceil(input.length / 4));
  const completion = Math.max(1, Math.ceil(output.length / 4));
  return { prompt, completion, total: prompt + completion };
}
