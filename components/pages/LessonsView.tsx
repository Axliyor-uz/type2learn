"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { useLessons } from "@/components/LessonsProvider";
import { APP_NAME } from "@/lib/app";
import { cx } from "@/lib/cx";
import { firstWords, practiceHref } from "@/lib/lessons";
import { MODE_INFO } from "@/lib/modes";
import { finishedModes, openRound, type Progress } from "@/lib/progress";
import { MODES, type Lesson, type Mode } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";

export function LessonsView() {
  const ready = useSavedDataReady();
  const lessons = useLessons();
  const progress = useProgress();
  if (!ready) return <div aria-busy className="min-h-96" />;

  const own = lessons.filter((lesson) => lesson.imported);
  const groups = [
    { title: "Your exercises", lessons: own },
    { title: `Lessons from ${APP_NAME}`, lessons: lessons.filter((lesson) => !lesson.imported) },
  ].filter((group) => group.lessons.length > 0);
  return (
    <div className="mt-8 animate-open space-y-12">
      {groups.map((group) => (
        <section key={group.title}>
          {/* One group needs no title on the screen. */}
          <h2 className={own.length > 0 ? "mb-4 text-xl font-semibold" : "sr-only"}>{group.title}</h2>
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {group.lessons.map((lesson) => (
              <li key={lesson.id}>
                <LessonCard lesson={lesson} progress={progress} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-line pt-8">
        <div>
          <h2 className="text-xl font-semibold">Do you have your own words?</h2>
          <p className="mt-1 text-paper-soft">Import an exercise, and practise it here in every level and mode.</p>
        </div>
        <ButtonLink href="/import">Import exercise</ButtonLink>
      </section>
    </div>
  );
}

function LessonCard({ lesson, progress }: { lesson: Lesson; progress: Progress }) {
  const finished = finishedModes(progress, lesson.id).length;
  return (
    <Card role="article" height="100%" padding={0} className="flex flex-col px-5 pb-4 pt-5">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="min-w-0 text-balance break-words text-xl font-semibold leading-snug">{lesson.title}</h3>
        <Badge label={lesson.level} variant="orange" />
      </div>
      <p className="mb-5 mt-1 flex items-baseline justify-between gap-4 text-paper-soft">
        <span className="min-w-0 text-pretty break-words font-lesson text-lg leading-snug">{firstWords(lesson.items)}</span>
        {finished > 0 && (
          <span className="shrink-0 text-sm">
            {finished} of {MODES.length} modes
          </span>
        )}
      </p>
      <ul className="-mx-2 mt-auto">
        {MODES.map((mode) => (
          <li key={mode}>
            <ModeLink lesson={lesson} mode={mode} progress={progress} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** One mode of a lesson. The line under it shows the best score, or how far it is. */
function ModeLink({ lesson, mode, progress }: { lesson: Lesson; mode: Mode; progress: Progress }) {
  const best = progress.modes[lesson.id]?.[mode];
  const open = openRound(progress, lesson, mode)?.results.length ?? 0;
  const count = lesson.steps.length;

  let status = "";
  let share = 0;
  if (open > 0) {
    status = `${open} of ${count}`;
    share = open / count;
  } else if (best) {
    status = mode === "write" ? "Done" : `${best.best} points`;
    share = mode === "write" ? 1 : best.best / Math.max(1, best.most);
  }

  return (
    <Link
      href={practiceHref(lesson, mode)}
      className="block rounded-lg px-2 pb-2 pt-1.5 transition-colors hover:bg-ink-high"
    >
      <span className="flex items-baseline gap-2">
        <span className="font-medium">{MODE_INFO[mode].name}</span>
        <span className="text-sm text-paper-faint">{MODE_INFO[mode].short}</span>
        <span className="ml-auto text-sm tabular-nums text-paper-soft">
          {status || <span className="sr-only">Not started</span>}
        </span>
      </span>
      <span aria-hidden className="mt-1.5 block h-[3px] rounded-full bg-ink-high">
        <span
          className={cx("block h-full rounded-full transition-[width] duration-500", open > 0 ? "bg-paper-soft" : "bg-crest")}
          style={{ width: `${share * 100}%` }}
        />
      </span>
    </Link>
  );
}
