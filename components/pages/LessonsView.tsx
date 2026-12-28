"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Icon } from "@astryxdesign/core/Icon";
import { useState } from "react";
import { create } from "zustand";
import { ButtonLink } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { useLessons } from "@/components/LessonsProvider";
import { ModeLink } from "@/components/ModeLink";
import { usePhone } from "@/hooks/useTouch";
import { cx } from "@/lib/cx";
import { firstWords, practiceHref } from "@/lib/lessons";
import { MODE_INFO, pageInfo } from "@/lib/modes";
import { finishedModes, isLearned, openRound, suggestNext, type Progress } from "@/lib/progress";
import { LEVELS, MODES, type Lesson, type Mode, type Topic } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";

const TOPIC_CHOICES: { value: Topic | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "words", label: "Words" },
  { value: "grammar", label: "Grammar" },
];
/** Only in memory: after a lesson, Back shows the same list again. */
const useChosen = create<{ topic: Topic | "all" }>(() => ({ topic: "all" }));

export function LessonsView() {
  const ready = useSavedDataReady();
  const lessons = useLessons();
  const progress = useProgress();
  const phone = usePhone();
  const { topic } = useChosen();
  if (!ready) return <div aria-busy className="min-h-96" />;

  const next = suggestNext(progress, lessons).lesson;
  const chosen = lessons.filter((lesson) => topic === "all" || (lesson.topic ?? "words") === topic);
  const groups = [
    { title: "Your exercises", lessons: chosen.filter((lesson) => lesson.imported) },
    // The course gets harder, so every level is one part of it.
    ...LEVELS.map((level) => ({
      title: level,
      lessons: chosen.filter((lesson) => !lesson.imported && lesson.level === level),
    })),
  ].filter((group) => group.lessons.length > 0);
  return (
    <div className="mt-8 animate-open space-y-12 phone:space-y-8">
      <Choice label="Lessons about" hideLabel value={topic} options={TOPIC_CHOICES} onChange={(value) => useChosen.setState({ topic: value })} />
      {groups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-4 text-xl font-semibold">
            {group.title} {topic === "all" && <Units lessons={group.lessons} />}
          </h2>
          <ul className={phone ? "grid items-start gap-3 sm:grid-cols-2" : "grid gap-5 md:grid-cols-2 xl:grid-cols-3"}>
            {group.lessons.map((lesson) => (
              <li key={lesson.id}>
                {phone ? (
                  <ShortLessonCard lesson={lesson} progress={progress} isNext={lesson === next} />
                ) : (
                  <LessonCard lesson={lesson} progress={progress} isNext={lesson === next} />
                )}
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

/** "Units 1 to 12". */
function Units({ lessons }: { lessons: readonly Lesson[] }) {
  const [first, last] = [lessons[0].unit, lessons.at(-1)!.unit];
  if (!first) return null;
  return <span className="ml-1 text-base font-normal text-paper-soft">{first === last ? `Unit ${first}` : `Units ${first} to ${last}`}</span>;
}

/** The number in the course. An exercise from the learner has none, so it shows its level. */
function UnitBadge({ lesson: { unit, level } }: { lesson: Lesson }) {
  return <Badge label={unit ? `Unit ${unit}` : level} variant="orange" className="shrink-0" />;
}

/** A lesson on a phone: where it is, and the way to go on. A tap on the card opens every mode. */
function ShortLessonCard({ lesson, progress, isNext }: { lesson: Lesson; progress: Progress; isNext: boolean }) {
  const [open, setOpen] = useState(false);
  const finished = finishedModes(progress, lesson.id);
  const { page, done, reason } = suggestNext(progress, [lesson]);
  const { name } = pageInfo(lesson, page);
  const goOn = reason === "all-done" ? "Again" : finished.length > 0 || done > 0 ? "Go on" : "Start";
  return (
    <ClickableCard label={`${lesson.title}, every mode`} aria-expanded={open} onClick={() => setOpen(!open)} padding={4}>
      <div className="flex items-center gap-3">
        <h3 className="min-w-0 flex-1 text-balance break-words text-lg font-semibold leading-snug">{lesson.title}</h3>
        <UnitBadge lesson={lesson} />
        <Icon icon="chevronDown" size="sm" className={cx("text-paper-soft transition-transform", open && "rotate-180")} />
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-4">
        <div className="min-w-0 max-w-32 flex-1">
          <div aria-hidden className="flex gap-1">
            {MODES.map((each) => (
              <span
                key={each}
                className={cx(
                  "h-[3px] flex-1 rounded-full",
                  finished.includes(each) ? "bg-crest" : openRound(progress, lesson, each) ? "bg-paper-soft" : "bg-ink-high",
                )}
              />
            ))}
          </div>
          <p className="mt-2 text-sm text-paper-soft">
            {finished.length} of {MODES.length} modes
          </p>
        </div>
        <ButtonLink href={practiceHref(lesson, page)} kind={isNext ? "main" : "normal"} label={`${goOn}: ${name}, ${lesson.title}`}>
          {`${goOn}: ${name}`}
        </ButtonLink>
      </div>
      {open && (
        <div className="mt-4 animate-open border-t border-line pt-3">
          <p className="text-pretty break-words font-lesson leading-snug text-paper-soft">{firstWords(lesson.items)}</p>
          <Pages lesson={lesson} progress={progress} />
        </div>
      )}
    </ClickableCard>
  );
}

function LessonCard({ lesson, progress, isNext }: { lesson: Lesson; progress: Progress; isNext: boolean }) {
  const finished = finishedModes(progress, lesson.id).length;
  return (
    <Card role="article" height="100%" padding={0} className={cx("flex flex-col px-5 pb-4 pt-5", isNext && "border-crest")}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="min-w-0 text-balance break-words text-xl font-semibold leading-snug">{lesson.title}</h3>
        <UnitBadge lesson={lesson} />
      </div>
      <p className="mb-5 mt-1 flex items-baseline justify-between gap-4 text-paper-soft">
        <span className="min-w-0 text-pretty break-words font-lesson text-lg leading-snug">{firstWords(lesson.items)}</span>
        {finished > 0 && (
          <span className="shrink-0 text-sm">
            {finished} of {MODES.length} modes
          </span>
        )}
      </p>
      <Pages lesson={lesson} progress={progress} />
    </Card>
  );
}

/** Learn, and then every mode. */
function Pages({ lesson, progress }: { lesson: Lesson; progress: Progress }) {
  const learned = isLearned(progress, lesson.id);
  return (
    <ul className="-mx-2 mt-auto pointer-coarse:space-y-2">
      <li>
        <ModeLink {...pageInfo(lesson, "learn")} href={practiceHref(lesson, "learn")} status={learned ? "Done" : ""} share={learned ? 1 : 0} />
      </li>
      {MODES.map((mode) => (
        <li key={mode}>
          <LessonModeLink lesson={lesson} mode={mode} progress={progress} />
        </li>
      ))}
    </ul>
  );
}

/** One mode of a lesson. The line under it shows the best score, or how far it is. */
function LessonModeLink({ lesson, mode, progress }: { lesson: Lesson; mode: Mode; progress: Progress }) {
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

  return <ModeLink {...MODE_INFO[mode]} href={practiceHref(lesson, mode)} status={status} share={share} open={open > 0} />;
}
