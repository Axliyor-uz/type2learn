/**
 * Saving to the learner's own Firebase project. The data is in Realtime Database,
 * under quillcrest/<user id>, in the same text as an exported progress file. The rules
 * in database.rules.json let every user read and write only their own place.
 */
import { STORAGE_PREFIX } from "./app";

export interface CloudConfig {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
}

/** null when one value is missing. Then the app works without the cloud. */
export function cloudConfig(values: Partial<CloudConfig>): CloudConfig | null {
  const { apiKey, authDomain, databaseURL, projectId } = values;
  return apiKey && authDomain && databaseURL && projectId ? { apiKey, authDomain, databaseURL, projectId } : null;
}

// Next.js puts these values into the browser code only when each name is written out in full.
export const CLOUD = cloudConfig({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
});

/** The learner's Google account. */
export interface Account {
  id: string;
  name: string;
  email: string;
  /** The address of the photo. */
  photo: string | null;
}

export interface CloudSave {
  /** The text of a progress file. */
  data: string;
  savedAt: number;
}

/** The address of one user's place, for the REST interface of Realtime Database. */
export function cloudAddress(databaseURL: string, userId: string, token: string): string {
  // The URL can have "?ns=…" already, as with the emulator.
  const url = new URL(databaseURL);
  // A place of its own, so a project that has other apps keeps their data.
  url.pathname = `/${STORAGE_PREFIX}/${encodeURIComponent(userId)}.json`;
  url.searchParams.set("auth", token);
  return url.href;
}

/** A problem with a message for the learner. */
export class CloudError extends Error {}

/** A save with many movies has a few megabytes, and that takes time on a slow connection. */
const WAIT_MS = 45_000;

async function ask(address: string, options: RequestInit, request: typeof fetch): Promise<unknown> {
  let answer: Response;
  let body: unknown;
  try {
    answer = await request(address, { ...options, cache: "no-store", signal: AbortSignal.timeout(WAIT_MS) });
    body = answer.ok ? await answer.json() : null;
  } catch {
    throw new CloudError("Firebase did not answer. Check your internet and the database address, then try again.");
  }
  if (answer.ok) return body;
  if (answer.status === 401 || answer.status === 403) {
    throw new CloudError("Firebase did not allow it. Check the rules of your database. The README shows them.");
  }
  if (answer.status === 404) {
    throw new CloudError("There is no database at this address. Check NEXT_PUBLIC_FIREBASE_DATABASE_URL.");
  }
  throw new CloudError(`Firebase answered with error ${answer.status}. Try again later.`);
}

/** null when nothing was saved yet. */
export async function readCloud(address: string, request: typeof fetch = fetch): Promise<CloudSave | null> {
  const body = await ask(address, {}, request);
  if (typeof body !== "object" || body === null) return null;
  const { data, savedAt } = body as Partial<CloudSave>;
  return typeof data === "string" && typeof savedAt === "number" ? { data, savedAt } : null;
}

/** Replaces what was there. */
export async function writeCloud(address: string, save: CloudSave, request: typeof fetch = fetch): Promise<void> {
  await ask(address, { method: "PUT", body: JSON.stringify(save) }, request);
}

/** Which save this browser wrote or loaded last. */
export interface CloudMark {
  userId: string;
  savedAt: number;
}

export const CLOUD_MARK_KEY = `${STORAGE_PREFIX}:cloud`;

/**
 * True when the save in the cloud may have work that this browser does not have,
 * so replacing it needs a yes.
 */
export function isFromElsewhere(save: CloudSave | null, mark: CloudMark | null, userId: string): boolean {
  return save !== null && !(mark?.userId === userId && mark.savedAt === save.savedAt);
}

export function readMark(): CloudMark | null {
  try {
    const mark = JSON.parse(localStorage.getItem(CLOUD_MARK_KEY) ?? "null") as CloudMark | null;
    return mark && typeof mark.userId === "string" && typeof mark.savedAt === "number" ? mark : null;
  } catch {
    return null;
  }
}

/** Without a mark, the next save asks first. So a failure here loses nothing. */
export function writeMark(mark: CloudMark | null): void {
  try {
    if (mark) localStorage.setItem(CLOUD_MARK_KEY, JSON.stringify(mark));
    else localStorage.removeItem(CLOUD_MARK_KEY);
  } catch {
    // The browser blocks storage.
  }
}

/** What to say when signing in fails. null when the learner closed the window. */
export function signInProblem(error: unknown): string | null {
  const code = (error as { code?: unknown } | null)?.code;
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return null;
    case "auth/popup-blocked":
      return "The browser blocked the sign-in window. Allow pop-ups for this page, then try again.";
    case "auth/unauthorized-domain":
      return "Firebase does not know this address. In Authentication, add it to the authorized domains.";
    case "auth/operation-not-allowed":
    case "auth/configuration-not-found":
      return "Google sign-in is off. Turn it on in Authentication, in your Firebase project.";
    case "auth/network-request-failed":
      return "Firebase did not answer. Check your internet, then try again.";
    default:
      return `Signing in did not work${typeof code === "string" ? ` (${code})` : ""}.`;
  }
}
