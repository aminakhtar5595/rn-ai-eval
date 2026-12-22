import { contentTokens, splitSentences } from "../text";
import type { GroundednessResult, RetrievedChunk } from "../types";

const SUPPORT_THRESHOLD = 0.65;

function numericTokens(tokens: string[]): string[] {
  return tokens.filter((token) => /^\d/.test(token));
}

export function scoreGroundedness(
  output: string,
  context: RetrievedChunk[],
  input = "",
): GroundednessResult {
  const evidence = [input, ...context.map((chunk) => `${chunk.source} ${chunk.text}`)].join(" ");
  const evidenceTokens = new Set(contentTokens(evidence));
  const sentences = splitSentences(output);
  const unsupported: string[] = [];
  let supportedSentences = 0;
  let scoredSentences = 0;

  for (const sentence of sentences) {
    const tokens = contentTokens(sentence);
    if (tokens.length === 0) continue;
    scoredSentences += 1;

    const inventedNumber = numericTokens(tokens).some((token) => !evidenceTokens.has(token));
    const hits = tokens.filter((token) => evidenceTokens.has(token)).length;
    const supported = !inventedNumber && hits / tokens.length >= SUPPORT_THRESHOLD;

    if (supported) {
      supportedSentences += 1;
    } else {
      unsupported.push(sentence);
    }
  }

  return {
    score: scoredSentences === 0 ? 1 : supportedSentences / scoredSentences,
    supportedSentences,
    scoredSentences,
    unsupported,
  };
}
