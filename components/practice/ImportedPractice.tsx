"use client";

import { useSearchParams } from "next/navigation";
import { MODES } from "@/lib/types";
import { LessonPractice } from "./LessonPractice";

/** Reads the exercise and the mode from the address. */
export function ImportedPractice() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const mode = MODES.find((name) => name === params.get("mode")) ?? "level-1";
  return <LessonPractice key={`${id}/${mode}`} lessonId={id} mode={mode} />;
}
