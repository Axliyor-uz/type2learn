"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/Button";
import { LearnPage } from "@/components/learn/LearnPage";
import { useLessons } from "@/components/LessonsProvider";
import { MessagePage } from "@/components/MessagePage";
import { dayKey } from "@/lib/day";
import { practiceHref } from "@/lib/lessons";
import { MODE_INFO } from "@/lib/modes";
import {
  clearUnfinished,
  firstPage,
  openRound,
  recordAnswer,
  recordSession,
  recordUnfinished,
  type RoundKind,
} from "@/lib/progress";
import { isMistake, type ItemResult } from "@/lib/scoring";
import { MODES, type Lesson, type LessonPage, type PracticeMode, type Step } from "@/lib/types";
import { chooseWords } from "@/lib/writing";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";
import { PracticeRunner } from "./PracticeRunner";
import { Results } from "./Results";
import { WriteResults } from "./WriteResults";
import { WriteRunner } from "./WriteRunner";

const BACK = { href: "/lessons", label: "Lessons" };

export function LessonPractice({ lessonId, mode }: { lessonId: string; mode: LessonPage }) {
  const lessons = useLessons();
  const ready = useSavedDataReady();
  if (!ready) return <div aria-busy className="min-h-dvh" />;
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index === -1) {
    return (
      <MessagePage title="This exercise is not here" text="It was deleted, or you imported it in another browser.">
        <ButtonLink href="/import" kind="main">
          Import exercise
        </ButtonLink>
        <ButtonLink href="/lessons">All lessons</ButtonLink>
      </MessagePage>
    );
  }
  const lesson = lessons[index];
  if (mode === "learn") return <LearnPage lesson={lesson} />;
  return mode === "write" ? (
    <WriteRound lesson={lesson} nextLesson={lessons[index + 1]} />
  ) : (
    <LessonRound lesson={lesson} mode={mode} />
  );
}

function useRememberLesson(lesson: Lesson) {
  useEffect(() => {
    useProgress.setState({ lastLesson: lesson.id });
  }, [lesson.id]);
}

function WriteRound({ lesson, nextLesson }: { lesson: Lesson; nextLesson: Lesson | undefined }) {
  const [words] = useState(() => chooseWords(lesson, useProgress.getState().writings));
  const [finished, setFinished] = useState(false);
  useRememberLesson(lesson);
  if (finished) {
    return (
      <WriteResults
        lesson={lesson}
        count={words.length}
        next={
          nextLesson
            ? { href: practiceHref(nextLesson, firstPage(useProgress.getState(), nextLesson)), label: `Next lesson: ${nextLesson.title}` }
            : { href: "/", label: "Home" }
        }
      />
    );
  }
  return <WriteRunner lesson={lesson} words={words} back={BACK} onFinish={() => setFinished(true)} />;
}

interface Round {
  number: number;
  kind: Extract<RoundKind, "lesson" | "mistakes">;
  steps: readonly Step[];
  startResults: readonly ItemResult[];
  startMs: number;
}

/** Continues the round that was left in the middle, or starts a new one. */
function firstRound(lesson: Lesson, mode: PracticeMode): Round {
  const open = openRound(useProgress.getState(), lesson, mode);
  return {
    number: 1,
    kind: "lesson",
    steps: lesson.steps,
    startResults: open?.results ?? [],
    startMs: open?.ms ?? 0,
  };
}

function LessonRound({ lesson, mode }: { lesson: Lesson; mode: PracticeMode }) {
  const [round, setRound] = useState(() => firstRound(lesson, mode));
  const [finished, setFinished] = useState<{ results: ItemResult[]; totalMs: number } | null>(null);

  useRememberLesson(lesson);

  function start(kind: Round["kind"], steps: readonly Step[]) {
    if (kind === "lesson") useProgress.setState((p) => clearUnfinished(p, lesson.id, mode));
    setRound({ number: round.number + 1, kind, steps, startResults: [], startMs: 0 });
    setFinished(null);
  }

  if (finished) {
    const next = MODES[MODES.indexOf(mode) + 1];
    const mistakes = round.steps.filter((_, i) => isMistake(finished.results[i]));
    return (
      <Results
        title={lesson.title}
        mode={mode}
        kind={round.kind}
        steps={round.steps}
        results={finished.results}
        ms={finished.totalMs}
        actions={[
          ...(mistakes.length > 0
            ? [{ label: "Practise mistakes", to: () => start("mistakes", mistakes) }]
            : []),
          { label: `Next: ${MODE_INFO[next].name}`, shortcut: "N", to: practiceHref(lesson, next) },
          ...(next === "write"
            ? []
            : [{ label: "Write your own sentences", shortcut: "W", to: practiceHref(lesson, "write") }]),
          { label: "Do it again", shortcut: "R", to: () => start("lesson", lesson.steps) },
          { label: "All lessons", to: "/lessons" },
        ]}
      />
    );
  }

  return (
    <PracticeRunner
      key={round.number}
      title={lesson.title}
      mode={mode}
      steps={round.steps}
      startResults={round.startResults}
      startMs={round.startMs}
      autoStart={round.number > 1}
      onRestart={() => start("lesson", lesson.steps)}
      back={BACK}
      onAnswer={({ result, ms, results, totalMs }) =>
        useProgress.setState((progress) => {
          const today = dayKey();
          const at = Date.now();
          const next = recordAnswer(progress, { result, kind: round.kind, today, ms });
          if (round.kind === "mistakes") return next;
          // Saved with the last answer, so the tab can be closed on the last card.
          return results.length < round.steps.length
            ? recordUnfinished(next, { lessonId: lesson.id, mode, results, ms: totalMs, at })
            : recordSession(next, { kind: "lesson", lessonId: lesson.id, mode, results, at, today });
        })
      }
      onFinish={setFinished}
    />
  );
}
