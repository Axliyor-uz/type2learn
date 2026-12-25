"use client";

import { useMemo, useState } from "react";
import { ButtonLink } from "@/components/Button";
import { useLessons } from "@/components/LessonsProvider";
import { MessagePage } from "@/components/MessagePage";
import { dayKey } from "@/lib/day";
import { plural } from "@/lib/format";
import { knownCards, recordAnswer, recordSession, stepsById } from "@/lib/progress";
import { dueCards } from "@/lib/review";
import { isMistake, type ItemResult } from "@/lib/scoring";
import type { Step } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";
import { useSettings } from "@/store/settings";
import { PracticeRunner } from "./PracticeRunner";
import { Results } from "./Results";

/** Long reviews are tiring, so the rest waits for the next round. */
const MOST_STEPS = 20;

export function ReviewPractice() {
  const lessons = useLessons();
  const ready = useSavedDataReady();
  const steps = useMemo(() => stepsById(lessons), [lessons]);
  if (!ready) return <div aria-busy className="min-h-dvh" />;
  return <ReviewRound known={steps} />;
}

type Steps = ReadonlyMap<string, Step>;

function dueSteps(known: Steps): Step[] {
  return dueCards(knownCards(useProgress.getState(), known), dayKey()).map((card) => known.get(card.itemId)!);
}

interface Round {
  number: number;
  kind: "review" | "mistakes";
  steps: readonly Step[];
}

function ReviewRound({ known }: { known: Steps }) {
  // One mode for the whole visit, also when it is changed in another tab.
  const [mode] = useState(() => useSettings.getState().reviewMode);
  const [round, setRound] = useState<Round>(() => ({
    number: 1,
    kind: "review",
    steps: dueSteps(known).slice(0, MOST_STEPS),
  }));
  const [finished, setFinished] = useState<{ results: ItemResult[]; totalMs: number; left: number } | null>(null);

  function start(kind: Round["kind"], steps: readonly Step[]) {
    setRound({ number: round.number + 1, kind, steps });
    setFinished(null);
  }

  if (round.steps.length === 0) return <NothingDue known={known} />;

  if (finished) {
    const mistakes = round.steps.filter((_, i) => isMistake(finished.results[i]));
    return (
      <Results
        title="Review"
        mode={mode}
        kind={round.kind}
        steps={round.steps}
        results={finished.results}
        ms={finished.totalMs}
        actions={[
          ...(mistakes.length > 0
            ? [{ label: "Practise mistakes", to: () => start("mistakes", mistakes) }]
            : []),
          ...(finished.left > 0
            ? [
                {
                  label: `Review ${finished.left} more`,
                  shortcut: "N",
                  to: () => start("review", dueSteps(known).slice(0, MOST_STEPS)),
                },
              ]
            : []),
          { label: "Home", shortcut: "H", to: "/" },
          { label: "All review words", to: "/review" },
        ]}
      />
    );
  }

  return (
    <PracticeRunner
      key={round.number}
      title="Review"
      mode={mode}
      steps={round.steps}
      autoStart={round.number > 1}
      back={{ href: "/review", label: "Review" }}
      onAnswer={({ result, ms, results }) =>
        useProgress.setState((progress) => {
          const today = dayKey();
          const next = recordAnswer(progress, { result, kind: round.kind, today, ms });
          return round.kind === "review" && results.length === round.steps.length
            ? recordSession(next, { kind: "review", lessonId: null, mode, results, at: Date.now(), today })
            : next;
        })
      }
      onFinish={(end) => setFinished({ ...end, left: dueSteps(known).length })}
    />
  );
}

function NothingDue({ known }: { known: Steps }) {
  const cards = useProgress((progress) => knownCards(progress, known).length);
  return (
    <MessagePage
      crest={0.4}
      title="Nothing to review now"
      text={
        cards > 0
          ? `You have ${plural(cards, "word or sentence", "words and sentences")} in review. They come back on their day.`
          : "Mistakes and saved words come here. Do a lesson first."
      }
    >
      <ButtonLink href="/" kind="main">
        Home
      </ButtonLink>
      <ButtonLink href="/lessons">All lessons</ButtonLink>
    </MessagePage>
  );
}
