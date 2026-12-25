import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_PREFIX } from "@/lib/app";
import { EMPTY_PROGRESS, type Progress } from "@/lib/progress";
import { cleanProgress } from "@/lib/transfer";
import { browserStorage } from "./storage";

/**
 * All saved progress. Change it with the functions in lib/progress.ts:
 * useProgress.setState((progress) => recordAnswer(progress, …))
 */
export const useProgress = create<Progress>()(
  persist(() => EMPTY_PROGRESS, {
    name: `${STORAGE_PREFIX}:progress`,
    version: 1,
    storage: browserStorage<Progress>(),
    // The server cannot read localStorage, so loading waits for the browser.
    skipHydration: true,
    merge: (saved) => cleanProgress(saved),
  }),
);
