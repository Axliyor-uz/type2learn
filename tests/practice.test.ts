import { describe, expect, it } from "vitest";
import {
  currentCombo,
  currentStep,
  hintedWord,
  otherAnswer,
  practiceReducer,
  startPractice,
  type PracticeAction,
  type PracticeState,
} from "@/lib/practice";
import { combo, totalScore } from "@/lib/scoring";
import type { PracticeMode, Step } from "@/lib/types";
import { exampleItem } from "./example";

const step = (kind: Step["kind"], english: string, accepted: string[] = []): Step => ({
  id: `test/${english}`, lessonId: "test", kind, english, uzbek: "…", accepted, items: [exampleItem()],
});
const steps = [
  step("word", "team"),
  step("word", "a small team"),
  step("sentence", "I worked in a small team.", ["I worked on a small team."]),
];

const run = (state: PracticeState, ...actions: PracticeAction[]) =>
  actions.reduce(practiceReducer, state);
const start = (mode: PracticeMode = "level-1", list = steps) => startPractice(mode, list);

/** Types an answer in the way the mode needs, and checks it. */
const answer = (state: PracticeState, text: string, now = 0) =>
  run(
    state,
    state.mode === "level-1" || state.mode === "level-2"
      ? { type: "typeWords", from: 0, values: text.split(" "), now }
      : { type: "typeText", text, now },
    { type: "check", now: now + 1000 },
  );
const next: PracticeAction = { type: "next" };

describe("a round in Level 1", () => {
  it("goes from step to step and ends", () => {
    let state = answer(start(), "team");
    expect(state.phase).toBe("done");
    state = answer(run(state, next), "a small team");
    state = answer(run(state, next), "i worked in a small team");
    expect(state.finished).toBe(false);
    state = run(state, next);
    expect(state.finished).toBe(true);
    expect(totalScore(state.results)).toBe(300);
    expect(combo(state.results)).toBe(3);
  });

  it("only goes on when the step is finished", () => {
    expect(run(start(), next).index).toBe(0);
    expect(run(answer(start(), "tem"), next).index).toBe(0);
  });

  it("ignores a check when nothing is typed", () => {
    const state = start();
    expect(run(state, { type: "check", now: 0 })).toBe(state);
  });

  it("marks the wrong words, and clears the mark when a word changes", () => {
    let state = answer(run(answer(start(), "team"), next), "a smol team");
    expect(state).toMatchObject({ phase: "fixing", mistakes: 1, marks: [true, false, true] });
    expect(state.words).toEqual(["a", "smol", "team"]);
    state = run(state, { type: "typeWords", from: 1, values: ["small"], now: 0 });
    expect(state.marks).toEqual([true, null, true]);
    state = run(state, { type: "check", now: 0 });
    expect(state.results[1]).toMatchObject({
      outcome: "retry", words: 3, wordsRight: 2, missed: ["small"],
    });
  });

  it("keeps the first check for accuracy, also after more mistakes", () => {
    let state = answer(run(answer(start(), "team"), next), "a smol team");
    state = answer(state, "a smal tim");
    state = answer(state, "a small team");
    expect(state.results[1]).toMatchObject({ outcome: "retry", wordsRight: 2 });
  });

  it("changes nothing after the step is done", () => {
    const state = answer(start(), "team");
    expect(run(state, { type: "hint", word: 0 }, { type: "showAnswer" })).toBe(state);
  });
});

describe("combo", () => {
  it("drops at the moment of the mistake", () => {
    let state = run(answer(start(), "team"), next);
    expect(currentCombo(state)).toBe(1);
    state = answer(state, "a smol team");
    expect(currentCombo(state)).toBe(0);
    state = answer(state, "a small team");
    expect(currentCombo(state)).toBe(0);
  });
});

