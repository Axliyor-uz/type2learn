import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_PREFIX } from "@/lib/app";
import { cleanExercises, type Exercises } from "@/lib/exercises";
import { browserStorage } from "./storage";

interface ExerciseState {
  exercises: Exercises;
}

/** The learner's own exercises. Change them with saveExercises(). */
export const useExercises = create<ExerciseState>()(
  persist((): ExerciseState => ({ exercises: [] }), {
    name: `${STORAGE_PREFIX}:exercises`,
    version: 1,
    storage: browserStorage<ExerciseState>(),
    skipHydration: true,
    merge: (saved) => ({ exercises: cleanExercises((saved as ExerciseState | undefined)?.exercises) }),
  }),
);

/**
 * Changes the exercises with a function from lib/exercises.ts. When the browser
 * cannot save them, nothing changes and the answer is false.
 */
export function saveExercises(change: (exercises: Exercises) => Exercises): boolean {
  const before = useExercises.getState();
  if (useExercises.setState({ exercises: change(before.exercises) }) === true) return true;
  useExercises.setState(before);
  return false;
}
