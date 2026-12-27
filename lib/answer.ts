/**
 * Answer checking. Pure functions, no React and no browser APIs.
 *
 * Capital letters and punctuation never count. Apostrophes do count, because
 * "its" and "it's" are different words, but curly and straight ones are equal.
 */

const APOSTROPHES = /[\u2018\u2019\u201B\u02BB\u02BC\u0060\u00B4\u2032\uFF07]/g;
const HYPHENS = /[-\u2010\u2011\u2012\u2013\u2014/]+/;

/** The part of a word that is compared: "Team." and "team" are both "team". */
export function normalizeWord(word: string): string {
  return word
    .replace(APOSTROPHES, "'") // before normalize(), which would break up "´"
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}']/gu, "")
    .replace(/^'+|'+$/g, "");
}

/** One word of a sentence, with the punctuation around it kept apart. */
export interface Word {
  before: string;
  text: string;
  after: string;
  /** What a typed word must equal after `normalizeWord`. */
  key: string;
}

/** Splits a sentence into the words the learner has to type. */
export function splitWords(sentence: string): Word[] {
  const words: Word[] = [];
  for (const token of sentence.trim().split(/\s+/)) {
    const key = normalizeWord(token);
    if (!key) {
      // A lone dash or bullet is not a word: show it after the previous one.
      const previous = words.at(-1);
      if (previous && token) previous.after += ` ${token}`;
      continue;
    }
    const [, before = "", text = token, after = ""] =
      /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u.exec(token) ?? [];
    words.push({ before, text, after, key });
  }
  return words;
}

/** Level 2 shows only this: the first letter of each word. */
export function firstLetters(sentence: string): string[] {
  return splitWords(sentence).map((word) => [...word.text][0]);
}

/** Word slots: is each word of the answer typed correctly? */
export function checkWords(typed: readonly string[], answer: readonly Word[]): boolean[] {
  return answer.map((word, i) => normalizeWord(typed[i] ?? "") === word.key);
}

export interface TextWord {
  /** Position in the typed text, so the word can be marked in place. */
  start: number;
  end: number;
  ok: boolean;
  /** Wrong because it is one word too many, so it has to go away. */
  extra: boolean;
}

export interface TextCheck {
  correct: boolean;
  /** The accepted answer that is closest to the typed text. */
  answer: string;
  /** The typed words, in order. */
  words: TextWord[];
  /** For each word of `answer`: is it in the typed text, in the right place? */
  found: boolean[];
  /** Words of the answer that have nothing in their place. */
  missing: number;
  /** Positions in the typed text where something is missing. */
  gaps: number[];
}

/** What to draw in the text box after a check. */
export type TextMarks = Pick<TextCheck, "words" | "gaps">;

/**
 * Keeps the marks of the words that did not change while the learner types, so
 * fixing one word does not hide the other mistakes.
 */
export function moveMarks(marks: TextMarks, before: string, after: string): TextMarks {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && before[start] === after[start]) start++;
  let tail = 0;
  while (tail < shorter - start && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  const end = before.length - tail;
  const shift = after.length - before.length;

  // A word that touches the change is a different word now.
  const words = marks.words.flatMap((word) => {
    if (word.end < start || (word.end === start && /^(\s|$)/.test(after.slice(start)))) return [word];
    if (word.start > end || (word.start === end && /(^|\s)$/.test(after.slice(0, end + shift)))) {
      return [{ ...word, start: word.start + shift, end: word.end + shift }];
    }
    return [];
  });
  // A gap is the whole space between two words, so a new word there closes it.
  const gaps = marks.gaps.flatMap((gap) => {
    const gapEnd = gap + /^\s*/.exec(before.slice(gap))![0].length;
    if (gapEnd < start) return [gap];
    return gap > end ? [gap + shift] : [];
  });
  return { words, gaps };
}

export interface TextOptions {
  /** Treat "I'm" and "I am" as the same answer. For Translate mode. */
  contractions?: boolean;
}

/**
 * Free text: compares what was typed with every accepted answer, picks the
 * closest one and says which typed words are right.
 */
export function checkText(
  typed: string,
  answers: readonly string[],
  options: TextOptions = {},
): TextCheck {
  const tokens = [...typed.matchAll(/\S+/g)]
    .map((match) => ({ text: match[0], start: match.index, end: match.index + match[0].length }))
    .filter((token) => normalizeWord(token.text) !== "");
  const typedUnits = toUnits(tokens.map((token) => token.text), options);

  let best: { answer: string; cost: number; path: Step[]; units: Unit[] } | null = null;
  for (const answer of answers) {
    const words = splitWords(answer).map((word) => word.text);
    // "check-in" may be typed as "check in" or as "checkin".
    const variants = [toUnits(words, options)];
    if (words.some((word) => HYPHENS.test(word))) {
      variants.push(toUnits(words, options, false));
    }
    for (const units of variants) {
      const { cost, path } = align(typedUnits, units);
      if (!best || cost < best.cost) best = { answer, cost, path, units };
    }
  }
  if (!best) throw new Error("checkText needs at least one accepted answer");

  const words = tokens.map(({ start, end }) => ({ start, end, ok: true, extra: true }));
  const found = splitWords(best.answer).map(() => true);
  let missing = 0;
  const gaps = new Set<number>();
  let position = words[0]?.start ?? 0;
  for (const step of best.path) {
    if (step.typed !== null) {
      const word = words[typedUnits[step.typed].word];
      position = word.end;
      if (step.answer !== null) word.extra = false;
    }
    if (step.same) continue;
    if (step.typed !== null) words[typedUnits[step.typed].word].ok = false;
    if (step.answer !== null) found[best.units[step.answer].word] = false;
    if (step.typed === null) {
      missing += 1;
      gaps.add(position);
    }
  }

  return {
    correct: tokens.length > 0 && best.path.every((step) => step.same),
    answer: best.answer,
    words,
    found,
    missing,
    gaps: [...gaps],
  };
}

