/**
 * The one format for all lessons: the files in /data/lessons and the exercises
 * from the Import page. Its rules, and clear messages when a text breaks them.
 */
import { z } from "zod";
import { splitWords } from "./answer";
import { STORAGE_PREFIX } from "./app";
import { findJsonEnd } from "./json-mistake";
import { LEVELS } from "./types";
import { findForm } from "./writing";

export const MOST_ITEMS = 100;
/** Much more than 100 items need. It keeps a wrong text from blocking the page. */
export const MOST_CHARACTERS = 1_000_000;

const missingOr = (problem: string) => (issue: { input?: unknown }) =>
  issue.input === undefined ? "This field is missing." : problem;

const text = (about: string) =>
  z
    .string({ error: missingOr('This must be text in "quotes".') })
    .trim()
    .min(1, "The text is empty.")
    .describe(about);

/** Text that the learner types, so it needs something to type. */
const typedText = (about: string) =>
  text(about).refine((value) => value === "" || splitWords(value).length > 0, "This needs at least one letter.");

const acceptedSentences = z
  .array(typedText("Another correct sentence."), { error: "This must be a list of texts: [ … ]." })
  .describe(
    "Other correct answers in Translate mode. Capital letters, punctuation and short forms like I'm are never a problem.",
  )
  .optional();

const itemSchema = z
  .object(
    {
      word: typedText("The word or phrase to learn."),
      partOfSpeech: text("For example: noun, verb, phrasal verb, adjective."),
      ipa: text("Pronunciation, for example /ˈdedlaɪn/."),
      uzbek: text("Translation of the word, in Latin script."),
      sentence: typedText("One sentence with the word."),
      sentenceUzbek: text("Translation of the sentence."),
      formInSentence: text("The word as it is in the sentence, for example “launched” for “launch”."),
      note: text("One short usage or grammar tip."),
      acceptedSentences,
    },
    { error: missingOr("This must be an object: { … }.") },
  )
  .refine((item) => findForm(item.sentence, item.formInSentence) !== null, {
    path: ["formInSentence"],
    error: (issue) => `“${(issue.input as { formInSentence: string }).formInSentence}” is not in the sentence.`,
    // Without this, the problem would hide until every other field is right.
    when: ({ value }) => isObject(value) && isFilled(value.sentence) && isFilled(value.formInSentence),
  });

const mixedSentenceSchema = z.object(
  {
    sentence: typedText("One sentence with two or more words from the items."),
    sentenceUzbek: text("Translation of the sentence."),
    acceptedSentences,
  },
  { error: missingOr("This must be an object: { … }.") },
);

export const lessonSchema = z.object({
  version: z.literal(1, { error: missingOr("This must be the number 1.") }).describe("Always 1."),
  id: text("A name that no other lesson has, for example university-words-01."),
  title: text("The name on the screen."),
  level: z.enum(LEVELS, { error: missingOr("Use A2, B1 or B2.") }).describe("The CEFR level."),
  items: z
    .array(itemSchema, { error: missingOr("This must be a list: [ … ].") })
    .min(1, "Add at least one item.")
    .max(MOST_ITEMS, `There are too many items. The most is ${MOST_ITEMS}.`)
    .describe("Every item gives two steps: first the word, then the sentence."),
  mixedSentences: z
    .array(mixedSentenceSchema, { error: "This must be a list: [ … ]." })
    .max(MOST_ITEMS, `There are too many mixed sentences. The most is ${MOST_ITEMS}.`)
    .describe("Sentences that mix the words. Each one comes as soon as all of its words were practised.")
    .optional(),
});

export type LessonFile = z.infer<typeof lessonSchema>;
export type LessonItem = LessonFile["items"][number];
export type MixedSentence = NonNullable<LessonFile["mixedSentences"]>[number];

export interface Problem {
  /** For example "Item 3, “uzbek”". Empty when it is about the whole text. */
  where: string;
  what: string;
}

export type LessonCheck =
  | {
      file: LessonFile;
      /** Names of fields that the app does not use, because they may be typing mistakes. */
      notUsed: string[];
    }
  | { problems: Problem[] };

