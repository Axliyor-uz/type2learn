/**
 * Keeps an exercise from an AI app for one day, until the learner opens its link.
 * On Vercel it is in the Runtime Cache, which needs no setup. On your own computer
 * it is in the memory of the running app. Server side only.
 */
import { getCache, type RuntimeCache } from "@vercel/functions";
import { STORAGE_PREFIX } from "./app";
import { isCode, newCode } from "./exercise-link";
import type { LessonFile } from "./lesson-file";

const ONE_DAY = 24 * 60 * 60;

/** Next.js loads this file again for each route, but all of them need the same memory. */
const shared = globalThis as typeof globalThis & { exerciseStore?: RuntimeCache };
const store = (shared.exerciseStore ??= getCache({ namespace: `${STORAGE_PREFIX}-exercise` }));

/** The code for the link, or null when it could not be kept. */
export async function keepExercise(file: LessonFile): Promise<string | null> {
  const code = newCode();
  await store.set(code, file, { ttl: ONE_DAY });
  // The cache does not say when it did not work.
  return (await findExercise(code)) ? code : null;
}

export async function findExercise(code: string): Promise<LessonFile | null> {
  return isCode(code) ? (((await store.get(code)) as LessonFile | null | undefined) ?? null) : null;
}
