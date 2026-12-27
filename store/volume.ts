import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_PREFIX } from "@/lib/app";
import { cleanVolume, type Volume } from "@/lib/volume";
import { browserStorage } from "./storage";

/**
 * How loud the movies are. It belongs to this computer and its speakers, so it is not in the
 * export and not in the online save.
 */
export const useVolume = create<Volume>()(
  persist(() => cleanVolume(null), {
    name: `${STORAGE_PREFIX}:volume`,
    version: 1,
    storage: browserStorage<Volume>(),
    skipHydration: true,
    merge: (saved) => cleanVolume(saved),
  }),
);
