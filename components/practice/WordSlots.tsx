"use client";

import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Word } from "@/lib/answer";
import { cx } from "@/lib/cx";

/** Lets the screen give the cursor back when it was lost. */
export interface FieldHandle {
  focus(): void;
}

export interface WordSlotsProps {
  ref?: Ref<FieldHandle>;
  answer: readonly Word[];
  values: readonly string[];
  /** After a check: true is right (and locked), false is wrong. */
  marks: readonly (boolean | null)[];
  /** Goes up with every wrong check, and moves the cursor to the first wrong word. */
  mistakes: number;
  /** Level 1: the word is above its line. */
  showWords: boolean;
  /** Level 2: the first letter of each word is on its line. */
  letters: readonly string[] | null;
  hint: { word: number; text: string } | null;
  onFocusWord: (index: number) => void;
  onType: (from: number, values: string[]) => void;
  onCheck: () => void;
}

/** One line for each word. The cursor is always in one of them. */
export function WordSlots({
  ref,
  answer,
  values,
  marks,
  mistakes,
  showWords,
  letters,
  hint,
  onFocusWord,
  onType,
  onCheck,
}: WordSlotsProps) {
  const fields = useRef<(HTMLInputElement | null)[]>([]);
  const [current, setCurrent] = useState(0);

  const isOpen = (index: number) => marks[index] !== true;
  const nextOpen = (from: number) => answer.findIndex((_, i) => i >= from && isOpen(i));
  const previousOpen = (before: number) => answer.findLastIndex((_, i) => i < before && isOpen(i));

  function focusWord(index: number, cursor: "start" | "end" = "end") {
    const field = fields.current[index];
    if (!field) return;
    field.focus();
    // A wrong word is selected, so typing replaces it.
    if (marks[index] === false) field.select();
    else {
      const position = cursor === "start" ? 0 : field.value.length;
      field.setSelectionRange(position, position);
    }
  }

  const focusFirstOpen = useEffectEvent(() => focusWord(Math.max(0, nextOpen(0))));
  useEffect(() => focusFirstOpen(), [mistakes]);
  useImperativeHandle(ref, () => ({ focus: () => fields.current[current]?.focus() }), [current]);

  function goOn(index: number) {
    const next = nextOpen(index + 1);
    if (next === -1) onCheck();
    else focusWord(next);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    const field = event.currentTarget;
    const atStart = field.selectionStart === 0 && field.selectionEnd === 0;
    const atEnd = field.selectionStart === field.value.length;

    if (event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) onCheck();
    } else if (event.key === " ") {
      event.preventDefault();
      // Space in an empty field is usually a second space by accident.
      if (field.value !== "" && !event.repeat) goOn(index);
    } else if ((event.key === "Backspace" && field.value === "") || (event.key === "ArrowLeft" && atStart)) {
      const previous = previousOpen(index);
      if (previous === -1) return;
      event.preventDefault();
      focusWord(previous);
    } else if (event.key === "ArrowRight" && atEnd && !event.shiftKey) {
      const next = nextOpen(index + 1);
      if (next === -1) return;
      event.preventDefault();
      focusWord(next, "start");
    }
  }

  /** Phones and pasted text can put a space inside one field. */
  function onChange(index: number, text: string) {
    if (!/\s/.test(text)) {
      onType(index, [text]);
      return;
    }
    const words = text.trim() === "" ? [""] : text.trim().split(/\s+/);
    onType(index, words);
    const end = index + words.length - 1;
    if (/\s$/.test(text) && words.at(-1) !== "") goOn(end);
    else focusWord(Math.min(end, answer.length - 1));
  }

  return (
    <div className="flex flex-wrap items-end justify-center gap-x-[0.42em] gap-y-6 font-lesson text-lesson">
      {answer.map((word, index) => {
        const value = values[index] ?? "";
        const mark = marks[index];
        const isCurrent = current === index;
        return (
          <span key={index} className="relative inline-flex flex-col">
            {showWords && (
              <span
                aria-hidden
                className={cx(
                  "whitespace-pre transition-colors",
                  isCurrent ? "text-paper" : "text-paper-faint",
                )}
              >
                {word.before}
                {word.text}
                {word.after}
              </span>
            )}
            <span className="inline-flex items-baseline text-paper-faint">
              {!showWords && word.before}
              <span className="relative inline-grid min-w-[0.8em]">
                {/* These two make the field exactly as wide as its word. */}
                <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre pr-0.5">
                  {word.text}
                </span>
                <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre pr-0.5">
                  {value}
                </span>
                <input
                  ref={(field) => {
                    fields.current[index] = field;
                  }}
                  className={cx(
                    "absolute inset-0 w-full min-w-0 bg-transparent caret-crest outline-none placeholder:text-paper-faint",
                    mark === true
                      ? "text-good"
                      : mark === false
                        ? "text-bad selection:bg-bad/25 selection:text-paper"
                        : "text-paper",
                  )}
                  aria-label={`Word ${index + 1} of ${answer.length}`}
                  aria-invalid={mark === false || undefined}
                  value={value}
                  readOnly={mark === true}
                  tabIndex={mark === true ? -1 : undefined}
                  placeholder={letters?.[index]}
                  onChange={(event) => onChange(index, event.target.value)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  onFocus={() => {
                    setCurrent(index);
                    onFocusWord(index);
                  }}
                  type="text"
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  data-gramm="false"
                  data-1p-ignore
                  data-lpignore="true"
                />
              </span>
              {!showWords && word.after}
            </span>
            {/* Both kinds of line have the same height, so nothing moves. */}
            <span aria-hidden className="mt-0.5 block h-1.5">
              {mark === false ? (
                <span className="wavy-line block" />
              ) : (
                <span
                  className={cx(
                    "block h-[3px] rounded-full transition-colors",
                    mark === true
                      ? "bg-good/60"
                      : isCurrent
                        ? "bg-crest"
                        : value
                          ? "bg-paper-faint"
                          : "bg-line",
                  )}
                />
              )}
            </span>
            {hint?.word === index && (
              <span className="absolute left-0 top-full mt-1 whitespace-pre text-[0.6em] leading-none text-nib">
                {hint.text}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