/**
 * Reads the first exercise in a pasted text or a file. The JSON may be inside a
 * ```json code fence, with other text around it. When more exercises come after
 * it, `rest` is the text with them.
 */
export function readLesson(source: string): LessonCheck & { rest?: string } {
  if (source.length > MOST_CHARACTERS) return failed("This text is too long for one exercise.");
  const [start, json] = findJson(source);
  if (!/^[{[]/.test(json)) return failed("This is not JSON. It must start with { and end with }.");

  let end = json.length;
  let data = parse(json);
  if (data === undefined) {
    const found = findJsonEnd(json);
    if (found === null) return failed("This is not valid JSON.");
    if (typeof found !== "number") {
      const line = source.slice(0, start + found.at).split("\n").length;
      const place = placeOf(found.path);
      return { problems: [{ where: place ? `${place} (line ${line})` : `Line ${line}`, what: found.what }] };
    }
    end = found;
    data = parse(json.slice(0, end));
    if (data === undefined) return failed("This is not valid JSON.");
  }
  const rest = source.slice(start + end).replace(/^\s*```/, "").trim();
  return { ...checkLesson(data), ...(/\{\s*"/.test(rest) && { rest }) };
}

export function checkLesson(data: unknown): LessonCheck {
  if (!isObject(data)) return failed("The JSON must be one { … } object with a title, a level and items.");
  if (data.app === STORAGE_PREFIX) {
    return failed("This file is your progress, not an exercise. You can import it in Settings.");
  }
  const result = lessonSchema.safeParse(data);
  if (!result.success) {
    return { problems: result.error.issues.map(({ path, message }) => ({ where: placeOf(path), what: message })) };
  }
  const { items, mixedSentences = [] } = data as { items: object[]; mixedSentences?: object[] };
  const notUsed = new Set([
    ...otherFields([data], { $schema: true, ...lessonSchema.shape }),
    ...otherFields(items, itemSchema.shape),
    ...otherFields(mixedSentences, mixedSentenceSchema.shape),
  ]);
  return { file: result.data, notUsed: [...notUsed] };
}

/** The names of all fields that are not in the format. */
function otherFields(parts: readonly object[], format: object): string[] {
  return parts.flatMap((part) => Object.keys(part)).filter((name) => !Object.hasOwn(format, name));
}

export function problemText({ where, what }: Problem): string {
  return where ? `${where}: ${what}` : what;
}

const failed = (what: string): LessonCheck => ({ problems: [{ where: "", what }] });

/** ["items", 2, "uzbek"] gives "Item 3, “uzbek”". */
function placeOf(path: readonly PropertyKey[]): string {
  const [first, number, field, text] = path;
  if (typeof first !== "string") return "";
  const one = first === "items" ? "Item" : first === "mixedSentences" ? "Mixed sentence" : null;
  if (one === null || number === undefined) return `“${first}”`;
  return [
    `${one} ${Number(number) + 1}`,
    field !== undefined && `“${String(field)}”`,
    text !== undefined && `text ${Number(text) + 1}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/** undefined when it is not valid JSON. */
function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

/** The first JSON and where it starts: inside a code fence, or after some normal text. */
function findJson(source: string): [start: number, json: string] {
  let [from, to] = [0, source.length];
  const fence = [...source.matchAll(/```(?:[a-z0-9]*\s)?([\s\S]*?)(?:```|$)/gi)].find(([, inside]) =>
    /^\s*[{[]/.test(inside),
  );
  if (fence) {
    from = fence.index + fence[0].indexOf(fence[1], 3);
    to = from + fence[1].length;
  } else if (!/^\s*\[/.test(source)) {
    const bracket = source.indexOf("{");
    // With a "field": before it, this is not the first bracket. The first one was not copied.
    if (!/"\s*:/.test(source.slice(0, bracket))) from = Math.max(0, bracket);
  }
  const inside = source.slice(from, to);
  const spaces = inside.length - inside.trimStart().length;
  // Web pages and Word have a special space that JSON does not know.
  return [from + spaces, inside.trim().replace(/\u00a0/g, " ")];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isFilled = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
