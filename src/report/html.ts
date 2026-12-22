import { escapeHtml, round } from "../text";
import type { CompareReport, EvalReport } from "../types";

function pct(value: number): string {
  return `${round(value * 100, 1)}%`;
}

function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>
      :root { color-scheme: dark; }
      body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: #0f1419; color: #e8eef4; }
      main { max-width: 980px; margin: 0 auto; padding: 32px 20px 64px; }
      h1, h2 { margin: 0 0 12px; }
      p, li { color: #b7c3ce; line-height: 1.5; }
      .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; }
      .pass { background: #143d2a; color: #7dffa8; }
      .fail { background: #4a1d24; color: #ffb3bd; }
      .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin: 20px 0 28px; }
      .card { background: #182028; border: 1px solid #2a3642; border-radius: 12px; padding: 14px; }
      .card span { display: block; color: #8ea0b0; font-size: 12px; margin-bottom: 6px; }
      .card strong { font-size: 22px; }
      table { width: 100%; border-collapse: collapse; margin: 12px 0 28px; }
      th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #2a3642; vertical-align: top; font-size: 14px; }
      th { color: #8ea0b0; font-weight: 600; }
      code { color: #9ad1ff; }
    </style>
  </head>
  <body>
    <main>${body}</main>
  </body>
</html>`;
}

function summaryCards(report: EvalReport): string {
  const items = [
    ["Pass rate", pct(report.summary.passRate)],
    ["Groundedness", pct(report.summary.groundedness)],
    ["Fact score", pct(report.summary.factScore)],
    ["p95 latency", `${report.summary.latencyP95Ms} ms`],
    ["Error rate", pct(report.summary.errorRate)],
    ["Avg cost", `$${report.summary.avgCostUsd}`],
  ];
  return `<div class="grid">${items
    .map(([label, value]) => `<div class="card"><span>${label}</span><strong>${value}</strong></div>`)
    .join("")}</div>`;
}

function caseTable(report: EvalReport): string {
  const rows = report.cases
    .map((item) => {
      const badge = item.passed ? "pass" : "fail";
      return `<tr>
        <td><code>${escapeHtml(item.caseId)}</code></td>
        <td><span class="badge ${badge}">${item.passed ? "PASS" : "FAIL"}</span></td>
        <td>${pct(item.groundedness.score)}</td>
        <td>${pct(item.facts.score)}</td>
        <td>${item.latencyMs} ms</td>
        <td>${escapeHtml(item.reasons[0] ?? "—")}</td>
      </tr>`;
    })
    .join("");

  return `<table>
    <thead><tr><th>Case</th><th>Result</th><th>Grounded</th><th>Facts</th><th>Latency</th><th>Notes</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

export function renderHtml(report: EvalReport): string {
  const gates = report.gates
    .map(
      (gate) =>
        `<li><span class="badge ${gate.passed ? "pass" : "fail"}">${gate.passed ? "PASS" : "FAIL"}</span> ${escapeHtml(gate.name)}: ${gate.actual} ${gate.comparator === "min" ? "≥" : "≤"} ${gate.expected}</li>`,
    )
    .join("");

  return layout(
    report.suite,
    `<p class="badge ${report.passed ? "pass" : "fail"}">${report.passed ? "PASS" : "FAIL"}</p>
     <h1>${escapeHtml(report.suite)}</h1>
     <p>Generated ${escapeHtml(report.generatedAt)}</p>
     ${summaryCards(report)}
     <h2>Gates</h2>
     <ul>${gates || "<li>No gates configured.</li>"}</ul>
     <h2>Cases</h2>
     ${caseTable(report)}`,
  );
}

export function renderCompareHtml(report: CompareReport): string {
  const regressions =
    report.regressions.length === 0
      ? "<p>No regressions detected.</p>"
      : `<ul>${report.regressions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;

  return layout(
    `${report.suite} comparison`,
    `<p class="badge ${report.passed ? "pass" : "fail"}">${report.passed ? "PASS" : "FAIL"}</p>
     <h1>${escapeHtml(report.suite)} comparison</h1>
     <p>Candidate vs baseline. Generated ${escapeHtml(report.generatedAt)}</p>
     <h2>Regressions</h2>
     ${regressions}
     <h2>Candidate</h2>
     ${summaryCards(report.candidate)}
     ${caseTable(report.candidate)}
     <h2>Baseline</h2>
     ${summaryCards(report.baseline)}
     ${caseTable(report.baseline)}`,
  );
}
