"use client";

import { Keys } from "@/components/Keys";
import { cx } from "@/lib/cx";
import { RATINGS, type Rating } from "@/lib/progress";

export const RATING_TEXT: Record<Rating, string> = {
  1: "I am not sure",
  2: "It is okay",
  3: "It is good",
};

/** How good is this sentence? The learner decides. */
export function RatingButtons({
  value,
  onChange,
  showKeys = false,
}: {
  value: Rating | null;
  onChange: (rating: Rating) => void;
  showKeys?: boolean;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-paper-soft">How good is your sentence?</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {RATINGS.map((rating) => (
          <button
            key={rating}
            type="button"
            aria-pressed={value === rating}
            aria-keyshortcuts={showKeys ? String(rating) : undefined}
            onClick={() => onChange(rating)}
            className={cx(
              "inline-flex h-11 items-center gap-2.5 rounded-lg px-3.5 text-sm font-medium transition-colors",
              value === rating ? "bg-paper text-ink" : "bg-paper/10 text-paper hover:bg-paper/20",
            )}
          >
            {showKeys && <Keys keys={[String(rating)]} />}
            {RATING_TEXT[rating]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
