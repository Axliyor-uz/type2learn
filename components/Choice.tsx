"use client";

import { useId } from "react";
import { cx } from "@/lib/cx";

export interface ChoiceProps<T extends string | number | null> {
  label: string;
  /** When the page already says what the choice is about. */
  hideLabel?: boolean;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Pick one of a few. These are real radio buttons, so the arrow keys work. */
export function Choice<T extends string | number | null>({
  label,
  hideLabel = false,
  value,
  options,
  onChange,
}: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className={hideLabel ? "sr-only" : "mb-2 text-sm text-paper-soft"}>{label}</legend>
      <div className="inline-flex flex-wrap gap-1 rounded-[0.625rem] bg-ink-raised p-1">
        {options.map((option) => (
          <label
            key={String(option.value)}
            className={cx(
              "inline-flex h-9 cursor-pointer items-center rounded-md px-3.5 text-sm font-medium transition-colors",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-nib",
              option.value === value ? "bg-paper text-ink" : "text-paper-soft hover:bg-ink-high hover:text-paper",
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
