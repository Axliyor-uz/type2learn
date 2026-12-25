import { describe, expect, it } from "vitest";
import { checkText, firstLetters, normalizeWord } from "@/lib/answer";
import { toLesson } from "@/lib/lessons";
import { loadLessons } from "@/lib/load-lessons";
import { MODE_INFO, rulesFor } from "@/lib/modes";
import { hintedWord, otherAnswer, practiceReducer, startPractice, type PracticeAction, type PracticeState } from "@/lib/practice";
import { MODES, type PracticeMode } from "@/lib/types";
import { exampleItem } from "./example";

const { steps } = toLesson(
  {
    version: 1, id: "test", title: "Test", level: "B1",
    items: [exampleItem({ sentence: "The deadline for this project is Friday.", acceptedSentences: ["Friday is the deadline for this project."] })],
  },
  true,
);
const [word, sentence] = steps;
const run = (state: PracticeState, ...actions: PracticeAction[]) => actions.reduce(practiceReducer, state);
const type = (mode: PracticeMode, step = sentence, text: string) =>
  run(startPractice(mode, [step]), { type: "typeText", text, now: 0 }, { type: "check", now: 1000 });

describe("the three levels", () => {
  it("have the right things on the screen and the audio before the answer", () => {
    expect(MODES.map((mode) => MODE_INFO[mode].name)).toEqual(["Level 1", "Level 2", "Level 3", "Translate", "Write"]);
    expect(rulesFor("level-1", true)).toMatchObject({ prompt: "english", input: "words", firstLetters: false, audioFirst: true });
    expect(rulesFor("level-2", true)).toMatchObject({ prompt: "uzbek", input: "words", firstLetters: true, audioFirst: true });
    expect(rulesFor("level-3", true)).toMatchObject({ prompt: "audio", input: "text", firstLetters: false, audioFirst: true });
    expect(rulesFor("translate", true)).toMatchObject({ prompt: "uzbek", input: "text", audioFirst: false });
  });
});

describe("Level 2 hints", () => {
  it("are the first letter of each word, and nothing else", () => {
    expect(firstLetters("deadline")).toEqual(["d"]);
    expect(firstLetters(sentence.english)).toEqual(["T", "d", "f", "t", "p", "i", "F"]);
  });

  it("do not count signs as letters", () => {
    expect(firstLetters("“Hello,” she said – (I'm on a part-time job)."))
      .toEqual(["H", "s", "s", "I", "o", "a", "p", "j"]);
    expect(firstLetters("It costs $5 in 2026.")).toEqual(["I", "c", "5", "i", "2"]);
    expect(firstLetters("Élan is éasy")).toEqual(["É", "i", "é"]);
  });

  it("give one field for each word", () => {
    expect(startPractice("level-2", [sentence]).words).toHaveLength(firstLetters(sentence.english).length);
  });

  it("can be followed by a bigger hint for the word with the cursor", () => {
    let state = run(startPractice("level-2", [sentence]), { type: "hint", word: 1 });
    expect(hintedWord(state)).toMatchObject({ level: 1, word: { text: "deadline" } });
    state = run(state, { type: "typeWords", from: 0, values: "the deadline for this project is friday".split(" "), now: 0 }, { type: "check", now: 9 });
    expect(state.results[0]).toMatchObject({ outcome: "hint", words: 7, wordsRight: 6, missed: ["deadline"] });
  });
});

describe("Level 3 comparison", () => {
  const wrongWords = (state: PracticeState) =>
    state.textMarks!.words.filter((entry) => !entry.ok).map((entry) => state.text.slice(entry.start, entry.end));
  const check = (text: string) => type("level-3", sentence, text);

  it("ignores capital letters and signs", () => {
    expect(check("the deadline for this project is friday").results[0].outcome).toBe("first-try");
    expect(type("level-3", word, " Deadline! ").results[0].outcome).toBe("first-try");
  });

  it("does not mark the other words when one word is missing", () => {
    for (const missing of ["The", "deadline", "for", "this", "project", "is", "Friday"]) {
      const state = check(sentence.english.replace(/\.$/, "").split(" ").filter((text) => text !== missing).join(" "));
      expect([missing, state.phase, wrongWords(state)]).toEqual([missing, "fixing", []]);
      expect(state.textMarks!.gaps).toHaveLength(1);
      expect(state.firstCheck).toEqual({ wordsRight: 6, missed: [missing === "The" ? "the" : missing] });
    }
  });

  it("marks only the extra word when there is one too many", () => {
    for (const place of [0, 1, 3, 5, 7]) {
      const words = sentence.english.split(" ");
      words.splice(place, 0, "really");
      expect(wrongWords(check(words.join(" ")))).toEqual(["really"]);
    }
  });

  it("handles a missing, an extra and a wrong word together", () => {
    const state = check("The deadline this very project is Fryday");
    expect(wrongWords(state)).toEqual(["very", "Fryday"]);
    expect(state.firstCheck?.missed).toEqual(["for", "Friday"]);
  });

  it("marks one word at most when one is missing and another one is too many, in every lesson", () => {
    for (const { sentence: english } of loadLessons().flatMap((lesson) => lesson.items)) {
      const words = english.split(" ").filter((text) => normalizeWord(text) !== "");
      for (let missing = 0; missing < words.length; missing++) {
        for (let extra = 0; extra < words.length; extra++) {
          const typed = words.toSpliced(missing, 1).toSpliced(extra, 0, "zebra").join(" ");
          const { words: marked } = checkText(typed, [english]);
          const wrong = marked.filter((entry) => !entry.ok).map((entry) => typed.slice(entry.start, entry.end));
          expect([typed, wrong]).toEqual([typed, ["zebra"]]);
        }
      }
    }
  });

  it("wants the words that were spoken, not another translation", () => {
    const other = "Friday is the deadline for this project";
    expect(check(other).phase).toBe("fixing");
    const translated = type("translate", sentence, other);
    expect(translated.results[0].outcome).toBe("first-try");
    expect(otherAnswer(translated)).toBe(other);
  });
});
