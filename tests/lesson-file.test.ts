import { describe, expect, it } from "vitest";
import { z } from "zod";
import { checkLesson, lessonSchema, MOST_CHARACTERS, problemText, readLesson, type Learn, type LessonFile } from "@/lib/lesson-file";

/** The example from the README. */
const EXAMPLE = `{
  "version": 1,
  "id": "university-words-01",
  "title": "University words 1",
  "level": "B1",
  "items": [
    {
      "word": "deadline",
      "partOfSpeech": "noun",
      "ipa": "/ˈdedlaɪn/",
      "uzbek": "topshirish muddati",
      "sentence": "The deadline for this project is Friday.",
      "sentenceUzbek": "Bu loyihaning topshirish muddati juma kuni.",
      "formInSentence": "deadline",
      "note": "Use 'the deadline for' before a task."
    }
  ]
}`;
const example: LessonFile = JSON.parse(EXAMPLE);
const item = example.items[0];
/** The page for grammar, from the README too. */
const learn: Learn = {
  question: "Finished, or still true?",
  picture: "have-lived",
  examples: [
    { english: "I **lived** in Samarkand.", uzbek: "Samarqandda yashaganman." },
    { english: "I **have lived** in Tashkent since 2023.", uzbek: "2023-yildan beri Toshkentda yashayman." },
  ],
  table: [["I, you, we, they", "**have**", "lived"], ["he, she, it", "**has**", "lived"]],
  choose: [
    { sentence: "She ___ here since May.", options: ["lived", "has lived"], right: "has lived" },
    { sentence: "I ___ there last year.", options: ["lived", "have lived"], right: "lived" },
  ],
};

const problemsOf = (check: ReturnType<typeof readLesson>) => ("problems" in check ? check.problems.map(problemText) : []);
const withItems = (...items: unknown[]) => problemsOf(checkLesson({ ...example, items }));
/** The example with one part of the text changed. */
const broken = (from: string, to: string) => {
  expect(EXAMPLE).toContain(from);
  return problemsOf(readLesson(EXAMPLE.replace(from, to)));
};

