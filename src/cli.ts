import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { compare } from "./compare";
import { evaluate } from "./evaluate";
import { renderCompareHtml, renderHtml } from "./report/html";
import { renderCompareMarkdown, renderMarkdown } from "./report/markdown";
import { parseSuite, parseTraces } from "./suite";

interface CliArgs {
  command: string;
  flags: Record<string, string | boolean>;
}

function parseArgs(argv: string[]): CliArgs {
  const [command = "help", ...rest] = argv;
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token?.startsWith("--")) continue;
    const key = token.slice(2);
    const next = rest[i + 1];
    if (!next || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }

  return { command, flags };
}

function flag(flags: CliArgs["flags"], name: string): string | undefined {
  const value = flags[name];
  return typeof value === "string" ? value : undefined;
}

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8")) as unknown;
}

async function writeOutput(path: string | undefined, contents: string): Promise<void> {
  if (!path) return;
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents, "utf8");
}

function printHelp(): void {
  console.log(`rn-ai-eval — catch AI regressions in React Native apps

Usage:
  rn-ai-eval run --suite <suite.json> --traces <traces.json> [--out report.md] [--html report.html] [--json report.json]
  rn-ai-eval compare --suite <suite.json> --baseline <traces.json> --candidate <traces.json> [--out report.md] [--html report.html]
  rn-ai-eval init [--dir evals]

Exit code 1 means a gate failed or a regression was found.`);
}

async function runCommand(flags: CliArgs["flags"]): Promise<number> {
  const suitePath = flag(flags, "suite");
  const tracesPath = flag(flags, "traces");
  if (!suitePath || !tracesPath) {
    throw new Error("run requires --suite and --traces");
  }

  const suite = parseSuite(await readJson(resolve(suitePath)));
  const traces = parseTraces(await readJson(resolve(tracesPath)));
  const report = evaluate(suite, traces);
  const markdown = renderMarkdown(report);

  console.log(markdown);
  await writeOutput(flag(flags, "out"), markdown);
  await writeOutput(flag(flags, "html"), renderHtml(report));
  await writeOutput(flag(flags, "json"), `${JSON.stringify(report, null, 2)}\n`);

  return report.passed ? 0 : 1;
}

async function compareCommand(flags: CliArgs["flags"]): Promise<number> {
  const suitePath = flag(flags, "suite");
  const baselinePath = flag(flags, "baseline");
  const candidatePath = flag(flags, "candidate");
  if (!suitePath || !baselinePath || !candidatePath) {
    throw new Error("compare requires --suite, --baseline, and --candidate");
  }

  const suite = parseSuite(await readJson(resolve(suitePath)));
  const baseline = parseTraces(await readJson(resolve(baselinePath)));
  const candidate = parseTraces(await readJson(resolve(candidatePath)));
  const report = compare(suite, baseline, candidate);
  const markdown = renderCompareMarkdown(report);

  console.log(markdown);
  await writeOutput(flag(flags, "out"), markdown);
  await writeOutput(flag(flags, "html"), renderCompareHtml(report));
  await writeOutput(flag(flags, "json"), `${JSON.stringify(report, null, 2)}\n`);

  return report.passed ? 0 : 1;
}

async function initCommand(flags: CliArgs["flags"]): Promise<number> {
  const dir = resolve(flag(flags, "dir") ?? "evals");
  await mkdir(dir, { recursive: true });

  const suite = {
    name: "app-ai-smoke",
    description: "Replace these cases with questions your React Native feature must answer correctly.",
    gates: {
      minGroundedness: 0.8,
      minFactScore: 0.9,
      minPassRate: 1,
      maxP95LatencyMs: 1500,
      maxErrorRate: 0,
    },
    cases: [
      {
        id: "example-grounded-answer",
        input: "What is the refund window?",
        context: [
          {
            id: "policy-1",
            source: "refund-policy.md",
            text: "Customers can request a refund within 7 days of delivery.",
          },
        ],
        mustInclude: ["7 days"],
        mustNotInclude: ["30 days"],
        expectedSources: ["refund-policy.md"],
        maxLatencyMs: 1500,
      },
    ],
  };

  await writeFile(resolve(dir, "suite.json"), `${JSON.stringify(suite, null, 2)}\n`, "utf8");
  await writeFile(resolve(dir, "traces.json"), "[]\n", "utf8");
  console.log(`Wrote ${dir}/suite.json and ${dir}/traces.json`);
  return 0;
}

async function main(): Promise<void> {
  const { command, flags } = parseArgs(process.argv.slice(2));

  try {
    let code = 0;
    if (command === "run") code = await runCommand(flags);
    else if (command === "compare") code = await compareCommand(flags);
    else if (command === "init") code = await initCommand(flags);
    else {
      printHelp();
      code = command === "help" || command === "--help" ? 0 : 1;
    }
    process.exitCode = code;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

void main();
