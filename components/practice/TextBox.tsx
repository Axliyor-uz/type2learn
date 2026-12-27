"use client";

import { useEffect, useEffectEvent, useImperativeHandle, useRef, type Ref } from "react";
import type { TextMarks } from "@/lib/answer";
import { cx } from "@/lib/cx";
import type { FieldHandle } from "./WordSlots";

export interface TextBoxProps {
  ref?: Ref<FieldHandle>;
  label: string;
  value: string;
  /** Which words are right, and where a word is missing. */
  marks?: TextMarks | null;
  /** Goes up with every wrong check, and moves the cursor to the first problem. */
  mistakes?: number;
  onType: (text: string) => void;
  onEnter: () => void;
}

/**
 * One free text box. A text area cannot colour single words, so the same text
 * is drawn behind it with colours, and the text area's own text is invisible.
 */
export function TextBox({ ref, label, value, marks, mistakes = 0, onType, onEnter }: TextBoxProps) {
  const box = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => box.current?.focus() }), []);

  const focusProblem = useEffectEvent(() => {
    const area = box.current;
    if (!area) return;
    area.focus();
    const wrong = marks?.words.find((word) => !word.ok);
    const gap = marks?.gaps[0];
    if (wrong && (gap === undefined || wrong.start < gap)) area.setSelectionRange(wrong.start, wrong.end);
    else if (gap !== undefined) area.setSelectionRange(gap, gap);
  });
  useEffect(() => focusProblem(), [mistakes]);

  return (
    <div className="mx-auto w-full max-w-4xl font-lesson text-lesson">
      <div className="relative">
        <div aria-hidden className="min-h-[1.3em] whitespace-pre-wrap break-words">
          {colouredText(value, marks ?? null)}
          {/* Keeps the height of the last line, also when it is empty. */}
          {"\u200b"}
        </div>
        <textarea
          ref={box}
          rows={1}
          aria-label={label}
          aria-invalid={marks?.words.some((word) => !word.ok) || undefined}
          value={value}
          onChange={(event) => onType(event.target.value.replace(/\s*\n\s*/g, " "))}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing || event.ctrlKey) return;
            event.preventDefault();
            if (!event.repeat) onEnter();
          }}
          className="absolute inset-0 h-full w-full resize-none overflow-hidden whitespace-pre-wrap break-words bg-transparent text-transparent caret-crest outline-none"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          data-gramm="false"
        />
      </div>
      <div aria-hidden className="mt-2 h-[3px] rounded-full bg-crest" />
    </div>
  );
}

/** Marks for a text without a mistake. */
export const allRight = (text: string): TextMarks => ({
  words: [{ start: 0, end: text.length, ok: true, extra: false }],
  gaps: [],
});

/** The typed text: right words are green, wrong ones are red, and ‸ is where a word is missing. */
export function colouredText(text: string, marks: TextMarks | null): React.ReactNode {
  if (!marks) return text;
  const parts: React.ReactNode[] = [];
  let position = 0;
  const points = [
    ...marks.words.map((word) => ({ at: word.start, word })),
    ...marks.gaps.map((gap) => ({ at: gap, word: null })),
  ].sort((a, b) => a.at - b.at || (a.word ? 1 : -1));

  for (const { at, word } of points) {
    parts.push(text.slice(position, at));
    position = at;
    if (!word) {
      // The sign takes no space, or the two texts would not fit any more.
      parts.push(
        <span key={`gap-${at}`} className="relative">
          <span className="absolute left-0 top-[0.62em] text-[0.8em] font-bold leading-none text-bad">‸</span>
        </span>,
      );
      continue;
    }
    parts.push(
      <span
        key={`word-${at}`}
        className={cx(
          word.ok ? "text-good" : "text-bad underline decoration-bad decoration-wavy decoration-2 underline-offset-[0.18em]",
        )}
      >
        {text.slice(word.start, word.end)}
      </span>,
    );
    position = word.end;
  }
  parts.push(text.slice(position));
  return parts;
}