describe("a good exercise", () => {
  it("is read as it is", () => {
    expect(readLesson(EXAMPLE)).toEqual({ file: example, notUsed: [] });
  });

  it("may be in a code fence, also with other text around it", () => {
    for (const text of [
      "```json\n" + EXAMPLE + "\n```",
      "```\n" + EXAMPLE + "\n```",
      "Here is your exercise:\n\n```json\n" + EXAMPLE + "\n```\n\nHave fun!",
      "```json\n" + EXAMPLE, // the end of the fence was not copied
      "\uFEFF\n  " + EXAMPLE + "\n\n",
      // Copied with the mouse from an AI chat, so the fence is lost.
      "Here is part 1 of 5:\n\njson\n" + EXAMPLE + "\n\nWrite “next” for the next 20 words.",
      "```\ndeadline, launch\n```\n```json\n" + EXAMPLE + "\n```",
    ]) {
      expect(readLesson(text)).toEqual({ file: example, notUsed: [] });
    }
  });

  it("may be the first of more exercises in one text", () => {
    const second = EXAMPLE.replace("words 1", "words 2");
    for (const [before, between, after] of [
      ["```json\n", "\n```\n\nPart 2:\n\n```json\n", "\n```\nThat is all."],
      ["```json\n", "\n", "\n```"],
      ["Part 1\n", "\n\nPart 2\n", "\n\nThat is all."],
      ["", "", ""],
    ]) {
      const first = readLesson(before + EXAMPLE + between + second + after);
      expect(first).toMatchObject({ file: { title: "University words 1" } });
      const next = readLesson(first.rest!);
      expect(next).toMatchObject({ file: { title: "University words 2" } });
      expect(next.rest).toBeUndefined();
    }
  });

  it("may have 1 to 100 items and other accepted sentences", () => {
    const items = Array.from({ length: 100 }, () => ({ ...item, acceptedSentences: ["Friday is the deadline."] }));
    expect(checkLesson({ ...example, items })).toHaveProperty("file.items.length", 100);
  });

  it("may have sentences that mix the words", () => {
    const mixed = { sentence: "We met the deadline.", sentenceUzbek: "Muddatga ulgurdik." };
    const mixedSentences = [mixed, { ...mixed, acceptedSentences: ["We finished on time."] }];
    expect(checkLesson({ ...example, mixedSentences })).toEqual({ file: { ...example, mixedSentences }, notUsed: [] });
    expect(checkLesson({ ...example, mixedSentences: [] })).toHaveProperty("file.mixedSentences", []);
  });

  it("may be about grammar, with a page to learn it, and may have pictures", () => {
    const grammar = { ...example, topic: "grammar", learn, items: [{ ...item, picture: "alarm-clock" }] };
    expect(checkLesson(grammar)).toEqual({ file: grammar, notUsed: [] });
    // The drawing, the table and the page itself are not a must.
    const { picture, table, ...small } = learn;
    expect([picture, table]).toHaveLength(2);
    expect(problemsOf(checkLesson({ ...grammar, learn: small }))).toEqual([]);
    expect(problemsOf(checkLesson({ ...example, topic: "grammar" }))).toEqual([]);
    expect(problemsOf(checkLesson({ ...example, topic: "words" }))).toEqual([]);
  });

  it("loses the spaces around a text", () => {
    expect(checkLesson({ ...example, title: "  My words \n" })).toHaveProperty("file.title", "My words");
  });

  it("may have the form of the word in capital letters or with another apostrophe", () => {
    expect(withItems({ ...item, formInSentence: "THE DEADLINE" })).toEqual([]);
    expect(withItems({ ...item, sentence: "I don’t know the deadline.", formInSentence: "don't know" })).toEqual([]);
  });

  it("names the fields that the app does not use", () => {
    const check = checkLesson({ ...example, author: "me", items: [{ ...item, acceptedSentence: ["x"] }, { ...item, author: "me" }] });
    expect(check).toMatchObject({ notUsed: ["author", "acceptedSentence"] });
    const mixed = { sentence: "We met the deadline.", sentenceUzbek: "Muddatga ulgurdik.", note: "x", words: ["deadline"] };
    expect(checkLesson({ $schema: "…", ...example, mixedSentences: [mixed, mixed] })).toMatchObject({ notUsed: ["note", "words"] });
    const [first] = learn.choose;
    const more = { ...learn, title: "x", examples: [{ ...learn.examples[0], note: "x" }], choose: [{ ...first, uzbek: "x" }] };
    expect(checkLesson({ ...example, topic: "grammar", learn: more })).toMatchObject({ notUsed: ["title", "note", "uzbek"] });
  });
});

