"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ButtonLink } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { useLessons } from "@/components/LessonsProvider";
import { OnTouch } from "@/components/OnTouch";
import { SmallButton } from "@/components/SmallButton";
import { ThumbBar } from "@/components/ThumbBar";
import { UndoBar, type Removed } from "@/components/UndoBar";
import { useKeys } from "@/hooks/useKeys";
import { useToday } from "@/hooks/useToday";
import { cx } from "@/lib/cx";
import { plural, whenDue } from "@/lib/format";
import { MODE_INFO } from "@/lib/modes";
import { knownCards, removeCard, restoreCard, stepsById } from "@/lib/progress";
import { dueCards, INTERVALS, isDue, upcoming, type ReviewCard } from "@/lib/review";
import { PRACTICE_MODES, type DayKey, type Step } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";
import { useSettings } from "@/store/settings";

export function ReviewView() {
  const ready = useSavedDataReady();
  const today = useToday();
  if (!ready) return <div aria-busy className="min-h-96" />;
  return <Review today={today} />;
}

function Review({ today }: { today: DayKey }) {
  const router = useRouter();
  const lessons = useLessons();
  const progress = useProgress();
  const steps = useMemo(() => stepsById(lessons), [lessons]);
  const cards = knownCards(progress, steps);
  const due = dueCards(cards, today).length;
  const mode = useSettings((settings) => settings.reviewMode);
  useKeys({ Enter: due > 0 ? () => router.push("/practice/review") : undefined });

  if (cards.length === 0) {
    return (
      <div className="mt-10 border-t border-line pt-8">
        <h2 className="text-2xl font-semibold">Nothing here yet</h2>
        <p className="mt-2 max-w-[52ch] text-paper-soft">
          Every word and sentence that is not right the first time comes here. You can also{" "}
          <OnTouch say="tap Save">press S</OnTouch> on a green card to save a word.
        </p>
        <ButtonLink href="/lessons" kind="main" className="mt-6">
          Choose a lesson
        </ButtonLink>
      </div>
    );
  }

  const soon = upcoming(cards, today);
  return (
    <div className="animate-open">
      <section className="mt-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-t border-line pt-8">
        <div>
          <h2 className="text-4xl font-semibold tracking-tight">{due > 0 ? `${due} due today` : "Nothing due today"}</h2>
          {soon.length > 0 && (
            <p className="mt-2 text-paper-soft">
              {due > 0 ? "Then " : "Next: "}
              {soon.slice(0, 3).map(({ day, count }) => `${count} ${whenDue(day, today)}`).join(", ")}
            </p>
          )}
        </div>
        {due > 0 && (
          <div className="flex flex-wrap items-end gap-4">
            <Choice
              label="How do you want to answer?"
              value={mode}
              options={PRACTICE_MODES.map((value) => ({ value, label: MODE_INFO[value].name }))}
              onChange={(reviewMode) => useSettings.setState({ reviewMode })}
            />
            <ButtonLink href="/practice/review" kind="main" shortcut="Enter" className="phone:hidden">
              Review now
            </ButtonLink>
          </div>
        )}
      </section>

      <Path cards={cards} />
      <CardList cards={cards} steps={steps} today={today} />
      {due > 0 && (
        <ThumbBar>
          <ButtonLink href="/practice/review" kind="main" size="lg" className="text-lg">
            Review now
          </ButtonLink>
        </ThumbBar>
      )}
    </div>
  );
}

/** Where every card is on the way from the first day to "learned". */
function Path({ cards }: { cards: readonly ReviewCard[] }) {
  const learned = cards.filter((card) => card.due === null).length;
  const stops = [
    ...INTERVALS.map((days, step) => ({
      label: plural(days, "day"),
      count: cards.filter((card) => card.due !== null && card.step === step).length,
    })),
    { label: "Learned", count: learned },
  ];
  return (
    <section className="mt-12">
      <h2 className="font-semibold">Steps</h2>
      <p className="mt-1 text-sm text-paper-soft">
        A right answer moves a word one step on. A mistake sends it back to the first step.
      </p>
      <ol className="mt-4 grid grid-cols-3 gap-x-1 gap-y-4 sm:grid-cols-6">
        {stops.map(({ label, count }, i) => (
          <li key={label} className="pt-3">
            <div aria-hidden className={cx("mb-3 h-[3px] rounded-full", count > 0 ? "bg-crest" : "bg-ink-high")} />
            <p className={cx("text-2xl font-semibold", count === 0 && "text-paper-faint")}>{count}</p>
            <p className="text-sm text-paper-soft">
              <span className="sr-only">{i < INTERVALS.length ? "come back after " : ""}</span>
              {label}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const SHOW = [
  { value: "all", label: "All" },
  { value: "mistake", label: "Mistakes" },
  { value: "saved", label: "Saved" },
] as const;

function CardList({
  cards,
  steps,
  today,
}: {
  cards: readonly ReviewCard[];
  steps: ReadonlyMap<string, Step>;
  today: DayKey;
}) {
  const [show, setShow] = useState<(typeof SHOW)[number]["value"]>("all");
  const [removed, setRemoved] = useState<Removed | null>(null);
  const list = cards
    .filter((card) => show === "all" || card[show])
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.itemId.localeCompare(b.itemId));

  function remove(card: ReviewCard, step: Step) {
    useProgress.setState((progress) => removeCard(progress, card.itemId));
    setRemoved({
      text: `The ${step.kind} “${step.english}” is not in review now.`,
      undo: () => useProgress.setState((progress) => restoreCard(progress, card)),
    });
  }

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-semibold">Words and sentences</h2>
        <Choice label="Show" hideLabel value={show} options={SHOW} onChange={setShow} />
      </div>
      {list.length === 0 ? (
        <p className="mt-6 border-t border-line pt-6 text-paper-soft">
          {show === "saved" ? (
            <>
              No saved words yet. <OnTouch say="Tap Save">Press S</OnTouch> on a green card to save one.
            </>
          ) : (
            "No mistakes here."
          )}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {list.map((card) => {
            const step = steps.get(card.itemId)!;
            return (
              <li key={card.itemId} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3.5 sm:flex-nowrap">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="font-lesson text-xl leading-snug">{step.english}</p>
                  <p lang="uz" className="mt-0.5 text-sm text-paper-soft">
                    {step.uzbek}
                  </p>
                </div>
                <p className="w-28 text-sm text-paper-soft">
                  {[card.mistake && "Mistake", card.saved && "Saved"].filter(Boolean).join(", ")}
                </p>
                <p className={cx("w-24 text-sm", isDue(card, today) ? "font-semibold text-crest" : "text-paper-soft")}>
                  {card.due === null ? "Learned" : capital(whenDue(card.due, today))}
                </p>
                <SmallButton label={`Remove “${step.english}” from review`} onClick={() => remove(card, step)}>
                  Remove
                </SmallButton>
              </li>
            );
          })}
        </ul>
      )}
      <UndoBar removed={removed} onClose={() => setRemoved(null)} />
    </section>
  );
}

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
