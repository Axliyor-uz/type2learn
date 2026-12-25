import { describe, expect, it } from "vitest";
import {
  accuracy,
  addTotals,
  bestCombo,
  combo,
  isMistake,
  outcomeOf,
  totalScore,
  wordsPerMinute,
  type ItemResult,
  type Outcome,
} from "@/lib/scoring";

const result = (outcome: Outcome): ItemResult => ({
  itemId: "lesson/word",
  outcome,
  words: 1,
  wordsRight: 1,
  missed: [],
  chars: 4,
  typingMs: 1000,
});
const results = (...outcomes: Outcome[]) => outcomes.map(result);

describe("points", () => {
  it("gives 100, 50, 20 or 0 points", () => {
    const points = (mistakes: number, hintUsed: boolean, answerShown: boolean) =>
      totalScore([result(outcomeOf({ mistakes, hintUsed, answerShown }))]);
    expect(points(0, false, false)).toBe(100);
    expect(points(1, false, false)).toBe(50);
    expect(points(4, false, false)).toBe(50);
    expect(points(0, true, false)).toBe(20);
    expect(points(2, true, false)).toBe(20);
    expect(points(0, false, true)).toBe(0);
    expect(points(1, true, true)).toBe(0);
  });

  it("adds up a lesson", () => {
    expect(totalScore(results("first-try", "retry", "hint", "shown"))).toBe(170);
    expect(totalScore([])).toBe(0);
  });

  it("counts everything below 100 points as a mistake", () => {
    expect(results("first-try", "retry", "hint", "shown").map(isMistake)).toEqual([
      false, true, true, true,
    ]);
  });
});

describe("combo", () => {
  it("grows on first-try answers in a row", () => {
    expect(combo(results("first-try", "first-try", "first-try"))).toBe(3);
  });

  it("resets after a mistake or a shown answer", () => {
    expect(combo(results("first-try", "first-try", "retry"))).toBe(0);
    expect(combo(results("first-try", "shown", "first-try"))).toBe(1);
  });

  it("does not grow or reset with a hint", () => {
    expect(combo(results("first-try", "first-try", "hint"))).toBe(2);
    expect(combo(results("first-try", "hint", "first-try"))).toBe(2);
  });

  it("remembers the best one", () => {
    expect(bestCombo(results("first-try", "first-try", "retry", "first-try"))).toBe(2);
    expect(bestCombo([])).toBe(0);
  });
});

describe("accuracy and speed", () => {
  it("is the share of words that were right on the first check", () => {
    expect(accuracy({ words: 8, wordsRight: 6 })).toBe(75);
    expect(accuracy({ words: 3, wordsRight: 2 })).toBe(67);
    expect(accuracy({ words: 0, wordsRight: 0 })).toBe(0);
  });

  it("counts five characters as one word", () => {
    expect(wordsPerMinute({ chars: 200, typingMs: 60_000 })).toBe(40);
    expect(wordsPerMinute({ chars: 25, typingMs: 10_000 })).toBe(30);
    expect(wordsPerMinute({ chars: 25, typingMs: 0 })).toBe(0);
  });

  it("adds totals, so long items weigh more than short ones", () => {
    const totals = addTotals([
      { words: 1, wordsRight: 0, chars: 4, typingMs: 1000 },
      { words: 9, wordsRight: 9, chars: 46, typingMs: 11_000 },
    ]);
    expect(accuracy(totals)).toBe(90);
    expect(wordsPerMinute(totals)).toBe(50);
  });
});
