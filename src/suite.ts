import type { AiTrace, EvalSuite } from "./types";

export function parseSuite(value: unknown): EvalSuite {
  if (!value || typeof value !== "object") {
    throw new Error("Suite must be a JSON object");
  }
  const suite = value as EvalSuite;
  if (!suite.name || !Array.isArray(suite.cases) || suite.cases.length === 0) {
    throw new Error("Suite must include a name and at least one case");
  }
  for (const evalCase of suite.cases) {
    if (!evalCase.id || !evalCase.input) {
      throw new Error("Each case must include id and input");
    }
  }
  return suite;
}

export function parseTraces(value: unknown): AiTrace[] {
  const traces = Array.isArray(value)
    ? value
    : value && typeof value === "object" && Array.isArray((value as { traces?: unknown }).traces)
      ? (value as { traces: AiTrace[] }).traces
      : null;

  if (!traces) {
    throw new Error("Traces must be an array or an object with a traces array");
  }

  for (const trace of traces) {
    if (!trace.id || !trace.input || typeof trace.output !== "string") {
      throw new Error("Each trace must include id, input, and output");
    }
    if (!Array.isArray(trace.context)) {
      trace.context = [];
    }
  }

  return traces;
}
