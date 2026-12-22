import { createId } from "./ids";
import type { AiTrace, TokenUsage, TraceSpan, TraceStatus, TracerOptions, TrackOptions } from "./types";

function iso(ms: number): string {
  return new Date(ms).toISOString();
}

export function createTracer(options: TracerOptions = {}) {
  const now = options.now ?? (() => Date.now());
  const traces: AiTrace[] = [];

  async function track<T>(
    trackOptions: TrackOptions,
    run: (span: TraceSpan) => Promise<T> | T,
  ): Promise<T> {
    const started = now();
    let firstTokenAt: number | undefined;
    let usage: TokenUsage | undefined;
    let capturedOutput: string | undefined;
    let status: TraceStatus = "ok";
    let error: string | undefined;
    let result: T | undefined;

    const span: TraceSpan = {
      markFirstToken() {
        if (firstTokenAt === undefined) firstTokenAt = now();
      },
      setUsage(next) {
        usage = next;
      },
      setOutput(output) {
        capturedOutput = output;
      },
    };

    try {
      result = await run(span);
      return result;
    } catch (caught) {
      status = "error";
      error = caught instanceof Error ? caught.message : String(caught);
      throw caught;
    } finally {
      const ended = now();
      const output =
        capturedOutput ??
        (typeof result === "string" ? result : result == null ? "" : JSON.stringify(result));

      traces.push({
        id: createId(),
        name: trackOptions.name,
        caseId: trackOptions.caseId,
        startedAt: iso(started),
        endedAt: iso(ended),
        latencyMs: Math.max(0, ended - started),
        timeToFirstTokenMs:
          firstTokenAt === undefined ? undefined : Math.max(0, firstTokenAt - started),
        input: trackOptions.input,
        output,
        context: trackOptions.context ?? [],
        model: trackOptions.model,
        provider: trackOptions.provider,
        usage,
        status,
        error,
        metadata: {
          tracer: options.name ?? "rn-ai-eval",
          ...trackOptions.metadata,
        },
      });
    }
  }

  return {
    track,
    export(): AiTrace[] {
      return traces.map((trace) => ({ ...trace, context: [...trace.context] }));
    },
    clear() {
      traces.length = 0;
    },
    get size() {
      return traces.length;
    },
  };
}

export type Tracer = ReturnType<typeof createTracer>;
