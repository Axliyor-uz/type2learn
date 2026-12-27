"use client";

import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ButtonLink } from "@/components/Button";
import { useLessons } from "@/components/LessonsProvider";
import { ThumbBar } from "@/components/ThumbBar";
import { WeekCrest } from "@/components/WeekCrest";
import { useKeys } from "@/hooks/useKeys";
import { useToday } from "@/hooks/useToday";
import { streak } from "@/lib/day";
import { plural, whenDue, wholeMinutes } from "@/lib/format";
import { practiceHref } from "@/lib/lessons";
import { pageInfo } from "@/lib/modes";
import { knownCards, stepsById, suggestNext, type Suggestion } from "@/lib/progress";
import { dueCards, upcoming } from "@/lib/review";
import type { DayKey } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";

export function HomeView() {
  const ready = useSavedDataReady();
  const today = useToday();
  if (!ready) return <div aria-busy className="min-h-[36rem]" />;
  return <Home today={today} />;
}

function introOf({ reason, done, lesson }: Suggestion, isNew: boolean): string {
  switch (reason) {
    case "continue":
      return `Your last lesson. ${done} of ${lesson.steps.length} done`;
    case "next-mode":
      return "Your last lesson. The next mode is ready";
    case "next-lesson":
      return "Your next lesson";
    case "all-done":
      return "You finished every lesson. Practise again";
    case "start":
      return isNew ? "Your first lesson" : "Your last lesson";
  }
}

function Home({ today }: { today: DayKey }) {
  const router = useRouter();
  const lessons = useLessons();
  const progress = useProgress();
  const steps = useMemo(() => stepsById(lessons), [lessons]);

  const next = suggestNext(progress, lessons);
  const { lesson, page, done, reason } = next;
  const href = practiceHref(lesson, page);
  const { name, about } = pageInfo(lesson, page);
  const goOn = `${page === "learn" ? "Start with" : reason === "continue" ? "Continue" : "Open"} ${name}`;

  const practised = new Set(Object.keys(progress.activity));
  const daysInRow = streak(practised, today);
  const activity = progress.activity[today] ?? { ms: 0, items: 0 };
  const minutes = wholeMinutes(activity.ms);

  const cards = knownCards(progress, steps);
  const due = dueCards(cards, today).length;
  const soon = upcoming(cards, today)[0];

  useKeys({
    Enter: () => router.push(href),
    r: due > 0 ? () => router.push("/practice/review") : undefined,
  });

  return (
    <div className="animate-open">
      <div className="grid items-center gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
        <section>
          <p className="text-paper-soft">{introOf(next, practised.size === 0)}</p>
          <h1 className="mt-2 text-balance break-words text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            {lesson.title}
          </h1>
          <p className="mt-5 max-w-[46ch] text-pretty text-lg text-paper-soft">
            <b className="font-semibold text-paper">{name}.</b> {about}
          </p>
          {reason === "continue" && (
            <div aria-hidden className="mt-6 max-w-md">
              <ProgressBar label="Done" isLabelHidden value={done} max={lesson.steps.length} />
            </div>
          )}
          <div className="mt-8 phone:hidden">
            <ButtonLink href={href} kind="main" size="lg" shortcut="Enter" className="text-lg">
              {goOn}
            </ButtonLink>
          </div>
        </section>

        <section aria-label="Your streak" className="mx-auto w-full max-w-[21rem] text-center">
          <WeekCrest practised={practised} today={today} className="w-full pt-3" />
          <p className="mt-5 text-3xl font-semibold tracking-tight">
            {daysInRow > 0 ? `${plural(daysInRow, "day")} in a row` : "No streak yet"}
          </p>
          <p className="mt-1 text-sm text-paper-soft">
            {practised.has(today)
              ? "Today’s feather has its ink."
              : daysInRow > 0
                ? "Practise today to keep your streak."
                : "A day of practice puts ink on one feather."}
          </p>
        </section>
      </div>

      <div className="mt-14 grid border-t border-line sm:grid-cols-2">
        <section className="py-6 sm:pr-8">
          <h2 className="text-sm text-paper-soft">Today</h2>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{plural(minutes, "minute")}</p>
          <p className="mt-1 text-sm text-paper-soft">
            {activity.items > 0 ? plural(activity.items, "answer") : "No practice yet"}
          </p>
        </section>
        <section className="border-t border-line py-6 sm:border-l sm:border-t-0 sm:pl-8">
          <h2 className="text-sm text-paper-soft">Review</h2>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mt-1 text-3xl font-semibold tracking-tight">{due} due</p>
              <p className="mt-1 text-sm text-paper-soft">
                {soon
                  ? `${due > 0 ? "Then" : "Next:"} ${soon.count} ${whenDue(soon.day, today)}`
                  : due > 0
                    ? "Mistakes and saved words"
                    : "Mistakes and saved words come here"}
              </p>
            </div>
            {due > 0 && (
              <ButtonLink href="/practice/review" shortcut="R">
                Review now
              </ButtonLink>
            )}
          </div>
        </section>
      </div>
      <ThumbBar>
        <ButtonLink href={href} kind="main" size="lg" className="text-lg">
          {goOn}
        </ButtonLink>
      </ThumbBar>
    </div>
  );
}
