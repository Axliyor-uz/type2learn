/**
 * The link that an AI app gives to the learner: /import#exercise=k3vm-9fwd-27qh.
 * It has only a short code, because an AI makes mistakes when it copies a long one.
 */
import { exerciseText } from "./exercises";
import type { LessonFile } from "./lesson-file";

/** Without letters and numbers that look the same, for example l and 1. */
const SIGNS = "abcdefghjkmnpqrstuvwxyz23456789";
const CODE = new RegExp(`^[${SIGNS}]{4}(-[${SIGNS}]{4}){2}$`);
const START = "#exercise=";

/** Nobody can guess it, so only the person with the link sees the exercise. */
export function newCode(): string {
  const signs: string[] = [];
  while (signs.length < 12) {
    // Numbers from 248 on are left out. With them, some signs would come more often.
    const [number] = crypto.getRandomValues(new Uint8Array(1));
    if (number < 256 - (256 % SIGNS.length)) signs.push(SIGNS[number % SIGNS.length]);
  }
  return signs.join("").replace(/(.{4})(?=.)/g, "$1-");
}

export const isCode = (text: string) => CODE.test(text);

export const exerciseLink = (origin: string, code: string) => `${origin}/import${START}${code}`;

/** Gets the exercise of a link. undefined when the address has no code. */
export async function openExerciseLink(hash: string): Promise<{ text: string } | { problem: string } | undefined> {
  if (!hash.startsWith(START)) return undefined;
  const code = hash.slice(START.length);
  const old = { problem: "This link is too old, or a part of it is wrong. Ask your AI app for a new link." };
  if (!isCode(code)) return old;
  try {
    const answer = await fetch(`/api/exercise/${code}`, { cache: "no-store" });
    if (answer.status === 404) return old;
    if (!answer.ok) throw new Error(`Status ${answer.status}`);
    return { text: exerciseText((await answer.json()) as LessonFile) };
  } catch {
    return { problem: "The app could not get this exercise. Check your internet, then open the link again." };
  }
}
