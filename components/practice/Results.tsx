"use client";

import { useRouter } from "next/navigation";
import { Button, ButtonLink, type ButtonProps } from "@/components/Button";
import { FEATHERS, Hoopoe } from "@/components/Hoopoe";
import { ThumbBar } from "@/components/ThumbBar";
import { useKeys } from "@/hooks/useKeys";
import { clock } from "@/lib/format";
import { MODE_INFO } from "@/lib/modes";
import type { RoundKind } from "@/lib/progress";
import {
  accuracy,
  addTotals,
  bestCombo,
  isMistake,
  mostPoints,
  totalScore,
  wordsPerMinute,
  type ItemResult,
  type Outcome,
} from "@/lib/scoring";
import type { PracticeMode, Step } from "@/lib/types";

const TITLES: Record<RoundKind, string> = {
  lesson: "Lesson finished",
  review: "Review finished",
  mistakes: "Mistakes practised",
  movie: "Round finished",
};
const REASONS: Record<Exclude<Outcome, "first-try">, string> = {
  retry: "Right after a mistake",
  hint: "Right with a hint",
  shown: "Answer shown",
};

export interface ResultAction {
  label: string;
  /** A letter. The first action always has Enter. */
  shortcut?: string;
  /** Where it goes, or what it does. */
  to: string | (() => void);
}

export interface ResultsProps {
  title: string;
  mode: PracticeMode;
  kind: RoundKind;
  steps: readonly Step[];
  results: readonly ItemResult[];
  ms: number;
  /** What to do next, the best one first. */
  actions: readonly ResultAction[];
}

/** The end of a round: numbers, mistakes, and what to do next. */
export function Results({ title, mode, kind, steps, results, ms, actions }: ResultsProps) {
  const router = useRouter();
  const totals = addTotals(results);
  const percent = accuracy(totals);
  const mistakes = steps
    .map((step, i) => ({ step, result: results[i] }))
    .filter(({ result }) => isMistake(result));
  const keyOf = (action: ResultAction, i: number) => (i === 0 ? "Enter" : action.shortcut);

  useKeys(
    Object.fromEntries(
      actions.flatMap((action, i) => {
        const key = keyOf(action, i);
        const run = () => (typeof action.to === "string" ? router.push(action.to) : action.to());
        return key ? [[key.length === 1 ? key.toLowerCase() : key, run]] : [];
      }),
    ),
    500,
  );

  const facts = [
    { label: "Accuracy", value: `${percent}%` },
    { label: "Words per minute", value: String(wordsPerMinute(totals)) },
    { label: "Time", value: clock(Math.round(ms / 1000)) },
    { label: `Score, of ${mostPoints(results.length)}`, value: String(totalScore(results)) },
    { label: "Best combo", value: String(bestCombo(results)) },
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl animate-open flex-col justify-center px-5 py-12 phone:min-h-[calc(100dvh-env(safe-area-inset-top))] phone:justify-start phone:pb-0 phone:pt-6 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6 phone:flex-nowrap phone:items-center phone:gap-4">
        <div className="min-w-0">
          <p className="break-words text-paper-soft">
            {title}, {MODE_INFO[mode].name}
          </p>
          <h1 className="mt-1 text-4xl font-semibold tracking-tight phone:text-balance phone:text-3xl">
            {mistakes.length === 0 ? "Everything right" : TITLES[kind]}
          </h1>
        </div>
        <Hoopoe crest={percent / 100} ink={Math.round((percent / 100) * FEATHERS)} className="h-32 w-auto phone:h-20 phone:shrink-0" />
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-line pt-7 sm:grid-cols-5">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-sm text-paper-soft">{label}</dt>
            <dd className="text-3xl font-semibold leading-tight">{value}</dd>
          </div>
        ))}
      </dl>

      {mistakes.length > 0 && (
        <section className="mt-10">
          <h2 className="font-semibold">{kind === "mistakes" ? "Still difficult" : "Mistakes"}</h2>
          {kind !== "movie" && <p className="mt-1 text-sm text-paper-soft">They come back in Review tomorrow.</p>}
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {mistakes.map(({ step, result }) => (
              <li key={step.id} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[1fr_auto] sm:items-baseline">
                <div>
                  <p className="font-lesson text-xl leading-snug">{step.english}</p>
                  {step.uzbek && (
                    <p lang="uz" className="mt-0.5 text-sm text-paper-soft">
                      {step.uzbek}
                    </p>
                  )}
                </div>
                <p className="text-sm text-paper-soft sm:text-right">
                  {REASONS[result.outcome as Exclude<Outcome, "first-try">]}
                  {result.missed.length > 0 && (
                    <span className="block font-lesson text-base text-bad">{result.missed.join(", ")}</span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 flex flex-wrap gap-3 phone:mb-4">
        {actions.map((action, i) => (
          <ActionButton
            key={action.label}
            action={action}
            kind={i === 0 ? "main" : "normal"}
            shortcut={keyOf(action, i)}
            className={i === 0 ? "phone:hidden" : undefined}
          />
        ))}
      </div>
      <ThumbBar>
        <ActionButton action={actions[0]} kind="main" size="lg" className="text-lg" />
      </ThumbBar>
    </main>
  );
}

function ActionButton({ action: { label, to }, ...look }: { action: ResultAction } & Omit<ButtonProps, "children">) {
  return typeof to === "string" ? (
    <ButtonLink href={to} {...look}>
      {label}
    </ButtonLink>
  ) : (
    <Button onClick={to} {...look}>
      {label}
    </Button>
  );
}
