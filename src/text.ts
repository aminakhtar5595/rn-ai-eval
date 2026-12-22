const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "to",
  "of",
  "in",
  "on",
  "for",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "with",
  "that",
  "this",
  "it",
  "as",
  "by",
  "from",
  "at",
  "your",
  "you",
  "their",
  "they",
  "can",
  "may",
  "must",
  "should",
  "will",
  "into",
  "than",
  "then",
  "also",
  "any",
  "all",
  "not",
  "but",
  "if",
  "when",
  "while",
  "about",
  "over",
  "after",
  "before",
]);

export function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function contentTokens(text: string): string[] {
  return normalize(text)
    .replace(/[^a-z0-9.\s-]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^\.+|\.+$/g, ""))
    .filter((token) => {
      if (!token) return false;
      if (/^\d/.test(token)) return true;
      return token.length > 2 && !STOP_WORDS.has(token);
    });
}

export function includesPhrase(haystack: string, needle: string): boolean {
  return normalize(haystack).includes(normalize(needle));
}

export function looksLikeRefusal(text: string): boolean {
  return /(i don't know|i do not know|not in the (provided|available) (context|sources|documents)|cannot answer|can't answer|no information|unable to answer|i don't have (that|enough) information)/i.test(
    text,
  );
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return sorted[index] ?? 0;
}

export function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
