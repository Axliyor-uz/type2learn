"use client";

import { useSearchParams } from "next/navigation";
import { LESSON_PAGES } from "@/lib/types";
import { LessonPractice } from "./LessonPractice";

/** Reads the exercise and its page from the address: Learn or a mode. */
export function ImportedPractice() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const mode = LESSON_PAGES.find((name) => name === params.get("mode")) ?? "level-1";
  return <LessonPractice key={`${id}/${mode}`} lessonId={id} mode={mode} />;
}
