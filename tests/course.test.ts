/** The units in /data/lessons: their order, and the rules for their content. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkText, splitWords } from "@/lib/answer";
import { complete, type Learn, type LessonFile } from "@/lib/lesson-file";
import { slug, toLesson } from "@/lib/lessons";
import { loadLessons } from "@/lib/load-lessons";
import { findForm, itemsIn, taskOf, usesExpression } from "@/lib/writing";
import rules from "@/data/grammar-rules.json";
import oldTexts from "./old-lessons.json";

/** The names of the files. The number is the place in the course. */
const UNITS = [
  "01-daily-routine",
  "02-eight-kinds-of-words",
  "03-am-is-are",
  "04-one-child-two-children",
  "05-food-and-drink",
  "06-i-work-she-works",
  "07-family-and-people",
  "08-this-that-there-is",
  "09-a-an-the",
  "10-airport",
  "11-in-on-at",
  "12-around-the-city",
  "13-do-you-like-tea",
  "14-i-worked-i-went",
  "15-shopping",
  "16-i-work-i-am-working",
  "17-university-life",
  "18-some-any-much-many",
  "19-i-have-lived",
  "20-always-hardly-still",
  "21-at-the-doctor",
  "22-bigger-the-biggest",
  "23-too-hot-old-enough",
  "24-by-until-between",
  "25-talking-about-projects",
  "26-will-going-to",
  "27-i-was-sleeping",
  "28-because-so-although",
  "29-technology",
  "30-can-must-should",
  "31-could-may-might",
  "32-let-me-make-me",
  "33-feelings",
  "34-reading-to-read",
  "35-each-every-both",
  "36-do-or-make",
  "37-cv-and-experience",
  "38-if-it-rains",
  "39-i-used-to-live",
  "40-give-up-turn-it-off",
  "41-i-agree",
  "42-the-train-had-left",
  "43-had-better",
  "44-job-interview",
  "45-it-has-been-raining",
  "46-it-was-built",
  "47-if-i-had-time",
  "48-the-man-who-called",
  "49-he-said",
  "50-because-of-thanks-to",
  "51-however-therefore",
  "52-according-to",
];
/** The units that are not there yet. Take a unit out when it is made. */
const STILL_TO_MAKE: readonly string[] = [
  "18-some-any-much-many",
  "20-always-hardly-still",
  "23-too-hot-old-enough",
  "24-by-until-between",
  "27-i-was-sleeping",
  "28-because-so-although",
  "31-could-may-might",
  "32-let-me-make-me",
  "34-reading-to-read",
  "35-each-every-both",
  "36-do-or-make",
  "39-i-used-to-live",
  "40-give-up-turn-it-off",
  "41-i-agree",
  "42-the-train-had-left",
  "43-had-better",
  "45-it-has-been-raining",
  "46-it-was-built",
  "47-if-i-had-time",
  "48-the-man-who-called",
  "49-he-said",
  "50-because-of-thanks-to",
  "51-however-therefore",
  "52-according-to",
];
const MADE = UNITS.filter((name) => !STILL_TO_MAKE.includes(name));
/** The first six lessons are older than the rules for new units. */
const OLD = ["daily-routine", "airport", "university-life", "talking-about-projects", "cv-and-experience", "job-interview"];
/** The first grammar units came before the list of rules. */
const BEFORE_RULES = [
  "am-is-are", "i-work-she-works", "a-an-the", "in-on-at", "i-worked-i-went", "i-work-i-am-working",
  "i-have-lived", "bigger-the-biggest", "will-going-to", "can-must-should", "if-it-rains",
];
const MOST_WORDS = 12;
/** A longer answer to choose is wider than a phone. */
const MOST_LETTERS = 30;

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
    expect(readdirSync("data/lessons")).toEqual(MADE.map((name) => `${name}.json`));
    expect(files.map(({ id }) => id)).toEqual(MADE.map((name) => name.slice(3)));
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

  it.each(byTitle(newUnits))("%s has 8 items, 2 to 4 mixed sentences, and 2 to 8 other answers for each", (_, file) => {
    expect(file.items).toHaveLength(8);
    expect(file.mixedSentences!.length).toBeGreaterThanOrEqual(2);
    expect(file.mixedSentences!.length).toBeLessThanOrEqual(4);
    for (const { sentence, acceptedSentences = [] } of [...file.items, ...file.mixedSentences!]) {
      expect(tooLong([sentence, ...acceptedSentences])).toEqual([]);
      expect([sentence, acceptedSentences.length >= 2 && acceptedSentences.length <= 8]).toEqual([sentence, true]);
    }
  });

  it.each(byTitle(newUnits))("%s has another Uzbek text for each item, so Translate asks for only one of them", (_, { items }) => {
    const texts = items.map(({ uzbek }) => uzbek.toLowerCase());
    expect(texts.filter((text, i) => texts.indexOf(text) !== i)).toEqual([]);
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
    expect(choose.flatMap(({ options }) => options).filter((option) => option.length > MOST_LETTERS)).toEqual([]);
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

describe("the grammar rules", () => {
  it("have the numbers 1 to 200", () => {
    expect(rules.map(({ number }) => number)).toEqual(Array.from({ length: 200 }, (_, i) => i + 1));
  });

  it("have a name, an explanation, a unit of the course and forms", () => {
    const ids = UNITS.map((name) => name.slice(3));
    for (const { name, about, unit, forms } of rules) {
      expect([name, name !== "" && about !== "" && forms.length > 0, ids.includes(unit)]).toEqual([name, true, true]);
    }
  });

  it("have forms that are items in their unit", () => {
    const later = STILL_TO_MAKE.map((name) => name.slice(3));
    const missing = rules
      .filter(({ unit }) => !later.includes(unit))
      .flatMap(({ number, unit, forms }) => {
        const words = files.find(({ id }) => id === unit)?.items.map(({ word }) => word) ?? [];
        return forms.filter((form) => !words.includes(form)).map((form) => `${number}: “${form}” is not in ${unit}`);
      });
    expect(missing).toEqual([]);
  });

  it("are in Learn with every word of their name, so a rule opens a page about it", () => {
    const missing = files.flatMap(({ id, title, learn }) => {
      if (!learn || BEFORE_RULES.includes(id)) return [];
      const { question, examples, table = [], choose } = learn;
      const texts = [title, question, ...examples.map(({ english }) => english), ...table.flat(), ...choose.flatMap((one) => [complete(one), ...one.options])];
      const words = slug(withoutMarks(texts.join(" ").replaceAll("…", " "))).split("-");
      return rules
        .filter(({ unit }) => unit === id)
        .flatMap(({ number, name }) => slug(name.replaceAll("…", " ")).split("-").filter((word) => !words.includes(word)).map((word) => `${number}: “${word}” is not in Learn of ${id}`));
    });
    expect(missing).toEqual([]);
  });

  it("are in every grammar unit", () => {
    const withRules = new Set(rules.map(({ unit }) => unit));
    expect(files.filter(({ id, topic }) => topic === "grammar" && !withRules.has(id))).toEqual([]);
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
