"use client";

import { useSearchParams } from "next/navigation";
import { LearnPage } from "@/components/learn/LearnPage";
import { MODES } from "@/lib/types";
import { LessonPractice } from "./LessonPractice";

/** Reads the exercise and its page from the address: Learn or a mode. */
export function ImportedPractice() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  if (params.get("mode") === "learn") return <LearnPage key={id} lessonId={id} />;
  const mode = MODES.find((name) => name === params.get("mode")) ?? "level-1";
  return <LessonPractice key={`${id}/${mode}`} lessonId={id} mode={mode} />;
}
