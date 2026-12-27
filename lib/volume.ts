/** How loud the movies are. Pure functions. */
export interface Volume {
  /** From 0 to 100. */
  volume: number;
  muted: boolean;
}

/** Reads what the browser saved, or gives the full volume. */
export function cleanVolume(raw: unknown): Volume {
  const { volume, muted } = (typeof raw === "object" && raw !== null ? raw : {}) as Partial<Record<keyof Volume, unknown>>;
  const good = typeof volume === "number" && volume >= 0 && volume <= 100;
  return { volume: good ? Math.round(volume) : 100, muted: muted === true };
}

/** One step louder or quieter. Louder also turns the sound on again. */
export function changeVolume({ volume, muted }: Volume, step: number): Volume {
  const next = Math.min(100, Math.max(0, volume + step));
  return { volume: next, muted: muted && step < 0 };
}
