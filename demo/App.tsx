import { useMemo, useState } from "react";
import { compare } from "../src/compare";
import { evaluate } from "../src/evaluate";
import { parseSuite, parseTraces } from "../src/suite";
import suiteJson from "../examples/field-support/suite.json";
import baselineJson from "../examples/field-support/traces.baseline.json";
import candidateJson from "../examples/field-support/traces.candidate.json";
import type { EvalReport } from "../src/types";

const suite = parseSuite(suiteJson);
const baselineTraces = parseTraces(baselineJson);
const candidateTraces = parseTraces(candidateJson);

function pct(value: number): string {
  return `${Math.round(value * 1000) / 10}%`;
}

function ReportView({ report }: { report: EvalReport }) {
  return (
    <>
      <div className="cards">
        <article>
          <span>Pass rate</span>
          <strong>{pct(report.summary.passRate)}</strong>
        </article>
        <article>
          <span>Groundedness</span>
          <strong>{pct(report.summary.groundedness)}</strong>
        </article>
        <article>
          <span>p95 latency</span>
          <strong>{report.summary.latencyP95Ms} ms</strong>
        </article>
        <article>
          <span>Avg cost</span>
          <strong>${report.summary.avgCostUsd}</strong>
        </article>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Case</th>
              <th>Result</th>
              <th>Grounded</th>
              <th>Latency</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {report.cases.map((item) => (
              <tr key={item.caseId}>
                <td>
                  <code>{item.caseId}</code>
                </td>
                <td>
                  <span className={item.passed ? "badge pass" : "badge fail"}>
                    {item.passed ? "PASS" : "FAIL"}
                  </span>
                </td>
                <td>{pct(item.groundedness.score)}</td>
                <td>{item.latencyMs} ms</td>
                <td>{item.reasons[0] ?? item.output}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function App() {
  const [view, setView] = useState<"baseline" | "candidate" | "compare">("compare");
  const baseline = useMemo(() => evaluate(suite, baselineTraces), []);
  const candidate = useMemo(() => evaluate(suite, candidateTraces), []);
  const comparison = useMemo(() => compare(suite, baselineTraces, candidateTraces), []);

  return (
    <main>
      <p className="eyebrow">rn-ai-eval</p>
      <h1>Catch AI regressions before a React Native release.</h1>
      <p className="lead">
        This demo scores a field-support assistant against logistics SOPs. The baseline stays
        grounded. The candidate invents a 50 kg limit, a 30-day refund window, and then times out.
      </p>
      <div className="tabs">
        <button className={view === "baseline" ? "active" : ""} onClick={() => setView("baseline")}>
          Baseline
        </button>
        <button
          className={view === "candidate" ? "active" : ""}
          onClick={() => setView("candidate")}
        >
          Candidate
        </button>
        <button className={view === "compare" ? "active" : ""} onClick={() => setView("compare")}>
          Compare
        </button>
      </div>

      {view === "baseline" && (
        <section>
          <p className={baseline.passed ? "badge pass" : "badge fail"}>
            {baseline.passed ? "PASS" : "FAIL"}
          </p>
          <ReportView report={baseline} />
        </section>
      )}

      {view === "candidate" && (
        <section>
          <p className={candidate.passed ? "badge pass" : "badge fail"}>
            {candidate.passed ? "PASS" : "FAIL"}
          </p>
          <ReportView report={candidate} />
        </section>
      )}

      {view === "compare" && (
        <section>
          <p className={comparison.passed ? "badge pass" : "badge fail"}>
            {comparison.passed ? "NO REGRESSION" : "REGRESSION"}
          </p>
          <ul className="regressions">
            {comparison.regressions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h2>Candidate</h2>
          <ReportView report={candidate} />
          <h2>Baseline</h2>
          <ReportView report={baseline} />
        </section>
      )}
    </main>
  );
}
