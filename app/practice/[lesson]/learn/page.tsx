import type { Metadata } from "next";
import { LearnPage } from "@/components/learn/LearnPage";
import { loadLessons } from "@/lib/load-lessons";

/** Learn is not a mode, so it has its own page. Other addresses are "not found". */
export const dynamicParams = false;

export function generateStaticParams() {
  return loadLessons().map(({ id }) => ({ lesson: id }));
}

type Params = { params: Promise<{ lesson: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lesson } = await params;
  return { title: `${loadLessons().find(({ id }) => id === lesson)?.title}, Learn` };
}

export default async function LessonLearnPage({ params }: Params) {
  const { lesson } = await params;
  return <LearnPage key={lesson} lessonId={lesson} />;
}