describe("wrong fields", () => {
  it("are named with the item number, the field and the problem", () => {
    const { uzbek, ...noUzbek } = item;
    expect(uzbek).toBeTruthy();
    expect(withItems(item, noUzbek, { ...item, note: "  " }, { ...item, ipa: 5 }, "deadline")).toEqual([
      "Item 2, “uzbek”: This field is missing.",
      "Item 3, “note”: The text is empty.",
      'Item 4, “ipa”: This must be text in "quotes".',
      "Item 5: This must be an object: { … }.",
    ]);
  });

  it.each(Object.keys(item))("%s is needed in every item", (field) => {
    expect(withItems({ ...item, [field]: undefined })).toEqual([`Item 1, “${field}”: This field is missing.`]);
    expect(withItems({ ...item, [field]: "" })).toEqual([`Item 1, “${field}”: The text is empty.`]);
  });

  it("are explained for the lesson too", () => {
    expect(problemsOf(checkLesson({ version: 2, id: " ", level: "C1", items: {} }))).toEqual([
      "“version”: This must be the number 1.",
      "“id”: The text is empty.",
      "“title”: This field is missing.",
      "“level”: Use A2, B1 or B2.",
      "“items”: This must be a list: [ … ].",
    ]);
    expect(problemsOf(checkLesson({}))).toHaveLength(5);
    expect(withItems()).toEqual(["“items”: Add at least one item."]);
    expect(withItems(...Array(101).fill(item))).toEqual(["“items”: There are too many items. The most is 100."]);
  });

  it("the form must be in the sentence, also when another field is wrong", () => {
    expect(withItems({ ...item, formInSentence: "deadlines" })).toEqual([
      "Item 1, “formInSentence”: “deadlines” is not in the sentence.",
    ]);
    for (const note of ["", undefined]) {
      expect(withItems({ ...item, formInSentence: "deadlines", note })).toHaveLength(2);
    }
  });

  it("are named for mixed sentences too", () => {
    const withMixed = (mixedSentences: unknown) => problemsOf(checkLesson({ ...example, mixedSentences }));
    const mixed = { sentence: "We met the deadline.", sentenceUzbek: "Muddatga ulgurdik." };
    expect(withMixed([mixed, { ...mixed, sentenceUzbek: undefined }, { ...mixed, sentence: "?" }, "x"])).toEqual([
      "Mixed sentence 2, “sentenceUzbek”: This field is missing.",
      "Mixed sentence 3, “sentence”: This needs at least one letter.",
      "Mixed sentence 4: This must be an object: { … }.",
    ]);
    expect(withMixed("x")).toEqual(["“mixedSentences”: This must be a list: [ … ]."]);
    expect(withMixed(Array(101).fill(mixed))).toEqual(["“mixedSentences”: There are too many mixed sentences. The most is 100."]);
    const text = JSON.stringify({ ...example, mixedSentences: [mixed] }, null, 2);
    expect(problemsOf(readLesson(text.replace('met the deadline.",', 'met the deadline."')))).toEqual([
      "Mixed sentence 1, “sentence” (line 20): A comma is missing after this.",
    ]);
  });

  it("are named for “learn” too", () => {
    const withLearn = (changes: object, topic: string | undefined = "grammar") =>
      problemsOf(checkLesson({ ...example, topic, learn: { ...learn, ...changes } }));
    const [first, second] = learn.choose;
    expect(withLearn({ question: undefined, examples: [learn.examples[0], { english: "Yes." }], table: [["he"], "she"] })).toEqual([
      "“learn”, “question”: This field is missing.",
      "“learn”, example 2, “uzbek”: This field is missing.",
      "“learn”, row 2: Every row must be a list: [ … ].",
    ]);
    expect(withLearn({ choose: [first, { ...second, right: "live" }, { ...second, sentence: "She lives here." }] })).toEqual([
      "“learn”, question 2, “right”: “live” is not in the options.",
      "“learn”, question 3, “sentence”: Write ___ one time, in the place of the answer.",
    ]);
    expect(withLearn({ choose: [{ ...first, options: ["a"], right: "a" }, { ...first, options: ["a", "a"], right: "a" }] })).toEqual([
      "“learn”, question 1, “options”: Give 2 to 4 answers.",
      "“learn”, question 2, “options”: One answer is here two times.",
    ]);
    expect(withLearn({ table: [["he", ""]], choose: [] })).toEqual([
      "“learn”, row 1, text 2: The text is empty.",
      "“learn”, “choose”: Add at least one question.",
    ]);
    expect(withLearn({ picture: "Have lived" })).toEqual(["“learn”, “picture”: Use only a-z, 0-9 and \"-\"."]);
    for (const topic of ["words", undefined]) {
      expect(problemsOf(checkLesson({ ...example, topic, learn }))).toEqual([
        '“learn”: This is only for grammar. Add "topic": "grammar", or delete it.',
      ]);
    }
    expect(problemsOf(checkLesson({ ...example, topic: "music" }))).toEqual(["“topic”: Use words or grammar."]);
    expect(withItems({ ...item, picture: "../carrot" })).toEqual(['Item 1, “picture”: Use only a-z, 0-9 and "-".']);
  });

  it("a text that is typed needs letters", () => {
    expect(withItems({ ...item, word: "?!" })).toEqual(["Item 1, “word”: This needs at least one letter."]);
    expect(withItems({ ...item, acceptedSentences: ["Fine.", "…"] })).toEqual([
      "Item 1, “acceptedSentences”, text 2: This needs at least one letter.",
    ]);
    expect(withItems({ ...item, acceptedSentences: "Fine." })).toEqual([
      "Item 1, “acceptedSentences”: This must be a list of texts: [ … ].",
    ]);
  });
});

