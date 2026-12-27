import { Highlighted } from "@/components/Highlighted";
import { cx } from "@/lib/cx";
import { POINTS } from "@/lib/scoring";
import { markItems } from "@/lib/writing";
import { Pronunciation, type AnswerCardProps } from "../AnswerCard";

/** The answer card of a phone: the answer, the Uzbek and "Save" first. The rest scrolls. */
export function PhoneCard({ step, alsoCorrect, outcome, combo, saved, onToggleSaved }: Omit<AnswerCardProps, "audio">) {
  const { kind, english, items } = step;
  const right = outcome !== "shown";
  return (
    <div className="flex h-full items-center px-2 pb-1">
      <article
        className={cx(
          "max-h-full w-full animate-open overflow-y-auto overscroll-contain rounded-2xl px-4 py-3",
          right ? "bg-good-deep" : "bg-ink-raised",
        )}
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className={cx("text-sm font-medium", right ? "text-good" : "text-paper-soft")}>
              {right ? "Correct" : "The answer"}
              <span className={cx("ml-2 font-semibold", right && "text-crest")}>+{POINTS[outcome]}</span>
              {combo > 1 && <span className="ml-2 text-crest">Combo {combo}</span>}
            </p>
            <h2 className={cx("break-words font-lesson leading-snug text-paper", kind === "word" ? "text-3xl" : "text-xl")}>
              {kind === "word" ? english : <Highlighted pieces={markItems(english, items, step.topic)} />}
            </h2>
          </div>
          <button
            type="button"
            aria-pressed={saved}
            aria-label={saved ? `Saved. Remove ${kind}` : `Save ${kind}`}
            aria-keyshortcuts="S"
            onClick={onToggleSaved}
            className={cx(
              "h-11 shrink-0 rounded-lg px-4 text-sm font-semibold transition-colors",
              saved ? "bg-paper text-ink" : right ? "bg-good-high" : "bg-ink-high",
            )}
          >
            {saved ? "Saved" : "Save"}
          </button>
        </div>
        <p lang="uz" className="mt-1 text-lg leading-snug text-paper">
          {step.uzbek}
        </p>

        {alsoCorrect && (
          <p className="mt-2 text-paper-soft">
            Your answer is correct too: <span className="font-lesson text-lg text-good">{alsoCorrect}</span>
          </p>
        )}
        {kind === "word" && (
          <p className="mt-2 text-xl">
            <Pronunciation {...items[0]} />
          </p>
        )}
        {kind === "sentence" && items.length > 0 && (
          <ul className={cx("mt-3 border-t pt-3", right ? "border-good-high" : "border-line")}>
            {items.map((item, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-3">
                <b className="font-lesson text-lg font-bold text-crest">{item.word}</b>
                <Pronunciation {...item} />
                <span lang="uz">{item.uzbek}</span>
              </li>
            ))}
          </ul>
        )}
        {items.length === 1 && <p className="mt-2 text-pretty leading-relaxed text-paper-soft">{items[0].note}</p>}
      </article>
    </div>
  );
}
