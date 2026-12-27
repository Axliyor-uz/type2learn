/** The units in /data/lessons: their order, and the rules for their content. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkText, splitWords } from "@/lib/answer";
import { complete, type Learn, type LessonFile } from "@/lib/lesson-file";
import { slug, toLesson } from "@/lib/lessons";
import { loadLessons } from "@/lib/load-lessons";
import { findForm, itemsIn, taskOf, usesExpression } from "@/lib/writing";
import oldTexts from "./old-lessons.json";

/** The names of the files. The number is the place in the course. */
const UNITS = [
  "01-daily-routine",
  "02-am-is-are",
  "03-food-and-drink",
  "04-i-work-she-works",
  "05-family-and-people",
  "06-a-an-the",
  "07-airport",
  "08-in-on-at",
  "09-around-the-city",
  "10-i-worked-i-went",
  "11-shopping",
  "12-i-work-i-am-working",
  "13-university-life",
  "14-i-have-lived",
  "15-at-the-doctor",
  "16-bigger-the-biggest",
  "17-talking-about-projects",
  "18-will-going-to",
  "19-technology",
  "20-can-must-should",
  "21-feelings",
  "22-cv-and-experience",
  "23-if-it-rains",
  "25-job-interview",
];
/** The first six lessons are older than the rules for new units. */
const OLD = ["daily-routine", "airport", "university-life", "talking-about-projects", "cv-and-experience", "job-interview"];
const MOST_WORDS = 12;

const files = loadLessons();
const newUnits = files.filter(({ id }) => !OLD.includes(id));
const byTitle = (units: readonly LessonFile[]) => units.map((file) => [file.title, file] as const);

const lengthOf = (sentence: string) => splitWords(sentence).length;
const tooLong = (sentences: readonly string[]) => sentences.filter((sentence) => lengthOf(sentence) > MOST_WORDS);
/** The answer is another sentence than the first one, also with short forms like "I'm". */
const isOther = (sentence: string, first: string) => !checkText(sentence, [first], { contractions: true }).correct;
const withoutMarks = (text: string) => text.replaceAll("**", "");

describe("the course", () => {
  it("has its units in this order", () => {
    expect(readdirSync("data/lessons")).toEqual(UNITS.map((name) => `${name}.json`));
    expect(files.map(({ id }) => id)).toEqual(UNITS.map((name) => name.slice(3)));
  });

  it("gets harder and not easier", () => {
    const levels = files.map(({ level }) => level);
    expect(levels).toEqual(levels.toSorted());
  });

  it("teaches no word in two units", () => {
    const words = files.flatMap(({ items }) => items.map(({ word }) => slug(word.replace(/^(to|an?|the) /i, ""))));
    expect(words.filter((word, i) => words.indexOf(word) !== i)).toEqual([]);
  });

  it("keeps the ids and the texts of the first six lessons, because saved progress uses them", () => {
    const steps = files.filter(({ id }) => OLD.includes(id)).flatMap((file) => toLesson(file, false).steps);
    expect(Object.fromEntries(steps.map(({ id, english, uzbek }) => [id, [english, uzbek]]))).toEqual(oldTexts);
  });
});