/** The word a hint should help with: the first one that is not right yet. */
export function nextWord(check: TextCheck): number {
  const index = check.found.indexOf(false);
  return index === -1 ? check.found.length - 1 : index;
}

/** A piece of a word that is compared on its own: "I'm" has two, "I" and "am". */
interface Unit {
  key: string;
  word: number;
}

function toUnits(words: readonly string[], options: TextOptions, splitHyphens = true): Unit[] {
  return words.flatMap((word, index) => {
    const parts = splitHyphens ? word.split(HYPHENS) : [word];
    return parts
      .map(normalizeWord)
      .filter((key) => key !== "")
      .flatMap((key) => (options.contractions ? openShortForm(key) : [key]))
      .map((key) => ({ key, word: index }));
  });
}

// Maps and not plain objects, because a plain object also has a "constructor",
// and that is a normal word in a lesson about programming.
const IRREGULAR_CONTRACTIONS = new Map([
  ["can't", ["can", "not"]],
  ["cannot", ["can", "not"]],
  ["won't", ["will", "not"]],
  ["shan't", ["shall", "not"]],
]);
const ENDINGS: Record<string, string> = { m: "am", re: "are", ve: "have", ll: "will" };

/** "i'm" gives "i" and "am". The two parts are compared with `sameUnit`. */
export function openShortForm(key: string): string[] {
  const irregular = IRREGULAR_CONTRACTIONS.get(key);
  if (irregular) return irregular;
  const negative = /^(.+)n't$/.exec(key);
  if (negative) return [negative[1], "not"];
  const ending = /^(.+)'(m|re|ve|ll)$/.exec(key);
  if (ending) return [ending[1], ENDINGS[ending[2]]];
  // 's and 'd have more than one meaning, so they stay and match them all.
  const open = /^(.+)('s|'d)$/.exec(key);
  if (open) return [open[1], open[2]];
  return [key];
}

const OPEN_ENDINGS = new Map([
  ["'s", ["is", "has", "us"]],
  ["'d", ["would", "had", "did"]],
]);

export function sameUnit(a: string, b: string): boolean {
  return a === b || !!OPEN_ENDINGS.get(a)?.includes(b) || !!OPEN_ENDINGS.get(b)?.includes(a);
}

interface Step {
  typed: number | null;
  answer: number | null;
  same: boolean;
}

/** Word-level edit distance, with the path that explains it. */
function align(typed: readonly Unit[], answer: readonly Unit[]): { cost: number; path: Step[] } {
  const rows = typed.length + 1;
  const columns = answer.length + 1;
  const cost = Array.from({ length: rows }, () => new Array<number>(columns).fill(0));
  for (let i = 1; i < rows; i++) cost[i][0] = i;
  for (let j = 1; j < columns; j++) cost[0][j] = j;

  const swap = (i: number, j: number) => {
    const a = typed[i - 1].key;
    const b = answer[j - 1].key;
    if (sameUnit(a, b)) return 0;
    // Two wrong pairs cost more than one missing and one extra word. So a word in
    // the wrong place never makes the right words next to it wrong. A typo costs
    // less than a completely different word.
    return 1.9 - similarity(a, b) * 0.9;
  };
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < columns; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j - 1] + swap(i, j),
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
      );
    }
  }

  const path: Step[] = [];
  const equal = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  let i = typed.length;
  let j = answer.length;
  while (i > 0 || j > 0) {
    // Checking "missing" first keeps matches as early in the answer as possible.
    if (j > 0 && equal(cost[i][j], cost[i][j - 1] + 1)) {
      path.push({ typed: null, answer: --j, same: false });
    } else if (i > 0 && j > 0 && equal(cost[i][j], cost[i - 1][j - 1] + swap(i, j))) {
      const same = sameUnit(typed[i - 1].key, answer[j - 1].key);
      path.push({ typed: --i, answer: --j, same });
    } else {
      path.push({ typed: --i, answer: null, same: false });
    }
  }
  return { cost: cost[typed.length][answer.length], path: path.reverse() };
}

/** 1 for equal words, 0 for words with nothing in common. */
function similarity(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(above + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return 1 - row[b.length] / Math.max(a.length, b.length, 1);
}

/**
 * A hint for one word. The first level shows half of the letters, the second
 * shows the whole word. Very short words are shown at once.
 */
export function hintText(word: string, level: 1 | 2): string {
  const letters = [...word];
  if (level === 2 || letters.length <= 2) return word;
  const shown = Math.ceil(letters.length / 2);
  return letters.slice(0, shown).join("") + "·".repeat(letters.length - shown);
}

export function isFullHint(word: string, level: 1 | 2): boolean {
  return hintText(word, level) === word;
}
