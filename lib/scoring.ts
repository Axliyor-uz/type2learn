/** Scoring. Pure functions, no React and no browser APIs. */

/** How a step was finished. */
export type Outcome = "first-try" | "retry" | "hint" | "shown";

export const POINTS: Record<Outcome, number> = {
  "first-try": 100,
  retry: 50,
  hint: 20,
  shown: 0,
};

export interface ItemResult {
  /** The id of the step. Saved progress has this name, so it stays. */
  itemId: string;
  outcome: Outcome;
  /** Words in the answer. */
  words: number;
  /** Words that were right on the first check, without a hint. */
  wordsRight: number;
  /** Words that were wrong on the first check, or needed a hint. */
  missed: string[];
  /** Characters in the answer, for words per minute. */
  chars: number;
  /** Time from the first key to the check, without the pauses between steps. */
  typingMs: number;
}

export function outcomeOf(step: {
  mistakes: number;
  hintUsed: boolean;
  answerShown: boolean;
}): Outcome {
  if (step.answerShown) return "shown";
  if (step.hintUsed) return "hint";
  return step.mistakes > 0 ? "retry" : "first-try";
}

export function isMistake(result: ItemResult): boolean {
  return result.outcome !== "first-try";
}

export function totalScore(results: readonly ItemResult[]): number {
  return results.reduce((sum, result) => sum + POINTS[result.outcome], 0);
}

/** The score when every step is right the first time. */
export function mostPoints(steps: number): number {
  return steps * POINTS["first-try"];
}

/**
 * First-try answers grow the combo. A mistake or a shown answer resets it.
 * A hint without a mistake keeps it as it is.
 */
export function nextCombo(combo: number, outcome: Outcome): number {
  if (outcome === "first-try") return combo + 1;
  return outcome === "hint" ? combo : 0;
}

export function combo(results: readonly ItemResult[]): number {
  return results.reduce((value, result) => nextCombo(value, result.outcome), 0);
}

export function bestCombo(results: readonly ItemResult[]): number {
  let best = 0;
  results.reduce((value, result) => {
    const next = nextCombo(value, result.outcome);
    best = Math.max(best, next);
    return next;
  }, 0);
  return best;
}

/** Percent of words that were right on the first check, without a hint. */
export function accuracy(totals: { words: number; wordsRight: number }): number {
  return totals.words === 0 ? 0 : Math.round((100 * totals.wordsRight) / totals.words);
}

/** The usual definition: five characters are one word. */
export function wordsPerMinute(totals: { chars: number; typingMs: number }): number {
  return totals.typingMs <= 0
    ? 0
    : Math.round(totals.chars / 5 / (totals.typingMs / 60_000));
}

export interface Totals {
  words: number;
  wordsRight: number;
  chars: number;
  typingMs: number;
}

export function addTotals(parts: readonly Totals[]): Totals {
  return parts.reduce<Totals>(
    (sum, part) => ({
      words: sum.words + part.words,
      wordsRight: sum.wordsRight + part.wordsRight,
      chars: sum.chars + part.chars,
      typingMs: sum.typingMs + part.typingMs,
    }),
    { words: 0, wordsRight: 0, chars: 0, typingMs: 0 },
  );
}