describe("a text that is not JSON", () => {
  it("is explained in simple words", () => {
    expect(problemsOf(readLesson("deadline = topshirish muddati"))).toEqual([
      "This is not JSON. It must start with { and end with }.",
    ]);
    expect(problemsOf(readLesson(""))).toHaveLength(1);
    expect(problemsOf(readLesson("[]"))).toEqual([
      "The JSON must be one { … } object with a title, a level and items.",
    ]);
    expect(problemsOf(readLesson('{"app":"quillcrest","version":1,"progress":{}}'))[0]).toContain("Settings");
  });

  it("names the item, the field and the line of the first mistake", () => {
    expect(broken('muddati",', 'muddati"')).toEqual([
      "Item 1, “uzbek” (line 11): A comma is missing after this.",
    ]);
    expect(broken('"noun",', '"noun,')).toEqual([
      'Item 1, “partOfSpeech” (line 9): A quote " is missing at the end of this text. Every text must be on one line.',
    ]);
    expect(broken('before a task."', 'before a task.",')).toEqual([
      "Item 1, “note” (line 15): There is one comma too many after this.",
    ]);
    expect(broken("'the deadline for'", '"the deadline for"')).toEqual([
      'Item 1, “note” (line 15): Write a quote inside a text as \\" and not as ".',
    ]);
    expect(broken('"level": "B1"', '"level": B1')).toEqual(['“level” (line 5): Put this text in "quotes".']);
    expect(broken('"level": "B1"', "“level”: “B1”")).toEqual([
      'Line 5: JSON needs straight quotes " and not curly quotes “ ”.',
    ]);
    expect(broken('"level": "B1"', "'level': 'B1'")).toEqual([
      "Line 5: JSON needs double quotes \" and not single quotes '.",
    ]);
    expect(broken('"level": "B1"', '"level" "B1"')).toEqual(["Line 5: A colon : is missing after “level”."]);
    expect(broken('"level": "B1"', '"level": ')).toEqual(["“level” (line 5): The value is missing."]);
    expect(broken('"level": "B1",', "// my level")).toEqual(["Line 5: JSON cannot have comments. Delete this line."]);
    expect(broken("    }\n  ]\n", "  ]\n")).toEqual(["Item 1, “note” (line 15): A } is missing here."]);
  });

  it("says when the end is missing, or when there is too much", () => {
    expect(problemsOf(readLesson(EXAMPLE.slice(0, -30)))).toEqual([
      "Item 1, “note” (line 15): The text stops here, but it is not complete. Copy all of it again.",
    ]);
    expect(problemsOf(readLesson(EXAMPLE.slice(0, -2)))[0]).toContain("The text stops here");
    // The list was closed too early, so this is not just other text after the exercise.
    const early = EXAMPLE.replace("\n  ]\n}", "\n  ]\n},\n{}\n  ]\n}");
    expect(problemsOf(readLesson(early))).toEqual(["Line 18: There is more text after the last bracket."]);
  });

  it("counts the lines of the whole text, also with a code fence", () => {
    const text = "Your exercise:\n```json\n" + EXAMPLE.replace('muddati",', 'muddati"') + "\n```";
    expect(problemsOf(readLesson(text))[0]).toContain("(line 13)");
  });

  it("finds a mistake wherever a sign is missing", () => {
    // Take out every bracket, quote, colon and comma, one at a time.
    for (const { index } of EXAMPLE.matchAll(/[{}[\]":,]/g)) {
      const text = EXAMPLE.slice(0, index) + EXAMPLE.slice(index + 1);
      const check = readLesson(text);
      if ("file" in check) continue; // a comma inside a sentence
      expect([index, problemsOf(check)[0]]).not.toEqual([index, "This is not valid JSON."]);
      // The place is the line of the sign, or a line next to it. A missing bracket can show later.
      const line = Number(/line (\d+)/i.exec(problemsOf(check)[0])?.[1] ?? 1);
      if (/[":,]/.test(EXAMPLE[index])) {
        expect(Math.abs(line - EXAMPLE.slice(0, index).split("\n").length)).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("a text that is much too long", () => {
  it("is not read at all", () => {
    expect(problemsOf(readLesson(" ".repeat(MOST_CHARACTERS) + EXAMPLE))).toEqual(["This text is too long for one exercise."]);
  });
});

describe("data/lesson.schema.json", () => {
  // Editors use this file. After a change of the format: npx vitest run -u
  it("has the same rules as the app", async () => {
    const { $schema, properties, ...rest } = z.toJSONSchema(lessonSchema, { target: "draft-07" });
    const schema = {
      $schema,
      title: "Lesson",
      description: "Made from lib/lesson-file.ts. Your editor uses it to help you while you write a lesson.",
      ...rest,
      properties: { $schema: { type: "string" }, ...properties },
    };
    await expect(`${JSON.stringify(schema, null, 2)}\n`).toMatchFileSnapshot("../data/lesson.schema.json");
  });
});
