import { evaluate } from "./evaluate";
import { round } from "./text";
import type { AiTrace, CompareReport, EvalSuite } from "./types";

export function compare(
  suite: EvalSuite,
  baselineTraces: AiTrace[],
  candidateTraces: AiTrace[],
): CompareReport {
  const baseline = evaluate(suite, baselineTraces);
  const candidate = evaluate(suite, candidateTraces);
  const deltas = {
    passRate: round(candidate.summary.passRate - baseline.summary.passRate),
    groundedness: round(candidate.summary.groundedness - baseline.summary.groundedness),
    factScore: round(candidate.summary.factScore - baseline.summary.factScore),
    latencyP95Ms: round(candidate.summary.latencyP95Ms - baseline.summary.latencyP95Ms, 1),
    avgCostUsd: round(candidate.summary.avgCostUsd - baseline.summary.avgCostUsd, 6),
    errorRate: round(candidate.summary.errorRate - baseline.summary.errorRate),
  };

  const pct = (value: number) => `${Math.round(value * 1000) / 10}%`;
  const regressions: string[] = [];
  if (deltas.passRate < 0) {
    regressions.push(
      `Pass rate dropped from ${pct(baseline.summary.passRate)} to ${pct(candidate.summary.passRate)}`,
    );
  }
  if (deltas.groundedness < -0.02) {
    regressions.push(
      `Groundedness dropped from ${pct(baseline.summary.groundedness)} to ${pct(candidate.summary.groundedness)}`,
    );
  }
  if (deltas.factScore < 0) {
    regressions.push(
      `Fact score dropped from ${pct(baseline.summary.factScore)} to ${pct(candidate.summary.factScore)}`,
    );
  }
  if (deltas.latencyP95Ms > Math.max(50, baseline.summary.latencyP95Ms * 0.2)) {
    regressions.push(
      `p95 latency increased from ${baseline.summary.latencyP95Ms}ms to ${candidate.summary.latencyP95Ms}ms`,
    );
  }
  if (deltas.errorRate > 0) {
    regressions.push(
      `Error rate increased from ${pct(baseline.summary.errorRate)} to ${pct(candidate.summary.errorRate)}`,
    );
  }

  const failedCases = candidate.cases.filter((item) => !item.passed).map((item) => item.caseId);
  if (failedCases.length > 0) {
    regressions.push(`Candidate failed cases: ${failedCases.join(", ")}`);
  }

  return {
    suite: suite.name,
    generatedAt: new Date().toISOString(),
    passed: candidate.passed && regressions.length === 0,
    baseline,
    candidate,
    deltas,
    regressions,
  };
}
