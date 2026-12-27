"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useExercises } from "./exercises";
import { useMovieProgress, useMovies } from "./movies";
import { useProgress } from "./progress";
import { useSettings } from "./settings";
import { useVolume } from "./volume";

/** The movies come before their progress, because old progress can only be read with them. */
const stores = [useProgress, useSettings, useExercises, useMovies, useMovieProgress, useVolume];

function loadAll() {
  for (const store of stores) void store.persist.rehydrate();
}

/** Loads saved data once, and again when another tab changes it. */
export function useLoadSavedData() {
  useEffect(() => {
    loadAll();
    const onStorage = (event: StorageEvent) => {
      const store = stores.find((s) => s.persist.getOptions().name === event.key);
      if (store) void store.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
}

const subscribe = (listener: () => void) => {
  const stops = stores.map((store) => store.persist.onFinishHydration(listener));
  return () => stops.forEach((stop) => stop());
};
const isLoaded = () => stores.every((store) => store.persist.hasHydrated());

/** False on the server and until saved data is there. */
export function useSavedDataReady(): boolean {
  return useSyncExternalStore(subscribe, isLoaded, () => false);
}
