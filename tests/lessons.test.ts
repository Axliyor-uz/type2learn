import { describe, expect, it } from "vitest";
import type { LessonItem } from "@/lib/lesson-file";
import { slug, toLesson } from "@/lib/lessons";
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

describe("grammar", () => {
  const forms = ["am", "is", "an apple"].map((word) => item({ word, partOfSpeech: "noun", sentence: `This: ${word}.`, formInSentence: word }));
  const grammar = (sentence: string) =>
    toLesson({ ...file, topic: "grammar", items: forms, mixedSentences: [{ sentence, sentenceUzbek: "…" }] }, true).steps;

  it("has only one right answer for a form", () => {
    expect(grammar("I am here.").filter(({ kind }) => kind === "word").map(({ accepted }) => accepted)).toEqual([[], [], []]);
  });

  it("mixes only forms that are really in the sentence", () => {
    expect(grammar("He is here.").at(-3)).toMatchObject({ english: "He is here.", items: [forms[1]] });
    expect(grammar("I’m here with an apple.").at(-1)).toMatchObject({ items: [forms[0], forms[2]] });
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
