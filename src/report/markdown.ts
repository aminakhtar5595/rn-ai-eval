import { round } from "../text";
import type { CompareReport, EvalReport } from "../types";

function pct(value: number): string {
  return `${round(value * 100, 1)}%`;
}

function gateLine(report: EvalReport): string {
  if (report.gates.length === 0) return "No gates configured.";
  return report.gates
    .map((gate) => {
      const mark = gate.passed ? "PASS" : "FAIL";
      const op = gate.comparator === "min" ? ">=" : "<=";
      return `- ${mark} ${gate.name}: ${gate.actual} ${op} ${gate.expected}`;
    })
    .join("\n");
}

export function renderMarkdown(report: EvalReport): string {
  const rows = report.cases
    .map((item) => {
      const status = item.passed ? "PASS" : "FAIL";
      const reason = item.reasons[0] ?? "—";
      return `| ${item.caseId} | ${status} | ${pct(item.groundedness.score)} | ${pct(item.facts.score)} | ${item.latencyMs} | ${reason} |`;
    })
    .join("\n");

  return `# ${report.suite}

**Result:** ${report.passed ? "PASS" : "FAIL"}  
**Generated:** ${report.generatedAt}

## Summary

| Metric | Value |
| --- | --- |
| Pass rate | ${pct(report.summary.passRate)} |
| Groundedness | ${pct(report.summary.groundedness)} |
| Fact score | ${pct(report.summary.factScore)} |
| Latency p50 | ${report.summary.latencyP50Ms} ms |
| Latency p95 | ${report.summary.latencyP95Ms} ms |
| Error rate | ${pct(report.summary.errorRate)} |
| Avg cost | $${report.summary.avgCostUsd} |
| Avg tokens | ${report.summary.avgTokens} |

## Gates

${gateLine(report)}

## Cases

| Case | Result | Grounded | Facts | Latency | Notes |
| --- | --- | --- | --- | --- | --- |
${rows}
`;
}

export function renderCompareMarkdown(report: CompareReport): string {
  const regressionBlock =
    report.regressions.length === 0
      ? "No regressions detected."
      : report.regressions.map((item) => `- ${item}`).join("\n");

  return `# ${report.suite} comparison

**Result:** ${report.passed ? "PASS" : "FAIL"}  
**Generated:** ${report.generatedAt}

## Deltas (candidate − baseline)

| Metric | Delta |
| --- | --- |
| Pass rate | ${report.deltas.passRate} |
| Groundedness | ${report.deltas.groundedness} |
| Fact score | ${report.deltas.factScore} |
| Latency p95 | ${report.deltas.latencyP95Ms} ms |
| Avg cost | $${report.deltas.avgCostUsd} |
| Error rate | ${report.deltas.errorRate} |

## Regressions

${regressionBlock}

## Baseline

${renderMarkdown(report.baseline)}

## Candidate

${renderMarkdown(report.candidate)}
`;
}
