# rn-ai-eval

**Your model just invented a policy. Catch it before release.**

`rn-ai-eval` traces AI calls in React Native apps, scores the answers against your sources, and fails CI when quality, latency, or errors regress.

![Compare view showing a regression after the candidate invents SOP facts](./assets/demo-compare.png)

In this demo, a field-support assistant used to quote the SOP. The candidate now says same-day delivery allows **50 kg**, refunds last **30 days**, and one request times out.

## See it in 30 seconds

```bash
git clone https://github.com/aminakhtar5595/rn-ai-eval.git
cd rn-ai-eval
npm install
npm run dev
```

Open the compare view. Baseline passes. Candidate fails.

## What just failed

![Candidate report with invented facts, slow answers, and a timeout](./assets/demo-candidate.png)

| Case | What the model did |
| --- | --- |
| `weight-limit` | Invented a 50 kg same-day limit |
| `refund-window` | Invented a 30-day refund window |
| `unknown-policy` | Timed out instead of refusing |

The known-good baseline still answers from the SOP:

![Baseline report with grounded SOP answers](./assets/demo-baseline.png)

## Add it to your app

```bash
npm install rn-ai-eval
```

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

## Fail the build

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

The scorers in v0.1 are deterministic. You can run them in CI with no API key.

## GitHub Action

```yaml
- name: Evaluate AI traces
  run: npx rn-ai-eval run --suite evals/suite.json --traces evals/traces.json --html reports/eval.html
```

See [`action.yml`](./action.yml) for a composite action wrapper.

## Why it exists

Mobile teams ship chat, search, and copilots, then find out in production that the model invented a policy, got slower, or started timing out. `rn-ai-eval` gives you a small loop for that problem:

1. Wrap the model call and export traces
2. Score those traces against a suite of cases
3. Block the release if a gate fails

## Roadmap

- On-device memory and battery spans
- Optional LLM-as-judge for harder groundedness cases
- Trace upload from a running Expo app

## License

MIT
