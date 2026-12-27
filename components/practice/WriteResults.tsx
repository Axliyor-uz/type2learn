"use client";

import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { Highlighted } from "@/components/Highlighted";
import { FEATHERS, Hoopoe } from "@/components/Hoopoe";
import { ThumbBar } from "@/components/ThumbBar";
import { useKeys } from "@/hooks/useKeys";
import type { Lesson } from "@/lib/types";
import { markExpression } from "@/lib/writing";
import { useProgress } from "@/store/progress";

export function WriteResults({
  lesson,
  count,
  next,
}: {
  lesson: Lesson;
  /** Sentences in this round. */
  count: number;
  next: { href: string; label: string };
}) {
  const router = useRouter();
  const writings = useProgress((progress) => progress.writings);
  const newest = writings.filter((entry) => entry.lessonId === lesson.id).slice(-count);
  useKeys({ Enter: () => router.push(next.href) }, 500);

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl animate-open flex-col justify-center px-5 py-12 phone:min-h-[calc(100dvh-env(safe-area-inset-top))] phone:justify-start phone:pb-0 phone:pt-6 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6 phone:flex-nowrap phone:items-center phone:gap-4">
        <div className="min-w-0">
          <p className="break-words text-paper-soft">{lesson.title}, Write</p>
          <h1 className="mt-1 text-4xl font-semibold tracking-tight phone:text-balance phone:text-3xl">
            {count === 1 ? "Your sentence is saved" : "Your sentences are saved"}
          </h1>
        </div>
        <Hoopoe crest={1} ink={FEATHERS} className="h-32 w-auto phone:h-20 phone:shrink-0" />
      </div>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {newest.map((entry) => (
          <li key={entry.id} className="py-4 font-lesson text-2xl leading-snug">
            <Highlighted pieces={markExpression(entry.sentence, { ...entry, exact: lesson.topic === "grammar" })} />
          </li>
        ))}
      </ul>
      <div className="mt-10 flex flex-wrap gap-3 phone:mb-4">
        <ButtonLink href={next.href} kind="main" shortcut="Enter" className="phone:hidden">
          {next.label}
        </ButtonLink>
        <ButtonLink href="/writing">My writing</ButtonLink>
        <ButtonLink href="/lessons">All lessons</ButtonLink>
      </div>
      <ThumbBar>
        <ButtonLink href={next.href} kind="main" size="lg" className="text-lg">
          {next.label}
        </ButtonLink>
      </ThumbBar>
    </main>
  );
}
