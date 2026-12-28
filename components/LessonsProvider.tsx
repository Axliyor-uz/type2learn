"use client";

import { createContext, useContext, useMemo } from "react";
import type { LessonFile } from "@/lib/lesson-file";
import { allLessons } from "@/lib/lessons";
import type { Lesson } from "@/lib/types";
import { useExercises } from "@/store/exercises";
import { loadLessonFiles, useLessonFiles } from "@/store/lessons";
import { Button } from "./Button";
import { MessagePage } from "./MessagePage";

const LessonsContext = createContext<readonly Lesson[]>([]);
const NONE: readonly LessonFile[] = [];

/** Gives every page the lessons from /data/lessons and the learner's own exercises. */
export function LessonsProvider({ children }: { children: React.ReactNode }) {
  const files = useLessonFiles((state) => state.files) ?? NONE;
  const failed = useLessonFiles((state) => state.failed);
  const exercises = useExercises((state) => state.exercises);
  const lessons = useMemo(() => allLessons(files, exercises), [files, exercises]);
  // Without the lessons, every page would stay empty.
  if (failed) {
    return (
      <MessagePage title="The lessons did not load.">
        <Button kind="main" onClick={() => void loadLessonFiles()}>
          Try again
        </Button>
      </MessagePage>
    );
  }
  return <LessonsContext value={lessons}>{children}</LessonsContext>;
}

export function useLessons(): readonly Lesson[] {
  return useContext(LessonsContext);
}
