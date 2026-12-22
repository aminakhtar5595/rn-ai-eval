# rn-ai-eval

Eval harness for AI features in **React Native** apps.

Trace a model call, score the answer against your sources, then fail CI if groundedness, latency, cost, or error rate regresses.

## Why it exists

Mobile teams ship chat, search, and copilots, then find out in production that the model invented a policy, got slower, or started timing out. `rn-ai-eval` gives you a small, testable loop for that problem:

1. Wrap the model call and export traces
2. Score those traces against a suite of cases
3. Block the release if a gate fails

The scorers in v0.1 are deterministic. You can run them in CI with no API key.

## Install

```bash
npm install rn-ai-eval
```

## Trace a call in React Native

```ts
import { createTracer } from "rn-ai-eval";

const tracer = createTracer({ name: "field-support" });

const answer = await tracer.track(
  {
    name: "ask-sop",
    caseId: "weight-limit",
    input: question,
    context: retrievedChunks,
    model: "gpt-4.1-mini",
    provider: "cloud",
  },
  async (span) => {
    const result = await generate(question);
    span.markFirstToken();
    span.setUsage(result.usage);
    return result.text;
  },
);

const traces = tracer.export();
```

`createTracer` has no Node or native dependencies, so the same helper works in React Native, Expo, and tests.

## Run an eval

```bash
npx rn-ai-eval init --dir evals
npx rn-ai-eval run --suite evals/suite.json --traces evals/traces.json --html reports/eval.html
```

Compare a candidate build against a known-good baseline:

```bash
npx rn-ai-eval compare \
  --suite evals/suite.json \
  --baseline evals/traces.baseline.json \
  --candidate evals/traces.candidate.json
```

Exit code `1` means a gate failed or a regression was found.

## What gets scored

| Metric | What it catches |
| --- | --- |
| Groundedness | Answers that drift away from retrieved context |
| Fact checks | Missing required facts, forbidden claims, missed refusals |
| Latency p50 / p95 | Slow generations and timeouts |
| Tokens and cost | Prompt bloat and expensive model swaps |
| Error rate | Failed or timed-out calls |

Suite gates live next to the cases:

```json
{
  "minGroundedness": 0.8,
  "minFactScore": 0.9,
  "minPassRate": 1,
  "maxP95LatencyMs": 1200,
  "maxErrorRate": 0
}
```

## Demo

This repo includes a field-support suite modeled on logistics SOPs: package weight, unreachable customers, refunds, and cold-chain handling.

```bash
npm install
npm test
npm run eval
npm run dev
```

`npm run eval` scores the baseline traces and writes `reports/baseline.html`. Open the demo to compare baseline vs a regressed candidate.

## GitHub Action

```yaml
- name: Evaluate AI traces
  run: npx rn-ai-eval run --suite evals/suite.json --traces evals/traces.json --html reports/eval.html
```

See [`action.yml`](./action.yml) for a composite action wrapper.

## Roadmap

- On-device memory and battery spans
- Optional LLM-as-judge for harder groundedness cases
- Trace upload from a running Expo app

## License

MIT
