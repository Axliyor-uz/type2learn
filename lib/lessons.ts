/** Turns lesson files into lessons that can be practised. */
import { splitWords } from "./answer";
import type { Exercises } from "./exercises";
import { plural } from "./format";
import type { LessonFile, LessonItem, MixedSentence } from "./lesson-file";
import type { Lesson, LessonPage, Step } from "./types";
import { itemsIn } from "./writing";

/** Every lesson, the learner's own exercises first. They win when two have the same id. */
export function allLessons(builtIn: readonly LessonFile[], exercises: Exercises): Lesson[] {
  const own = new Set(exercises.map(({ id }) => id));
  return [
    ...exercises.map((file) => toLesson(file, true)),
    ...builtIn
      .map((file, i): Lesson => ({ ...toLesson(file, false), unit: i + 1 }))
      .filter(({ id }) => !own.has(id)),
  ];
}

/**
 * Every item gives two steps: type the word, then type the sentence. A mixed
 * sentence comes as soon as all of its words were practised. The mixed sentences
 * stay in the order of the file, because the last ones can be a story.
 */
export function toLesson(file: LessonFile, imported: boolean): Lesson {
  const ids = new Set<string>();
  const toStep = (step: Omit<Step, "id" | "lessonId" | "topic">): Step => {
    const name = `${file.id}/${slug(step.english)}`;
    let id = name;
    for (let number = 2; ids.has(id); number++) id = `${name}-${number}`;
    ids.add(id);
    return { id, lessonId: file.id, topic: file.topic, ...step };
  };
  const sentenceStep = (from: MixedSentence, items: readonly LessonItem[]) =>
    toStep({
      kind: "sentence",
      english: from.sentence,
      uzbek: from.sentenceUzbek,
      accepted: from.acceptedSentences ?? [],
      items,
    });

  // In grammar, "apple" is not right for "an apple".
  const accepted = file.topic === "grammar" ? () => [] : otherForms;
  /** The steps after each item. */
  const steps = file.items.map((item) => [
    toStep({ kind: "word", english: item.word, uzbek: item.uzbek, accepted: accepted(item), items: [item] }),
    sentenceStep(item, [item]),
  ]);
  let place = 0;
  for (const mixed of file.mixedSentences ?? []) {
    const items = itemsIn(mixed.sentence, file.items, file.topic);
    place = Math.max(place, ...items.map((item) => file.items.indexOf(item)));
    steps[place].push(sentenceStep(mixed, items));
  }
  return { ...file, steps: steps.flat(), imported };
}

export function slug(text: string): string {
  return splitWords(text)
    .map((word) => word.key.replace(/'/g, ""))
    .join("-");
}

/** "breakfast, wake up, early, and 3 more words" */
export function firstWords(items: readonly LessonItem[], most = 6): string {
  const words = items.slice(0, most).map((item) => item.word);
  const more = items.length - words.length;
  return more > 0 ? `${words.join(", ")}, and ${plural(more, "more word")}` : words.join(", ");
}

/** "20 items and 12 mixed sentences" */
export function sizeOf({ items, mixedSentences = [] }: Pick<LessonFile, "items" | "mixedSentences">): string {
  const mixed = mixedSentences.length;
  return plural(items.length, "item") + (mixed > 0 ? ` and ${plural(mixed, "mixed sentence")}` : "");
}

/** "launch" is also right as "to launch", and "deadline" as "a deadline". */
function otherForms({ word, partOfSpeech }: Pick<LessonItem, "word" | "partOfSpeech">): string[] {
  const bare = word.replace(/^(to|an?|the)\s+/i, "");
  const fronts = /\bverb\b/i.test(partOfSpeech) ? ["to"] : /\bnoun\b/i.test(partOfSpeech) ? ["a", "an", "the"] : [];
  return [bare, ...fronts.map((front) => `${front} ${bare}`)].filter((form) => form !== word);
}

/**
 * The address of a page of a lesson. Every lesson in /data has its own pages, but
 * the pages are built before an exercise is imported, so all of those share one.
 */
export function practiceHref({ id, imported }: Pick<Lesson, "id" | "imported">, page: LessonPage): string {
  return imported ? `/practice/imported?${new URLSearchParams({ id, mode: page })}` : `/practice/${id}/${page}`;
}
