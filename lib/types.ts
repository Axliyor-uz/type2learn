import type { LessonFile, LessonItem } from "./lesson-file";

/** CEFR levels of a lesson. The practice levels 1 to 3 are modes. */
export const LEVELS = ["A2", "B1", "B2"] as const;

/** What a lesson teaches. A lesson without a topic teaches words. */
export const TOPICS = ["words", "grammar"] as const;
export type Topic = (typeof TOPICS)[number];

/**
 * One thing to type. Every item has two: first its word, then its sentence.
 * Between the items come the mixed sentences.
 */
export interface Step {
  /** "<lesson id>/<english text as a slug>", so review can find it again. */
  id: string;
  lessonId: string;
  kind: "word" | "sentence";
  english: string;
  uzbek: string;
  /** Other correct answers in Translate mode. `english` is always accepted. */
  accepted: readonly string[];
  /** For the card with the answer: the item it comes from, or every item in a mixed sentence. */
  items: readonly LessonItem[];
  /** In a grammar lesson, only the exact form of an item has a colour in a mixed sentence. */
  topic?: Topic;
}

/** The content of a lesson file, ready to practise. */
export interface Lesson extends LessonFile {
  steps: Step[];
  /** From the Import page, not from /data/lessons. */
  imported: boolean;
  /** The place in the course, from 1. Only for lessons from /data/lessons. */
  unit?: number;
}

export const PRACTICE_MODES = ["level-1", "level-2", "level-3", "translate"] as const;
/** Modes that are checked and scored. */
export type PracticeMode = (typeof PRACTICE_MODES)[number];

/** A movie has no Uzbek text, so it has no Translate and no Write. */
export const MOVIE_MODES = ["level-1", "level-2", "level-3"] as const satisfies readonly PracticeMode[];
export type MovieMode = (typeof MOVIE_MODES)[number];

export const MODES = [...PRACTICE_MODES, "write"] as const;
export type Mode = (typeof MODES)[number];

/** Every page of a lesson. Learn is the first one. It is not a practice mode: it has no points and no review cards. */
export const LESSON_PAGES = ["learn", ...MODES] as const;
export type LessonPage = (typeof LESSON_PAGES)[number];

/** A local calendar day: "2026-12-25". */
export type DayKey = string;
