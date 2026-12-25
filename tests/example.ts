import type { LessonItem } from "@/lib/lesson-file";
import { toLesson } from "@/lib/lessons";
import type { Lesson } from "@/lib/types";

/** Small lessons for the tests. */
export const exampleItem = (changes: Partial<LessonItem> = {}): LessonItem => ({
  word: "deadline",
  partOfSpeech: "noun",
  ipa: "/ˈdedlaɪn/",
  uzbek: "topshirish muddati",
  sentence: "The deadline is Friday.",
  sentenceUzbek: "Topshirish muddati juma kuni.",
  formInSentence: "deadline",
  note: "A tip.",
  ...changes,
});

/** A lesson with one item for each word. The sentence of "passport" is "My passport is here." */
export function exampleLesson(id: string, words: readonly string[], imported = false): Lesson {
  const items = words.map((word) =>
    exampleItem({ word, sentence: `My ${word} is here.`, formInSentence: word }),
  );
  return toLesson({ version: 1, id, title: id, level: "A2", items }, imported);
}
