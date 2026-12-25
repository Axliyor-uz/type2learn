import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { problemText, readLesson, type LessonFile } from "./lesson-file";

/**
 * Reads every JSON file in /data/lessons, in file name order. Only for Server
 * Components and tests: the pages are built once, so no server is needed later.
 */
export function loadLessons(): LessonFile[] {
  const lessons: LessonFile[] = [];
  for (const name of readdirSync(path.join(process.cwd(), "data", "lessons")).sort()) {
    if (!name.endsWith(".json")) continue;
    const check = readLesson(readFileSync(path.join(process.cwd(), "data", "lessons", name), "utf8"));
    if ("problems" in check) throw new LessonError(name, check.problems.map(problemText));
    const { file, rest } = check;
    if (rest) throw new LessonError(name, ["This file has more than one exercise. Give each one its own file."]);
    if (!/^[a-z0-9-]+$/i.test(file.id)) {
      throw new LessonError(name, ["“id” is part of the address. Use only a-z, 0-9 and -"]);
    }
    if (lessons.some((other) => other.id === file.id)) {
      throw new LessonError(name, [`Another file already has the id “${file.id}”.`]);
    }
    lessons.push(file);
  }
  if (lessons.length === 0) throw new Error("Please add a lesson file to data/lessons.");
  return lessons;
}

class LessonError extends Error {
  constructor(name: string, problems: string[]) {
    super(`Please fix data/lessons/${name}:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
    this.name = "LessonError";
  }
}