describe("every unit", () => {
  it.each(byTitle(files))("%s is complete", (_, file) => {
    for (const entry of file.items) {
      expect(entry.ipa).toMatch(/^\/[^/]+\/$/);
      expect(entry.sentence).toMatch(/^[A-Z].*[.?]$/);
      // The form is a whole word, and Write mode knows it too.
      const [start, end] = findForm(entry.sentence, entry.formInSentence)!;
      expect(splitWords(entry.sentence).map((word) => word.key)).toEqual(
        expect.arrayContaining(splitWords(entry.sentence.slice(start, end)).map((word) => word.key)),
      );
      const task = { expression: entry.word, exact: file.topic === "grammar" };
      expect([entry.word, usesExpression(entry.sentence, task)]).toEqual([entry.word, true]);
    }
  });

  it.each(byTitle(files))("%s has only other answers that are really other sentences", (_, { items, mixedSentences = [] }) => {
    for (const { sentence, acceptedSentences = [] } of [...items, ...mixedSentences]) {
      for (const [i, other] of acceptedSentences.entries()) {
        const same = [sentence, ...acceptedSentences.slice(0, i)].filter((one) => !isOther(other, one));
        expect([other, same]).toEqual([other, []]);
        expect(other).toMatch(/^[A-Z].*[.?]$/);
      }
    }
  });

  it.each(byTitle(files))("%s has Uzbek with the right signs", (_, { items, mixedSentences = [], learn }) => {
    const texts = [...items, ...mixedSentences, ...(learn?.examples ?? [])].flatMap((part) =>
      Object.entries(part).flatMap(([field, text]) => (/^(uzbek|sentenceUzbek)$/.test(field) ? [String(text)] : [])),
    );
    // Uzbek uses oʻ, gʻ and ʼ, not the straight or curly apostrophe.
    expect(texts.filter((text) => /['‘’`]/.test(text))).toEqual([]);
    expect(texts.filter((text) => /[oOgG]ʼ|[^oOgG]ʻ/.test(text))).toEqual([]);
  });
});

describe("every new unit", () => {
  it("says if it teaches words or grammar", () => {
    expect(newUnits.filter(({ topic }) => !topic)).toEqual([]);
  });

  it.each(byTitle(newUnits))("%s has 8 items, 2 to 4 mixed sentences, and 2 to 5 other answers for each", (_, file) => {
    expect(file.items).toHaveLength(8);
    expect(file.mixedSentences!.length).toBeGreaterThanOrEqual(2);
    expect(file.mixedSentences!.length).toBeLessThanOrEqual(4);
    for (const { sentence, acceptedSentences = [] } of [...file.items, ...file.mixedSentences!]) {
      expect(tooLong([sentence, ...acceptedSentences])).toEqual([]);
      expect([sentence, acceptedSentences.length >= 2 && acceptedSentences.length <= 5]).toEqual([sentence, true]);
    }
  });

  it.each(byTitle(newUnits))("%s mixes its words with words from earlier units", (_, file) => {
    const earlier = files.slice(0, files.indexOf(file)).filter(({ topic }) => topic !== "grammar").flatMap(({ items }) => items);
    for (const { sentence } of file.mixedSentences!) {
      const own = itemsIn(sentence, file.items, file.topic).length;
      expect([sentence, own > 0, itemsIn(sentence, earlier).length > 0]).toEqual([sentence, true, true]);
    }
  });

  it.each(byTitle(newUnits.filter(({ topic }) => topic === "grammar")))("%s uses its grammar in every answer", (_, file) => {
    for (const { sentence, acceptedSentences = [] } of [...file.items, ...file.mixedSentences!]) {
      const without = acceptedSentences.filter((other) => !file.items.some((item) => usesExpression(other, taskOf(item, "grammar"))));
      expect([sentence, without]).toEqual([sentence, []]);
    }
  });

  it.each(byTitle(newUnits.filter(({ topic }) => topic === "grammar")))("%s has a good first page", (_, file) => {
    const { picture, examples, table = [], choose } = file.learn as Learn;
    expect(picture).toBeTruthy();
    expect(table.length).toBeGreaterThan(1);
    expect(new Set(table.map((row) => row.length)).size).toBe(1);
    // The important words are between two ** signs.
    for (const text of [...examples.map(({ english }) => english), table.flat().join(" ")]) {
      expect(text.split("**").length % 2).toBe(1);
      expect(text).toContain("**");
    }
    expect(choose.length).toBeGreaterThanOrEqual(4);
    expect(choose.length).toBeLessThanOrEqual(6);
    for (const { options, right } of choose) expect(options).toContain(right);
    const sentences = [
      ...examples.map(({ english }) => withoutMarks(english)),
      ...choose.map(complete),
    ];
    expect(tooLong(sentences)).toEqual([]);
    // A question is new, so nobody can answer it only from memory.
    const known = [...file.items, ...file.mixedSentences!].map(({ sentence }) => slug(sentence));
    expect(sentences.filter((sentence) => known.includes(slug(sentence)))).toEqual([]);
  });
});

describe("the pictures of the words", () => {
  const names = readdirSync("public/pictures");

  it("are exactly the ones that the units use (after a change: npm run pictures)", () => {
    const used = files.flatMap(({ items }) => items.flatMap(({ picture }) => (picture ? [`${picture}.svg`] : [])));
    expect(names.toSorted()).toEqual([...new Set(used)].sort());
  });

  it("have the lines of the app and not black ones", () => {
    for (const name of names) {
      const svg = readFileSync(`public/pictures/${name}`, "utf8");
      expect([name, /#000\b|black/i.test(svg)]).toEqual([name, false]);
      expect(svg).toContain("#14233f");
    }
  });
});