describe("hints", () => {
  it("shows half of the word, then all of it, and costs points", () => {
    let state = run(start(), { type: "hint", word: 0 });
    expect(hintedWord(state)).toMatchObject({ level: 1, word: { text: "team" } });
    state = run(state, { type: "hint", word: 0 });
    expect(hintedWord(state)?.level).toBe(2);
    expect(run(state, { type: "typeWords", from: 0, values: ["tea"], now: 0 }).hint).not.toBeNull();
    expect(run(state, { type: "typeWords", from: 0, values: ["team"], now: 0 }).hint).toBeNull();
    state = answer(state, "team");
    expect(state.results[0]).toMatchObject({ outcome: "hint", wordsRight: 0, missed: ["team"] });
  });

  it("finds the next word itself in free text", () => {
    let state = run(start("level-3", [steps[2]]), { type: "typeText", text: "I wor", now: 0 });
    state = run(state, { type: "hint", word: 0 });
    expect(hintedWord(state)?.word.text).toBe("worked");
    state = run(state, { type: "typeText", text: "I worked", now: 0 });
    expect(state.hint).toBeNull();
  });
});

describe("show answer", () => {
  it("opens the card with 0 points and stops the combo", () => {
    let state = run(answer(start(), "team"), next, { type: "showAnswer" });
    expect(state.phase).toBe("done");
    expect(state.results[1]).toMatchObject({ outcome: "shown", wordsRight: 0, chars: 0, typingMs: 0 });
    state = run(state, next);
    expect(currentCombo(state)).toBe(0);
    expect(totalScore(state.results)).toBe(100);
  });
});

describe("free text modes", () => {
  it("accepts only the spoken sentence in Level 3", () => {
    expect(answer(start("level-3", [steps[2]]), "I worked on a small team").phase).toBe("fixing");
    expect(answer(start("level-3", [steps[2]]), "i worked in a small team").phase).toBe("done");
  });

  it("accepts other translations in Translate", () => {
    const state = answer(start("translate", [steps[2]]), "I worked on a small team");
    expect(state.results[0].outcome).toBe("first-try");
  });

  it("accepts other translations in Level 3 when there is no voice", () => {
    const state = run(start("level-3", [steps[2]]), { type: "voice", available: false });
    expect(answer(state, "I worked on a small team").phase).toBe("done");
  });

  it("lowers the accuracy for extra words", () => {
    let state = answer(start("level-3", [steps[2]]), "I am worked in a small team");
    state = answer(state, "I worked in a small team");
    expect(state.results[0]).toMatchObject({ words: 6, wordsRight: 5, outcome: "retry" });
  });

  it("keeps the marks of the other words while one word is fixed", () => {
    const wrong = (state: PracticeState) =>
      state.textMarks!.words.filter((word) => !word.ok).map((word) => state.text.slice(word.start, word.end));
    let state = answer(start("level-3", [steps[2]]), "I work in a smol team");
    expect(wrong(state)).toEqual(["work", "smol"]);
    state = run(state, { type: "typeText", text: "I worked in a smol team", now: 0 });
    expect(wrong(state)).toEqual(["smol"]);
    state = run(state, { type: "typeText", text: "I worked in a small team", now: 0 });
    expect(wrong(state)).toEqual([]);
  });

  it("shows another correct answer only when it is different", () => {
    expect(otherAnswer(answer(start("translate", [steps[2]]), "I worked on a small team"))).toBe("I worked on a small team");
    expect(otherAnswer(answer(start("translate", [steps[2]]), "i worked in a small team"))).toBeNull();
    expect(otherAnswer(run(start("translate", [steps[2]]), { type: "showAnswer" }))).toBeNull();
    expect(otherAnswer(answer(start("level-1"), "team"))).toBeNull();
  });
});

describe("typing time", () => {
  it("counts from the first key to the check, and limits long pauses", () => {
    const state = run(
      start(),
      { type: "typeWords", from: 0, values: ["t"], now: 10_000 },
      { type: "typeWords", from: 0, values: ["te"], now: 10_200 },
      { type: "typeWords", from: 0, values: ["team"], now: 70_200 }, // went away for a minute
      { type: "check", now: 70_500 },
    );
    expect(state.results[0].typingMs).toBe(200 + 3000 + 300);
  });
});

describe("continue", () => {
  it("starts at the first step without a result", () => {
    const done = answer(start(), "team").results;
    const state = startPractice("level-1", steps, done);
    expect(currentStep(state).english).toBe("a small team");
    expect(currentCombo(state)).toBe(1);
  });

  it("repeats the last step when every step has a result", () => {
    const result = answer(start(), "team").results[0];
    const state = startPractice("level-1", steps, [result, result, result, result]);
    expect(state.index).toBe(2);
    expect(state.results).toHaveLength(2);
  });
});
