import type { Metadata } from "next";
import { LessonPractice } from "@/components/practice/LessonPractice";
import { loadLessons } from "@/lib/load-lessons";
import { pageInfo } from "@/lib/modes";
import { LESSON_PAGES, type LessonPage } from "@/lib/types";

/** Learn and every mode of every lesson become static pages. Other addresses are "not found". */
export const dynamicParams = false;

export function generateStaticParams() {
  return loadLessons().flatMap((lesson) => LESSON_PAGES.map((mode) => ({ lesson: lesson.id, mode })));
}

type Params = { params: Promise<{ lesson: string; mode: LessonPage }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lesson, mode } = await params;
  const file = loadLessons().find(({ id }) => id === lesson);
  return { title: file && `${file.title}, ${pageInfo(file, mode).name}` };
}

export default async function PracticePage({ params }: Params) {
  const { lesson, mode } = await params;
  return <LessonPractice key={`${lesson}/${mode}`} lessonId={lesson} mode={mode} />;
}
