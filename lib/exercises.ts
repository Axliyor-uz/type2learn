/** The learner's own exercises from the Import page. Pure functions. */
import { checkLesson, type LessonFile } from "./lesson-file";

/** The exercises in the order of import. Every id is there only once. */
export type Exercises = readonly LessonFile[];

/** Adds an exercise at the end. One with the same id is replaced in its place. */
export function putExercise(exercises: Exercises, file: LessonFile): LessonFile[] {
  return exercises.some(({ id }) => id === file.id)
    ? exercises.map((old) => (old.id === file.id ? file : old))
    : [...exercises, file];
}

/** For "Keep both": the new one becomes "airport-2", with a (2) after its title. */
export function withFreeId(file: LessonFile, taken: { has(id: string): boolean }): LessonFile {
  let number = 2;
  while (taken.has(`${file.id}-${number}`)) number++;
  return { ...file, id: `${file.id}-${number}`, title: `${file.title} (${number})` };
}

export function renameExercise(exercises: Exercises, id: string, title: string): LessonFile[] {
  return exercises.map((file) => (file.id === id ? { ...file, title } : file));
}

export function removeExercise(exercises: Exercises, id: string): LessonFile[] {
  return exercises.filter((file) => file.id !== id);
}

/** Undo after removeExercise. It never replaces an exercise that came after it. */
export function restoreExercise(exercises: Exercises, file: LessonFile, place: number): LessonFile[] {
  return exercises.some(({ id }) => id === file.id) ? [...exercises] : exercises.toSpliced(place, 0, file);
}

/** Saved data can be damaged or edited by hand. Only good exercises are kept. */
export function cleanExercises(raw: unknown): LessonFile[] {
  if (!Array.isArray(raw)) return [];
  return raw.reduce<LessonFile[]>((files, data) => {
    const check = checkLesson(data);
    return "file" in check ? restoreExercise(files, check.file, files.length) : files;
  }, []);
}

/** The text of an export file. The Import page can read it again. */
export function exerciseText(file: LessonFile): string {
  return `${JSON.stringify(file, null, 2)}\n`;
}

/** An id may have signs that are not possible in a file name. */
export function exerciseFileName({ id }: Pick<LessonFile, "id">): string {
  return `${id.replace(/[^\p{L}\p{N}._-]+/gu, "-")}.json`;
}
