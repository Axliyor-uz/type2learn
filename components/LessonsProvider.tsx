"use client";

import { createContext, useContext, useMemo } from "react";
import type { LessonFile } from "@/lib/lesson-file";
import { allLessons } from "@/lib/lessons";
import type { Lesson } from "@/lib/types";
import { useExercises } from "@/store/exercises";

const LessonsContext = createContext<readonly Lesson[]>([]);

/** Gives every page the lessons from /data/lessons and the learner's own exercises. */
export function LessonsProvider({ files, children }: { files: readonly LessonFile[]; children: React.ReactNode }) {
  const exercises = useExercises((state) => state.exercises);
  const lessons = useMemo(() => allLessons(files, exercises), [files, exercises]);
  return <LessonsContext value={lessons}>{children}</LessonsContext>;
}

export function useLessons(): readonly Lesson[] {
  return useContext(LessonsContext);
}
