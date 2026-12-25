import { describe, expect, it } from "vitest";
import { checkText, splitWords } from "@/lib/answer";
import type { LessonItem } from "@/lib/lesson-file";
import { slug, toLesson } from "@/lib/lessons";
import { loadLessons } from "@/lib/load-lessons";
import { findForm, usesExpression } from "@/lib/writing";
import { exampleItem as item } from "./example";

const file = { version: 1, id: "my-words", title: "My words", level: "B1" } as const;
const lesson = (...items: LessonItem[]) => toLesson({ ...file, items }, true);

describe("steps", () => {
  it("are the word and then the sentence of every item", () => {
    const accepted = ["Friday is the deadline."];
    const { steps } = lesson(item({ acceptedSentences: accepted }), item({ word: "team", sentence: "Our team is small." }));
    expect(steps.map((step) => [step.kind, step.english])).toEqual([
      ["word", "deadline"],
      ["sentence", "The deadline is Friday."],
      ["word", "team"],
      ["sentence", "Our team is small."],
    ]);
    expect(steps[0]).toMatchObject({ uzbek: "topshirish muddati", lessonId: "my-words" });
    expect(steps[1]).toMatchObject({ uzbek: "Topshirish muddati juma kuni.", accepted });
  });

  it("have ids from their text, so a changed lesson keeps the progress of the rest", () => {
    expect(slug("I’m on a part-time job.")).toBe("im-on-a-parttime-job");
    expect(lesson(item()).steps.map((step) => step.id)).toEqual(["my-words/deadline", "my-words/the-deadline-is-friday"]);
  });

  it("have different ids when a text is there two times", () => {
    const ids = lesson(item(), item(), item({ word: "Deadline 2" })).steps.map((step) => step.id);
    expect(ids).toEqual([
      "my-words/deadline", "my-words/the-deadline-is-friday",
      "my-words/deadline-2", "my-words/the-deadline-is-friday-2",
      "my-words/deadline-2-2", "my-words/the-deadline-is-friday-3",
    ]);
  });

  it("accept “to” before a verb and an article before a noun", () => {
    const accepted = (word: string, partOfSpeech: string) => lesson(item({ word, partOfSpeech })).steps[0].accepted;
    expect(accepted("launch", "verb")).toEqual(["to launch"]);
    expect(accepted("to hand in", "phrasal verb")).toEqual(["hand in"]);
    expect(accepted("deadline", "noun")).toEqual(["a deadline", "an deadline", "the deadline"]);
    expect(accepted("the news", "Noun")).toEqual(["news", "a news", "an news"]);
    expect(accepted("early", "adverb")).toEqual([]);
    expect(accepted("they", "pronoun")).toEqual([]);
  });
});

describe("mixed sentences", () => {
  const items = ["team", "deadline", "launch", "result"].map((word) =>
    item({ word, sentence: `This is ${word}.`, formInSentence: word }),
  );
  const mix = (...sentences: string[]) =>
    toLesson({ ...file, items, mixedSentences: sentences.map((sentence) => ({ sentence, sentenceUzbek: "…" })) }, true);
  const order = (...sentences: string[]) =>
    mix(...sentences).steps.filter((step) => step.kind === "sentence").map((step) => step.english);

  it("come as soon as all of their words were practised", () => {
    expect(order("Our team met every deadline.", "The deadlines are over.", "The team launched it before the deadline.")).toEqual([
      "This is team.",
      "This is deadline.",
      "Our team met every deadline.",
      "The deadlines are over.",
      "This is launch.",
      "The team launched it before the deadline.",
      "This is result.",
    ]);
  });

  it("stay in the order of the file, so a story at the end is not torn apart", () => {
    const story = ["Our results were good.", "The team was happy.", "Then we went home."];
    expect(order(...story)).toEqual(["This is team.", "This is deadline.", "This is launch.", "This is result.", ...story]);
  });

  it("know their items, their other answers and their own id", () => {
    const mixed = { sentence: "Our teams launched two apps.", sentenceUzbek: "Jamoalarimiz ikkita ilova chiqardi.", acceptedSentences: ["Two apps were launched."] };
    const { steps } = toLesson({ ...file, items, mixedSentences: [mixed] }, true);
    expect(steps[6]).toEqual({
      id: "my-words/our-teams-launched-two-apps", lessonId: "my-words", kind: "sentence",
      english: mixed.sentence, uzbek: mixed.sentenceUzbek, accepted: mixed.acceptedSentences, items: [items[0], items[2]],
    });
  });

  it("do not change the ids of the other steps", () => {
    const before = lesson(...items).steps.map((step) => step.id);
    const after = mix("This is team.", "This is result.").steps.map((step) => step.id);
    expect(after.filter((id) => before.includes(id))).toEqual(before);
    expect(after.filter((id) => !before.includes(id))).toEqual(["my-words/this-is-team-2", "my-words/this-is-result-2"]);
  });
});

describe("the lessons in /data", () => {
  const files = loadLessons();

  it("are the six starter lessons", () => {
    expect(files.map((file) => file.id)).toEqual([
      "daily-routine", "airport", "university-life", "talking-about-projects", "cv-and-experience", "job-interview",
    ]);
  });

  it.each(files.map((file) => [file.title, file] as const))("%s is complete", (_, file) => {
    const words = file.items.map((entry) => entry.word);
    expect(new Set(words).size).toBe(words.length);
    for (const entry of file.items) {
      expect(entry.ipa).toMatch(/^\/[^/]+\/$/);
      expect(entry.sentence).toMatch(/^[A-Z].*[.?]$/);
      // Uzbek uses oʻ, gʻ and ʼ, not the straight or curly apostrophe.
      expect(entry.uzbek + entry.sentenceUzbek).not.toMatch(/['‘’`]/);
      // The form is a whole word, and Write mode knows it too.
      const [start, end] = findForm(entry.sentence, entry.formInSentence)!;
      expect(splitWords(entry.sentence).map((word) => word.key)).toEqual(
        expect.arrayContaining(splitWords(entry.sentence.slice(start, end)).map((word) => word.key)),
      );
      expect([entry.word, usesExpression(entry.sentence, { expression: entry.word })]).toEqual([entry.word, true]);
      // Every accepted sentence is a real alternative.
      for (const other of entry.acceptedSentences ?? []) {
        expect([other, checkText(other, [entry.sentence], { contractions: true }).correct]).toEqual([other, false]);
      }
    }
  });
});
