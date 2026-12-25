/** A text to type, made of the sentences of one lesson. The MCP server gives it to an AI app. */
import type { LessonFile } from "./lesson-file";

export const TEXT_LEVELS = ["easy", "hard"] as const;
export type TextLevel = (typeof TEXT_LEVELS)[number];

/** Easy is A2. Hard is B1 and B2. */
export function practiceText(lessons: readonly LessonFile[], level: TextLevel, random: () => number = Math.random): string {
  const fitting = lessons.filter((lesson) => (lesson.level === "A2") === (level === "easy"));
  if (fitting.length === 0) return `There is no ${level} lesson yet.`;
  const lesson = fitting[Math.floor(random() * fitting.length)];
  return lesson.items.map((item) => item.sentence).join(" ");
}
