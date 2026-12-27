/** Which words are in a sentence? For Write mode, and for mixed sentences. */
import { normalizeWord, openShortForm, sameUnit, splitWords } from "./answer";
import { IRREGULAR_FORMS } from "./irregular-forms";
import type { LessonItem } from "./lesson-file";
import type { WritingEntry } from "./progress";
import type { Lesson, Topic } from "./types";

/** Small words that may change: "a light breakfast", "my light breakfast". */
const FLEXIBLE = new Set([
  "a", "an", "the", "my", "your", "his", "her", "its", "our", "their",
  "this", "that", "these", "those", "some", "any",
]);

/** "face a challenge" also matches "faced the same big challenge". */
const LONGEST_GAP = 3;

export const WORDS_PER_ROUND = 3;

/** The words for the next round: the ones with the fewest sentences so far. */
export function chooseWords(lesson: Lesson, writings: readonly WritingEntry[]): LessonItem[] {
  const written = (word: string) =>
    writings.filter((entry) => entry.lessonId === lesson.id && entry.expression === word).length;
  return [...new Map(lesson.items.map((item) => [item.word, item])).values()]
    .map((item) => ({ item, count: written(item.word) }))
    .sort((a, b) => a.count - b.count)
    .slice(0, WORDS_PER_ROUND)
    .map(({ item }) => item)
    .sort((a, b) => lesson.items.indexOf(a) - lesson.items.indexOf(b));
}

/** What a sentence needs: the expression, or one of its other forms. */
export interface Task {
  expression: string;
  forms?: readonly string[];
  /** Only these words count, and not another form of them. */
  exact?: boolean;
}

/** The word of an item, in any form. In grammar the form is the word, so “go” is not right for “went”. */
export function taskOf({ word, formInSentence, partOfSpeech }: LessonItem, topic: Topic = "words"): Task {
  if (topic === "grammar") return { expression: word, forms: [formInSentence], exact: true };
  return { expression: word, forms: [formInSentence, ...(/\bad[jv]/i.test(partOfSpeech) ? comparisons(word) : [])] };
}

/** "easy" gives "easier" and "easiest". Only for adjectives, because a "worker" is not a form of "work". */
function comparisons(word: string): string[] {
  const stem = word
    .replace(/e$/, "")
    .replace(/([^aeiou])y$/, "$1i")
    .replace(/^([^aeiou]*[aeiou])([bdgmnpt])$/, "$1$2$2");
  return [`${stem}er`, `${stem}est`];
}

/** The items whose words are in a sentence, in the order of the sentence. */
export function itemsIn(sentence: string, items: readonly LessonItem[], topic?: Topic): LessonItem[] {
  const words = keys(sentence);
  const found = items.flatMap((item) => {
    const places = findTask(words, taskOf(item, topic));
    return places ? [{ item, places }] : [];
  });
  // In grammar, "she does not know" has the form "does not", and not the form "does".
  const isPart = (places: readonly number[]) =>
    found.some((other) => other.places.length > places.length && places.every((place) => other.places.includes(place)));
  return found
    .filter(({ places }) => topic !== "grammar" || !isPart(places))
    .sort((a, b) => a.places[0] - b.places[0])
    .map(({ item }) => item);
}

export type SentenceProblem = "empty" | "no-expression" | "too-short" | "copied";

/** Returns what to fix first, or null when the sentence is fine. */
export function checkSentence(
  sentence: string,
  task: Task,
  /** Sentences the learner has already seen, so they write a new one. */
  known: readonly string[] = [],
): SentenceProblem | null {
  const words = keys(sentence);
  if (words.length === 0) return "empty";
  if (!usesExpression(sentence, task)) return "no-expression";
  if (words.length < keys(task.expression).length + 2) return "too-short";
  if (known.some((other) => keys(other).join(" ") === words.join(" "))) return "copied";
  return null;
}

export function usesExpression(sentence: string, task: Task): boolean {
  return findTask(keys(sentence), task) !== null;
}

/**
 * The position of the expression in the sentence, as word numbers.
 * Verbs may change their form, and small words like "a" and "my" may change.
 */
export function findExpression(sentence: string, expression: string): number[] | null {
  return findIn(keys(sentence), expression);
}

function findTask(words: readonly string[], { expression, forms = [], exact = false }: Task): number[] | null {
  for (const form of new Set([expression, ...forms])) {
    const found = exact ? findExact(words, form) : findIn(words, form);
    if (found) return found;
  }
  return null;
}

function findIn(words: readonly string[], expression: string): number[] | null {
  return search(words, mainWords(expression), sameWord);
}

/** For grammar. Small words count here too, and “she's working” has “is working”, because a short form is two words. */
function findExact(words: readonly string[], expression: string): number[] | null {
  const units = words.flatMap((word, at) => openShortForm(word).map((key) => ({ key, at })));
  const found = search(units.map(({ key }) => key), keys(expression).flatMap(openShortForm), sameUnit);
  return found && found.map((i) => units[i].at);
}

