import type { Metadata } from "next";
import { LessonPractice } from "@/components/practice/LessonPractice";
import { loadLessons } from "@/lib/load-lessons";
import { MODE_INFO } from "@/lib/modes";
import { MODES, type Mode } from "@/lib/types";

/** Every lesson and mode becomes a static page. Other addresses are "not found". */
export const dynamicParams = false;

export function generateStaticParams() {
  return loadLessons().flatMap((lesson) => MODES.map((mode) => ({ lesson: lesson.id, mode })));
}

type Params = { params: Promise<{ lesson: string; mode: Mode }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lesson, mode } = await params;
  const title = loadLessons().find((file) => file.id === lesson)?.title;
  return { title: `${title}, ${MODE_INFO[mode].name}` };
}

export default async function PracticePage({ params }: Params) {
  const { lesson, mode } = await params;
  return <LessonPractice key={`${lesson}/${mode}`} lessonId={lesson} mode={mode} />;
}
