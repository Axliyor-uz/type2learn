import { create } from "zustand";
import type { LessonFile } from "@/lib/lesson-file";

interface LessonsState {
  /** The lessons from /data/lessons. null until they are here. */
  files: readonly LessonFile[] | null;
  /** The browser could not load them. */
  failed: boolean;
}

/** Only in memory. The browser gets the lessons one time for each visit, and not with every page. */
export const useLessonFiles = create<LessonsState>(() => ({ files: null, failed: false }));

let loading: Promise<void> | null = null;

export function loadLessonFiles(): Promise<void> {
  loading ??= load().finally(() => (loading = null));
  return loading;
}

async function load(): Promise<void> {
  if (useLessonFiles.getState().files) return;
  useLessonFiles.setState({ failed: false });
  try {
    // "no-cache" still uses the saved copy, but first it asks if there is a new one.
    const response = await fetch("/lessons.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`/lessons.json answered ${response.status}.`);
    useLessonFiles.setState({ files: await response.json() });
  } catch (error) {
    console.warn("The lessons did not load.", error);
    useLessonFiles.setState({ failed: true });
  }
}