/** The places of the wanted words, in their order and near to each other. */
function search(
  words: readonly string[],
  wanted: readonly string[],
  isSame: (word: string, wanted: string) => boolean,
): number[] | null {
  const from = (start: number, end: number, index: number): number[] | null => {
    if (index === wanted.length) return [];
    for (let i = start; i < Math.min(end, words.length); i++) {
      if (!isSame(words[i], wanted[index])) continue;
      const rest = from(i + 1, i + 2 + LONGEST_GAP, index + 1);
      if (rest) return [i, ...rest];
    }
    return null;
  };
  return from(0, words.length, 0);
}

/** Remembers its answers: an exercise asks for the same words again and again. */
function remember<Answer>(work: (text: string) => Answer): (text: string) => Answer {
  const answers = new Map<string, Answer>();
  return (text) => {
    if (!answers.has(text)) answers.set(text, work(text));
    return answers.get(text)!;
  };
}

/** The words of an expression that must be in the sentence. */
const mainWords = remember((expression): readonly string[] => {
  // "to hand in" is only the name of the verb. The sentence may have "handed in".
  const all = keys(expression).filter((word, i, list) => i > 0 || word !== "to" || list.length === 1);
  const main = all.filter((word) => !FLEXIBLE.has(word));
  return main.length > 0 ? main : all;
});

/** A piece of a sentence. The used ones have a colour. */
export interface Piece {
  text: string;
  used: boolean;
}

/** The learner's sentence in pieces, with the words of the expression, or of more than one. */
export function markExpression(sentence: string, ...tasks: Task[]): Piece[] {
  const words = keys(sentence);
  const used = tasks.flatMap((task) => findTask(words, task) ?? []);
  const pieces: Piece[] = [];
  let position = 0;
  let index = 0;
  for (const match of sentence.matchAll(/[^\s\-–—/]+/g)) {
    const [word] = splitWords(match[0]);
    if (!word) continue;
    if (used.includes(index)) {
      const start = match.index + word.before.length;
      pieces.push({ text: sentence.slice(position, start), used: false }, { text: word.text, used: true });
      position = start + word.text.length;
    }
    index++;
  }
  pieces.push({ text: sentence.slice(position), used: false });
  return pieces.filter((piece) => piece.text !== "");
}

/**
 * Where the exact words are in a sentence from a lesson, as [start, end].
 * Capital letters do not matter, and a whole word is better than a part of one.
 */
export function findForm(sentence: string, form: string): [start: number, end: number] | null {
  const straight = (text: string) => text.replace(/[\u2018\u2019\u02BC]/g, "'");
  const wanted = straight(form.trim()).replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
  const text = straight(sentence);
  const inWord = (char: string | undefined) => /[\p{L}\p{N}]/u.test(char ?? "");
  const found = [...text.matchAll(new RegExp(wanted, "giu"))].map(
    ({ index, 0: match }): [number, number] => [index, index + match.length],
  );
  return found.find(([start, end]) => !inWord(text[start - 1]) && !inWord(text[end])) ?? found[0] ?? null;
}

export function markForm(sentence: string, form: string): Piece[] {
  const [start, end] = findForm(sentence, form) ?? [0, 0];
  return [
    { text: sentence.slice(0, start), used: false },
    { text: sentence.slice(start, end), used: true },
    { text: sentence.slice(end), used: false },
  ].filter((piece) => piece.text !== "");
}

/** A sentence from a lesson. In its own sentence, an item knows its exact form. */
export function markItems(sentence: string, items: readonly LessonItem[], topic?: Topic): Piece[] {
  const own = items.find((item) => item.sentence === sentence);
  return own ? markForm(sentence, own.formInSentence) : markExpression(sentence, ...items.map((item) => taskOf(item, topic)));
}

/** "part-time" counts as two words, because many learners write "part time". */
function keys(text: string): string[] {
  return splitWords(text.replace(/[-–—/]/g, " ")).map((word) => word.key);
}

/** Two forms of one word: "work" and "worked", "go" and "went". */
export function sameWord(a: string, b: string): boolean {
  const forms = baseForms(b);
  return [...baseForms(a)].some((form) => forms.has(form));
}

/** Every word this could be a form of. Some are not real words, and that is fine. */
const baseForms = remember((word): ReadonlySet<string> => {
  const key = normalizeWord(word).replace(/'s$/, "");
  const forms = new Set([key, ...(IRREGULAR_FORMS.get(key) ?? [])]);
  const add = (ending: string, ...replacements: string[]) => {
    if (!key.endsWith(ending) || key.length - ending.length < 2) return;
    const stem = key.slice(0, -ending.length);
    // "thing" and "red" are not forms of "the" and "re".
    if (/^(ed|ing)$/.test(ending) && !/[aeiouy]/.test(stem)) return;
    for (const replacement of replacements) forms.add(stem + replacement);
    // planned, running: the last letter is doubled.
    if (/([b-df-hj-np-tv-z])\1$/.test(stem) && ending !== "s") forms.add(stem.slice(0, -1));
  };
  add("s", "");
  add("es", "");
  add("ies", "y");
  add("ed", "", "e");
  add("ied", "y");
  add("ing", "", "e");
  return forms;
});
