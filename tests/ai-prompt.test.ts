import { describe, expect, it } from "vitest";
import { aiPrompt, isPrompt, problemsForAi, PROMPT_EXAMPLE, WORDS_PER_EXERCISE } from "@/lib/ai-prompt";
import { exerciseText } from "@/lib/exercises";
import { checkLesson, lessonSchema, MOST_ITEMS, readLesson } from "@/lib/lesson-file";
import { toLesson } from "@/lib/lessons";
import { practiceReducer, startPractice } from "@/lib/practice";
import { totalScore } from "@/lib/scoring";
import { PRACTICE_MODES } from "@/lib/types";
import { checkSentence, chooseWords, taskOf } from "@/lib/writing";

describe("the prompt for an AI", () => {
  const prompt = aiPrompt();

  it("has an example that the app can import as it is", () => {
    expect(readLesson(prompt)).toEqual({ file: PROMPT_EXAMPLE, notUsed: [] });
  });

  it("explains every field of an exercise with words", () => {
    const { items, mixedSentences } = lessonSchema.shape;
    const rules = prompt.replace(/```json\n[\s\S]*?```/, "");
    expect(rules).not.toContain('"sentence":');
    for (const { shape } of [lessonSchema, items.element, mixedSentences.unwrap().element]) {
      for (const field of Object.keys(shape)) {
        // Grammar needs the drawings of the app, and a chat does not know which pictures there are.
        if (["topic", "learn", "picture"].includes(field)) continue;
        expect(rules).toMatch(new RegExp(`\\b${field}\\b`));
      }
    }
  });

  it("asks for as many words as fit in one exercise", () => {
    expect(prompt).toContain(`the first ${WORDS_PER_EXERCISE} words`);
    expect(WORDS_PER_EXERCISE + 5).toBeLessThanOrEqual(MOST_ITEMS);
  });

  it("ends with the new words, or with the place for them", () => {
    expect(prompt).toMatch(/# My new words\n$/);
    expect(aiPrompt("  \n ")).toBe(prompt);
    expect(aiPrompt("\n deadline\nlaunch – ishga tushirmoq\n\n")).toBe(`${prompt}deadline\nlaunch – ishga tushirmoq\n`);
  });

  it("is not taken for the answer", () => {
    expect(isPrompt(aiPrompt("deadline"))).toBe(true);
    expect(isPrompt(exerciseText(PROMPT_EXAMPLE))).toBe(false);
  });
});

describe("the example in the prompt", () => {
  const lesson = toLesson(PROMPT_EXAMPLE, true);

  it("can be practised in every level and in Translate", () => {
    expect(lesson.steps.map((step) => step.english)).toEqual([
      "deadline",
      "The deadline for this project is Friday.",
      "launch",
      "Our small team launched the app in three months.",
      "We launched the app two days before the deadline.",
    ]);
    for (const mode of PRACTICE_MODES) {
      let state = startPractice(mode, lesson.steps);
      for (const step of lesson.steps) {
        const typed = step.english.toLowerCase().replace(".", "");
        state = practiceReducer(state, { type: "typeWords", from: 0, values: typed.split(" "), now: 0 });
        state = practiceReducer(state, { type: "typeText", text: typed, now: 0 });
        state = practiceReducer(state, { type: "check", now: 5000 });
        state = practiceReducer(state, { type: "next" });
      }
      expect([mode, state.finished, totalScore(state.results)]).toEqual([mode, true, 500]);
    }
  });

  it("can be used in Write mode", () => {
    const [deadline, launch] = chooseWords(lesson, []);
    expect(checkSentence("My deadline was yesterday.", taskOf(deadline))).toBeNull();
    expect(checkSentence("They are launching a website.", taskOf(launch))).toBeNull();
    expect(checkSentence("My project was late.", taskOf(deadline))).toBe("no-expression");
  });
});

describe("the message about problems", () => {
  it("has every problem with its place", () => {
    const [item] = PROMPT_EXAMPLE.items;
    const check = checkLesson({ ...PROMPT_EXAMPLE, items: [item, { ...item, uzbek: undefined, formInSentence: "deadlines" }] });
    expect("problems" in check && problemsForAi(check.problems)).toBe(
      [
        "My app cannot import this JSON:",
        "- Item 2, “uzbek”: This field is missing.",
        "- Item 2, “formInSentence”: “deadlines” is not in the sentence.",
        "Please correct it, and send the complete JSON again in one ```json code block.",
      ].join("\n"),
    );
  });

  it("does not get too long", () => {
    const problems = Array.from({ length: 700 }, (_, i) => ({ where: `Item ${i + 1}`, what: "Wrong." }));
    expect(problemsForAi(problems).split("\n")).toHaveLength(32);
  });
});
