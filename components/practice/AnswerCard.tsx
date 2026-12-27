import { Highlighted } from "@/components/Highlighted";
import { Keys } from "@/components/Keys";
import { cx } from "@/lib/cx";
import type { LessonItem } from "@/lib/lesson-file";
import { POINTS, type Outcome } from "@/lib/scoring";
import type { Step } from "@/lib/types";
import { markItems } from "@/lib/writing";
import { AudioButton, type AudioButtonProps } from "./AudioButton";

export interface AnswerCardProps {
  step: Step;
  /** The learner's own answer, when it is right but not the one on the card. */
  alsoCorrect: string | null;
  outcome: Outcome;
  combo: number;
  saved: boolean;
  onToggleSaved: () => void;
  /** null without a voice. */
  audio: Pick<AudioButtonProps, "reading" | "onPress"> | null;
}

/** Everything about the word, after the answer. Set like a dictionary entry. */
export function AnswerCard({ step, alsoCorrect, outcome, combo, saved, onToggleSaved, audio }: AnswerCardProps) {
  const { kind, english, items } = step;
  // A mixed sentence is long and has a list of words, so everything is smaller. It has to fit on a laptop.
  const mixed = items.length > 1;
  const right = outcome !== "shown";
  const raised = right ? "bg-good-high hover:bg-good-high/70" : "bg-ink-high hover:bg-ink-high/70";
  return (
    <article
      className={cx(
        "relative w-full max-w-3xl animate-open rounded-2xl px-7 pb-6 pt-7 sm:px-10 sm:pb-7 sm:pt-9",
        right ? "bg-good-deep" : "bg-ink-raised",
      )}
    >
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className={cx("text-sm font-medium", right ? "text-good" : "text-paper-soft")}>
            {right ? "Correct" : "The answer"}
          </p>
          <h2
            className={cx(
              "mt-1 text-balance break-words font-lesson text-paper",
              mixed ? "text-3xl leading-snug" : "text-lesson",
            )}
          >
            {kind === "word" ? english : <Highlighted pieces={markItems(english, items, step.topic)} />}
          </h2>
          {kind === "word" && (
            <p className="mt-1 text-2xl">
              <Pronunciation {...items[0]} />
            </p>
          )}
        </div>
        <div className="shrink-0 animate-rise pt-1 text-right">
          <p className={cx("text-3xl font-semibold leading-none", right ? "text-crest" : "text-paper-soft")}>
            +{POINTS[outcome]}
          </p>
          {combo > 1 && <p className="mt-2 text-sm font-medium text-crest">Combo {combo}</p>}
        </div>
      </div>

      {alsoCorrect && (
        <p className="mt-3 text-paper-soft">
          Your answer is correct too: <span className="font-lesson text-lg text-good">{alsoCorrect}</span>
        </p>
      )}
      <p lang="uz" className="mt-5 text-xl text-paper">
        {step.uzbek}
      </p>
      {kind === "sentence" && items.length > 0 && (
        <ul className={cx("mt-5 border-t pt-4", right ? "border-good-high" : "border-line", !mixed && "text-lg")}>
          {items.map((item, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <b className={cx("font-lesson font-bold text-crest", mixed ? "text-lg" : "text-xl")}>{item.word}</b>
              <Pronunciation {...item} />
              <span lang="uz">{item.uzbek}</span>
            </li>
          ))}
        </ul>
      )}
      {items.length === 1 && (
        <p className="mt-2 max-w-[60ch] text-pretty leading-relaxed text-paper-soft">{items[0].note}</p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          aria-pressed={saved}
          aria-keyshortcuts="S"
          onClick={onToggleSaved}
          className={cx("inline-flex h-10 items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition-colors", raised)}
        >
          {saved ? `Saved. Remove ${kind}` : `Save ${kind}`}
          <Keys keys={["S"]} />
        </button>
        {audio && <AudioButton {...audio} className={raised} />}
      </div>
    </article>
  );
}

export function Pronunciation({ ipa, partOfSpeech }: Pick<LessonItem, "ipa" | "partOfSpeech">) {
  return (
    <span className="font-lesson text-paper-soft">
      <span lang="en-fonipa">{/^[/[]/.test(ipa) ? ipa : `/${ipa}/`}</span>{" "}
      <i className="text-[0.85em]">{partOfSpeech}</i>
    </span>
  );
}
