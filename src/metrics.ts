import { percentile, round } from "./text";
import type { CaseResult, MetricSummary } from "./types";

export function summarize(cases: CaseResult[]): MetricSummary {
  const count = cases.length;
  const passed = cases.filter((item) => item.passed).length;
  const errors = cases.filter((item) => item.status === "error" || item.status === "timeout").length;
  const latencies = cases.filter((item) => item.status !== "missing").map((item) => item.latencyMs);
  const groundedness =
    count === 0 ? 0 : cases.reduce((sum, item) => sum + item.groundedness.score, 0) / count;
  const factScore = count === 0 ? 0 : cases.reduce((sum, item) => sum + item.facts.score, 0) / count;
  const totalCostUsd = cases.reduce((sum, item) => sum + item.costUsd, 0);
  const tokenTotal = cases.reduce((sum, item) => sum + (item.usage?.total ?? 0), 0);

  return {
    count,
    passRate: count === 0 ? 0 : passed / count,
    errorRate: count === 0 ? 0 : errors / count,
    groundedness: round(groundedness),
    factScore: round(factScore),
    latencyP50Ms: round(percentile(latencies, 50), 1),
    latencyP95Ms: round(percentile(latencies, 95), 1),
    avgCostUsd: count === 0 ? 0 : round(totalCostUsd / count, 6),
    totalCostUsd: round(totalCostUsd, 6),
    avgTokens: count === 0 ? 0 : round(tokenTotal / count, 1),
  };
}
