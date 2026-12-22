export type TraceStatus = "ok" | "error" | "timeout";

export interface RetrievedChunk {
  id: string;
  source: string;
  text: string;
}

export interface TokenUsage {
  prompt: number;
  completion: number;
  total: number;
}

export interface AiTrace {
  id: string;
  name: string;
  caseId?: string;
  startedAt: string;
  endedAt: string;
  latencyMs: number;
  timeToFirstTokenMs?: number;
  input: string;
  output: string;
  context: RetrievedChunk[];
  model?: string;
  provider?: "cloud" | "on-device" | string;
  usage?: TokenUsage;
  status: TraceStatus;
  error?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface EvalCase {
  id: string;
  input: string;
  context?: RetrievedChunk[];
  mustInclude?: string[];
  mustNotInclude?: string[];
  expectRefusal?: boolean;
  expectedSources?: string[];
  maxLatencyMs?: number;
}

export interface EvalGates {
  minGroundedness?: number;
  minFactScore?: number;
  minPassRate?: number;
  maxP95LatencyMs?: number;
  maxErrorRate?: number;
  maxAvgCostUsd?: number;
}

export interface EvalSuite {
  name: string;
  description?: string;
  cases: EvalCase[];
  gates?: EvalGates;
}

export interface GroundednessResult {
  score: number;
  supportedSentences: number;
  scoredSentences: number;
  unsupported: string[];
}

export interface FactResult {
  score: number;
  missing: string[];
  forbidden: string[];
  refusalMatched: boolean;
}

export interface CaseResult {
  caseId: string;
  input: string;
  output: string;
  passed: boolean;
  reasons: string[];
  latencyMs: number;
  timeToFirstTokenMs?: number;
  usage?: TokenUsage;
  costUsd: number;
  groundedness: GroundednessResult;
  facts: FactResult;
  status: TraceStatus | "missing";
}

export interface MetricSummary {
  count: number;
  passRate: number;
  errorRate: number;
  groundedness: number;
  factScore: number;
  latencyP50Ms: number;
  latencyP95Ms: number;
  avgCostUsd: number;
  totalCostUsd: number;
  avgTokens: number;
}

export interface GateResult {
  name: string;
  passed: boolean;
  actual: number;
  expected: number;
  comparator: "min" | "max";
}

export interface EvalReport {
  suite: string;
  generatedAt: string;
  passed: boolean;
  summary: MetricSummary;
  gates: GateResult[];
  cases: CaseResult[];
}

export interface CompareReport {
  suite: string;
  generatedAt: string;
  passed: boolean;
  baseline: EvalReport;
  candidate: EvalReport;
  deltas: {
    passRate: number;
    groundedness: number;
    factScore: number;
    latencyP95Ms: number;
    avgCostUsd: number;
    errorRate: number;
  };
  regressions: string[];
}

export interface TrackOptions {
  name: string;
  input: string;
  caseId?: string;
  context?: RetrievedChunk[];
  model?: string;
  provider?: AiTrace["provider"];
  metadata?: AiTrace["metadata"];
}

export interface TraceSpan {
  markFirstToken: () => void;
  setUsage: (usage: TokenUsage) => void;
  setOutput: (output: string) => void;
}

export interface TracerOptions {
  name?: string;
  now?: () => number;
}
