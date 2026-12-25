import type { PracticeMode } from "./types";

export const REPEATS = [1, 2, 3, 4, 5] as const;
export const RATE = { min: 0.6, max: 1.2, step: 0.05 };
export const MOTION = ["system", "reduce", "full"] as const;

export interface Settings {
  /** The voiceURI of the chosen voice, or null for the best one. */
  voice: string | null;
  /** Speaking speed: 1 is normal. */
  rate: number;
  /** How many times every step is read. */
  repeats: (typeof REPEATS)[number];
  sounds: boolean;
  motion: (typeof MOTION)[number];
  reviewMode: PracticeMode;
}

export const DEFAULT_SETTINGS: Settings = {
  voice: null,
  rate: 0.9,
  repeats: 3,
  sounds: true,
  motion: "system",
  reviewMode: "level-2",
};
