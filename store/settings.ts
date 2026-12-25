import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_PREFIX } from "@/lib/app";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { cleanSettings, upgradeSettings } from "@/lib/transfer";
import { browserStorage } from "./storage";

export const useSettings = create<Settings>()(
  persist(() => DEFAULT_SETTINGS, {
    name: `${STORAGE_PREFIX}:settings`,
    version: 2,
    migrate: (saved, version) => (version < 2 ? upgradeSettings(saved) : saved) as Settings,
    storage: browserStorage<Settings>(),
    skipHydration: true,
    merge: (saved) => cleanSettings(saved),
  }),
);
