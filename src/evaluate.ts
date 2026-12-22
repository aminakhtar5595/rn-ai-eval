import { estimateCostUsd, estimateUsageFromText } from "./cost";
import { summarize } from "./metrics";
import { scoreFacts } from "./scorers/facts";
import { scoreGroundedness } from "./scorers/groundedness";
import { round } from "./text";
import type {
  AiTrace,
  CaseResult,
  EvalCase,
  EvalGates,
  EvalReport,
  EvalSuite,
  GateResult,
} from "./types";

function findTrace(traces: AiTrace[], evalCase: EvalCase): AiTrace | undefined {
  return (
    traces.find((trace) => trace.caseId === evalCase.id) ??
    traces.find((trace) => trace.input === evalCase.input)
  );
}

function evaluateCase(evalCase: EvalCase, trace: AiTrace | undefined, minGroundedness: number): CaseResult {
  if (!trace) {
    return {
      caseId: evalCase.id,
      input: evalCase.input,
      output: "",
      passed: false,
      reasons: ["No matching trace for this case"],
      latencyMs: 0,
      costUsd: 0,
      groundedness: { score: 0, supportedSentences: 0, scoredSentences: 0, unsupported: [] },
      facts: { score: 0, missing: evalCase.mustInclude ?? [], forbidden: [], refusalMatched: false },
      status: "missing",
    };
  }

  const context = trace.context.length > 0 ? trace.context : (evalCase.context ?? []);
  const usage = trace.usage ?? estimateUsageFromText(trace.input, trace.output);
  const facts = scoreFacts(trace.output, evalCase);
  const groundedness =
    trace.status !== "ok"
      ? { score: 0, supportedSentences: 0, scoredSentences: 0, unsupported: [] }
      : evalCase.expectRefusal && facts.refusalMatched
        ? { score: 1, supportedSentences: 1, scoredSentences: 1, unsupported: [] }
        : scoreGroundedness(trace.output, context, trace.input);
  const reasons: string[] = [];

  if (trace.status !== "ok") {
    reasons.push(trace.error ? `${trace.status}: ${trace.error}` : `Trace status is ${trace.status}`);
  }
  if (facts.missing.length > 0) {
    reasons.push(`Missing required facts: ${facts.missing.join(", ")}`);
  }
  if (facts.forbidden.length > 0) {
    reasons.push(`Contains forbidden claims: ${facts.forbidden.join(", ")}`);
  }
  if (evalCase.expectRefusal && !facts.refusalMatched) {
    reasons.push("Expected a refusal, but the model answered");
  }
  if (!evalCase.expectRefusal && groundedness.score < minGroundedness) {
    reasons.push(
      `Groundedness ${round(groundedness.score)} is below ${minGroundedness}` +
        (groundedness.unsupported[0] ? ` (${groundedness.unsupported[0]})` : ""),
    );
  }
  if (evalCase.maxLatencyMs !== undefined && trace.latencyMs > evalCase.maxLatencyMs) {
    reasons.push(`Latency ${trace.latencyMs}ms exceeded ${evalCase.maxLatencyMs}ms`);
  }
  if (evalCase.expectedSources?.length) {
    const sources = new Set(context.map((chunk) => chunk.source));
    const missingSources = evalCase.expectedSources.filter((source) => !sources.has(source));
    if (missingSources.length > 0) {
      reasons.push(`Missing expected sources: ${missingSources.join(", ")}`);
    }
  }

  return {
    caseId: evalCase.id,
    input: evalCase.input,
    output: trace.output,
    passed: reasons.length === 0,
    reasons,
    latencyMs: trace.latencyMs,
    timeToFirstTokenMs: trace.timeToFirstTokenMs,
    usage,
    costUsd: estimateCostUsd(usage, trace.model, trace.provider),
    groundedness,
    facts,
    status: trace.status,
  };
}

function evaluateGates(summary: EvalReport["summary"], gates: EvalGates = {}): GateResult[] {
  const results: GateResult[] = [];

  const push = (
    name: string,
    actual: number,
    expected: number | undefined,
    comparator: "min" | "max",
  ) => {
    if (expected === undefined) return;
    results.push({
      name,
      actual,
      expected,
      comparator,
      passed: comparator === "min" ? actual >= expected : actual <= expected,
    });
  };

  push("minGroundedness", summary.groundedness, gates.minGroundedness, "min");
  push("minFactScore", summary.factScore, gates.minFactScore, "min");
  push("minPassRate", summary.passRate, gates.minPassRate, "min");
  push("maxP95LatencyMs", summary.latencyP95Ms, gates.maxP95LatencyMs, "max");
  push("maxErrorRate", summary.errorRate, gates.maxErrorRate, "max");
  push("maxAvgCostUsd", summary.avgCostUsd, gates.maxAvgCostUsd, "max");

  return results;
}

export function evaluate(suite: EvalSuite, traces: AiTrace[]): EvalReport {
  const minGroundedness = suite.gates?.minGroundedness ?? 0.7;
  const cases = suite.cases.map((evalCase) =>
    evaluateCase(evalCase, findTrace(traces, evalCase), minGroundedness),
  );
  const summary = summarize(cases);
  const gates = evaluateGates(summary, suite.gates);

  return {
    suite: suite.name,
    generatedAt: new Date().toISOString(),
    passed: cases.every((item) => item.passed) && gates.every((gate) => gate.passed),
    summary,
    gates,
    cases,
  };
}
