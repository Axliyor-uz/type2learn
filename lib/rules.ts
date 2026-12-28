/** The 200 grammar rules: which unit teaches a rule, and how to find one. */
import { normalizeWord } from "./answer";
import type { LessonItem } from "./lesson-file";
import type { Lesson } from "./types";

/** One rule of /data/grammar-rules.json. */
export interface Rule {
  /** From 1. */
  number: number;
  name: string;
  about: string;
  /** The id of the unit that teaches it. */
  unit: string;
  /** Items of this unit. The first one is the example of the rule. */
  forms: readonly string[];
}

/** Every group has 20 rules, in the order of their numbers. */
const GROUP_SIZE = 20;
export const RULE_GROUPS = [
  "Words",
  "Tenses",
  "Modals and conditions",
  "How many",
  "Prepositions and linking words",
  "Sentences and questions",
  "Comparing and adverbs",
  "Verb patterns",
  "Formal phrases",
  "Common mistakes",
] as const;

export interface RuleCard extends Rule {
  /** Missing only when the learner's own exercise has the id of the unit, and other words. */
  lesson?: Lesson;
  example?: LessonItem;
}

export function ruleCards(rules: readonly Rule[], lessons: readonly Lesson[]): RuleCard[] {
  const units = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  return rules.map((rule) => {
    const lesson = units.get(rule.unit);
    return { ...rule, lesson, example: lesson?.items.find(({ word }) => word === rule.forms[0]) };
  });
}

export interface RuleGroup {
  title: string;
  /** The numbers of its first and last rule. */
  first: number;
  last: number;
  cards: RuleCard[];
}

/** The groups that have something to show. */
export function groupRules(cards: readonly RuleCard[]): RuleGroup[] {
  return RULE_GROUPS.map((title, i) => {
    const [first, last] = [i * GROUP_SIZE + 1, (i + 1) * GROUP_SIZE];
    return { title, first, last, cards: cards.filter(({ number }) => number >= first && number <= last) };
  }).filter((group) => group.cards.length > 0);
}

/** Finds a number, a name, a form, or words in the example. */
export function findRules(cards: readonly RuleCard[], search: string): readonly RuleCard[] {
  const wanted = wordsOf(search);
  if (wanted.length === 0) return cards;
  return cards.filter(
    ({ number, name, forms, example }) =>
      wanted.join(" ") === String(number) ||
      [name, ...forms, example?.sentence ?? ""].some((text) => hasWords(wordsOf(text), wanted)),
  );
}

const wordsOf = (text: string) => text.split(/[\s/–—-]+/).map(normalizeWord).filter(Boolean);

/** The words are there one after the other. The last one can be only its start, because it is still typed. */
function hasWords(words: readonly string[], wanted: readonly string[]): boolean {
  const last = wanted.length - 1;
  return words.some((_, i) => wanted.every((word, j) => (j < last ? words[i + j] === word : words[i + j]?.startsWith(word))));
}
