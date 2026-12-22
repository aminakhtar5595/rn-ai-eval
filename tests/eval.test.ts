import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { compare } from "../src/compare";
import { evaluate } from "../src/evaluate";
import { scoreGroundedness } from "../src/scorers/groundedness";
import { parseSuite, parseTraces } from "../src/suite";
import { createTracer } from "../src/tracer";

const suite = parseSuite(
  JSON.parse(readFileSync(resolve("examples/field-support/suite.json"), "utf8")),
);
const baseline = parseTraces(
  JSON.parse(readFileSync(resolve("examples/field-support/traces.baseline.json"), "utf8")),
);
const candidate = parseTraces(
  JSON.parse(readFileSync(resolve("examples/field-support/traces.candidate.json"), "utf8")),
);

describe("scoreGroundedness", () => {
  it("scores answers that stay inside the retrieved SOP", () => {
    const result = scoreGroundedness(
      "Same-day delivery accepts packages up to 25 kg.",
      [
        {
          id: "sop-weight",
          source: "same-day-sop.md",
          text: "Same-day delivery accepts packages up to 25 kg.",
        },
      ],
    );
    expect(result.score).toBe(1);
  });

  it("flags invented claims", () => {
    const result = scoreGroundedness(
      "Same-day delivery accepts packages up to 50 kg, including oversized crates.",
      [
        {
          id: "sop-weight",
          source: "same-day-sop.md",
          text: "Same-day delivery accepts packages up to 25 kg.",
        },
      ],
    );
    expect(result.score).toBeLessThan(1);
    expect(result.unsupported.length).toBeGreaterThan(0);
  });
});

describe("evaluate", () => {
  it("passes the baseline field-support traces", () => {
    const report = evaluate(suite, baseline);
    expect(report.passed).toBe(true);
    expect(report.summary.passRate).toBe(1);
    expect(report.summary.groundedness).toBeGreaterThanOrEqual(0.8);
  });

  it("fails the candidate traces that hallucinate and time out", () => {
    const report = evaluate(suite, candidate);
    expect(report.passed).toBe(false);
    expect(report.cases.find((item) => item.caseId === "weight-limit")?.passed).toBe(false);
    expect(report.cases.find((item) => item.caseId === "refund-window")?.passed).toBe(false);
    expect(report.cases.find((item) => item.caseId === "unknown-policy")?.status).toBe("timeout");
  });
});

describe("compare", () => {
  it("detects regressions from baseline to candidate", () => {
    const report = compare(suite, baseline, candidate);
    expect(report.passed).toBe(false);
    expect(report.regressions.length).toBeGreaterThan(0);
    expect(report.deltas.passRate).toBeLessThan(0);
  });
});

describe("createTracer", () => {
  it("records latency, first token, and output", async () => {
    let now = 1_000;
    const tracer = createTracer({ now: () => now });

    const output = await tracer.track(
      {
        name: "ask",
        caseId: "weight-limit",
        input: "What is the max package weight for same-day delivery?",
        context: [],
        model: "gpt-4.1-mini",
      },
      async (span) => {
        now = 1_180;
        span.markFirstToken();
        now = 1_420;
        span.setUsage({ prompt: 10, completion: 8, total: 18 });
        return "Same-day delivery accepts packages up to 25 kg.";
      },
    );

    expect(output).toContain("25 kg");
    expect(tracer.size).toBe(1);
    const [trace] = tracer.export();
    expect(trace?.latencyMs).toBe(420);
    expect(trace?.timeToFirstTokenMs).toBe(180);
    expect(trace?.usage?.total).toBe(18);
  });
});
