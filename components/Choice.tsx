"use client";

import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";

export interface ChoiceProps<T extends string | number | null> {
  label: string;
  /** When the page already says what the choice is about. */
  hideLabel?: boolean;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Pick one of a few. The arrow keys work too. */
export function Choice<T extends string | number | null>({ label, hideLabel = false, value, options, onChange }: ChoiceProps<T>) {
  return (
    <div className="min-w-0 max-w-full">
      {!hideLabel && (
        <p aria-hidden className="mb-2 text-sm text-paper-soft">
          {label}
        </p>
      )}
      <SegmentedControl
        label={label}
        // On a small screen the choices go on two lines. Fingers need more room.
        className="h-auto flex-wrap pointer-coarse:gap-2 pointer-coarse:[&_[role=radio]]:min-h-11 pointer-coarse:[&_[role=radio]]:min-w-11"
        value={String(value)}
        onChange={(chosen) => onChange(options.find((option) => String(option.value) === chosen)!.value)}
      >
        {options.map((option) => (
          <SegmentedControlItem key={String(option.value)} value={String(option.value)} label={option.label} />
        ))}
      </SegmentedControl>
    </div>
  );
}
