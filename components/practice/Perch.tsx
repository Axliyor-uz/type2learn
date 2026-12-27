import { FEATHERS, Hoopoe } from "@/components/Hoopoe";
import { cx } from "@/lib/cx";
import type { Outcome } from "@/lib/scoring";

const COLORS: Record<Outcome, string> = {
  "first-try": "bg-crest",
  retry: "bg-crest-deep/55",
  hint: "bg-nib/70",
  shown: "bg-line",
};

export interface PerchProps {
  count: number;
  index: number;
  outcomes: readonly Outcome[];
  combo: number;
  /** A smaller bird, for a screen with a movie. */
  compact?: boolean;
}

/** With more steps than this, the bar has only thin lines between them. */
const MANY = 40;
/** A round of a movie can have hundreds of lines. Then it is one simple bar. */
const TOO_MANY = 200;

/** The progress bar. Safar sits on it and hops to the next step. */
export function Perch({ count, index, outcomes, combo, compact = false }: PerchProps) {
  return (
    <div className="flex items-end gap-4">
      <div
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={0}
        aria-valuemax={count}
        aria-valuenow={outcomes.length}
        aria-valuetext={`Step ${index + 1} of ${count}`}
        className={cx("relative flex-1", compact ? "h-10" : "h-[4.75rem]")}
      >
        {compact && count > TOO_MANY ? (
          <div className="absolute inset-x-0 bottom-1.5 h-1 overflow-hidden rounded-full bg-ink-high">
            <div
              className="h-full rounded-full bg-crest transition-[width] duration-500"
              style={{ width: `${(outcomes.length / count) * 100}%` }}
            />
          </div>
        ) : (
          <div className={cx("absolute inset-x-0 bottom-1.5 flex", count > MANY ? "gap-px" : "gap-1")}>
            {Array.from({ length: count }, (_, i) => (
              <span
                key={i}
                className={cx(
                  "h-1 min-w-0 flex-1 transition-colors duration-500",
                  count <= MANY && "rounded-full",
                  outcomes[i] ? COLORS[outcomes[i]] : i === index ? "bg-paper-soft" : "bg-ink-high",
                )}
              />
            ))}
          </div>
        )}
        <div
          className="absolute bottom-2 transition-[left] duration-500 ease-in-out"
          style={{ left: `${((index + 0.5) / count) * 100}%` }}
        >
          <div key={index} className={cx("animate-hop", compact ? "-ml-4" : "-ml-8")}>
            <Hoopoe crest={combo / FEATHERS} ink={combo} className={cx("w-auto", compact ? "h-8" : "h-16")} />
          </div>
        </div>
      </div>
      <p className="pb-0 text-sm tabular-nums text-paper-soft">
        {index + 1} / {count}
      </p>
    </div>
  );
}
