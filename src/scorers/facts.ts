import { includesPhrase, looksLikeRefusal } from "../text";
import type { EvalCase, FactResult } from "../types";

export function scoreFacts(output: string, evalCase: EvalCase): FactResult {
  const missing = (evalCase.mustInclude ?? []).filter((phrase) => !includesPhrase(output, phrase));
  const forbidden = (evalCase.mustNotInclude ?? []).filter((phrase) =>
    includesPhrase(output, phrase),
  );
  const refusalMatched = evalCase.expectRefusal ? looksLikeRefusal(output) : true;

  const checks =
    (evalCase.mustInclude?.length ?? 0) +
    (evalCase.mustNotInclude?.length ?? 0) +
    (evalCase.expectRefusal ? 1 : 0);

  const failed = missing.length + forbidden.length + (refusalMatched ? 0 : 1);
  const score = checks === 0 ? 1 : Math.max(0, (checks - failed) / checks);

  return { score, missing, forbidden, refusalMatched };
}
