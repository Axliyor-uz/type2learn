"use client";

import { useEffect, useEffectEvent, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import type { TextMarks, Word } from "@/lib/answer";
import { cx } from "@/lib/cx";
import { editLine, lineOf, placeAt, positionOf, type Place } from "@/lib/line";
import { colouredText } from "../TextBox";

export interface PhoneField {
  /** Opens the keyboard. An iPhone allows it only directly in a tap. */
  focus(): void;
  /** Closes the keyboard. */
  blur(): void;
}

/** One place for each word, as in Level 1 and Level 2. */
export interface WordsLine {
  kind: "words";
  answer: readonly Word[];
  values: readonly string[];
  /** After a check: true is right (and closed), false is wrong. */
  marks: readonly (boolean | null)[];
  /** Level 1: the word is above its line. */
  showWords: boolean;
  /** Level 2: the first letter of each word is on its line. */
  letters: readonly string[] | null;
  onType: (words: string[]) => void;
  /** The word with the cursor, for the hint. */
  onWord: (index: number) => void;
}

/** A free text, as in Level 3, Translate and Write. */
export interface TextLine {
  kind: "text";
  value: string;
  /** Which words are right, and where a word is missing. */
  marks: TextMarks | null;
  onType: (text: string) => void;
}

export interface PhoneLineProps {
  ref?: Ref<PhoneField>;
  label: string;
  /** Another one for each step, so the cursor starts at the first word again. */
  step: string;
  line: WordsLine | TextLine;
  /** Goes up with every wrong check, and moves the cursor to the first problem. */
  mistakes: number;
  /** False before the start and in a pause: the field is on the page, but nobody sees it. */
  visible: boolean;
  /** The step is done. Letters change nothing now, but the field keeps the focus. */
  closed: boolean;
  onEnter: () => void;
}

/** An iPhone moves the cursor a moment after the tap, so it is put in its place again. */
const AFTER_TAP_MS = 60;

interface Range {
  start: number;
  end: number;
}

/**
 * What the learner types on a phone. There is one real text field for the whole round and for
 * all levels, and it is never taken away, so the keyboard stays open. In a free text the field
 * shows its own cursor over a coloured copy of the text. With words, everything is drawn from
 * the text of the field, and the field itself lies over it and is not to see.
 */
export function PhoneLine({ ref, label, step, line, mistakes, visible, closed, onEnter }: PhoneLineProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const afterTap = useRef(0);
  /** Most keyboards of Android keep the last word open, to correct it later. */
  const openWord = useRef(false);
  const [focused, setFocused] = useState(false);
  const [chosen, setChosen] = useState({ step, start: 0, end: 0 });
  const [seenMistakes, setSeenMistakes] = useState(mistakes);
  // Everything typed is new in a new step, also the place of the cursor.
  const range: Range = chosen.step === step ? chosen : { start: 0, end: 0 };
  const cursor = line.kind === "words" ? placeAt(line.values, range.end) : null;
  const value = line.kind === "words" ? lineOf(line.values, cursor!.word) : line.value;

  useImperativeHandle(ref, () => ({
    focus: () => field.current?.focus({ preventScroll: true }),
    blur: () => field.current?.blur(),
  }), []);

  const put = ({ start, end }: Range) => setChosen({ step, start, end });

  // After a wrong check the cursor goes to the first problem.
  if (mistakes !== seenMistakes) {
    setSeenMistakes(mistakes);
    const problem = mistakes > seenMistakes ? firstProblem() : null;
    if (problem) put(problem);
  }

  // When React changes the text, the browser puts the cursor at the end.
  useLayoutEffect(() => {
    if (chosen.step !== step || isSelected(field.current!, chosen)) return;
    // Else the next letters would go to the open word, and not to the chosen one.
    if (openWord.current) closeWord(field.current!);
    openWord.current = false;
    select(field.current!, chosen);
  }, [chosen, step]);

  const currentWord = cursor?.word ?? 0;
  const tellWord = useEffectEvent((index: number) => {
    if (line.kind === "words") line.onWord(index);
  });
  useEffect(() => tellWord(currentWord), [currentWord, step]);

  /** All letters of a wrong word, so the next letter replaces it. Else the cursor after the last letter. */
  function rangeAt(values: readonly string[], place: Place): Range {
    const at = positionOf(values, place);
    if (line.kind !== "words" || line.marks[place.word] !== false) return { start: at, end: at };
    const start = positionOf(values, { word: place.word, at: 0 });
    return { start, end: start + values[place.word].length };
  }

  function firstProblem(): Range | null {
    if (line.kind === "words") {
      const word = Math.max(0, line.marks.findIndex((mark) => mark !== true));
      return rangeAt(line.values, { word, at: line.values[word].length });
    }
    const wrong = line.marks?.words.find((word) => !word.ok);
    const gap = line.marks?.gaps[0];
    if (wrong && (gap === undefined || wrong.start < gap)) return wrong;
    return gap === undefined ? null : { start: gap, end: gap };
  }

  function onChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    clearTimeout(afterTap.current);
    const { value: text, selectionEnd } = event.currentTarget;
    // Some keyboards write a new line and send no key.
    if (text.includes("\n") && text.replace("\n", "") === value) return onEnter();
    // React puts the old text back.
    if (closed) return;
    if (line.kind === "text") return line.onType(text.replace(/\s*\n\s*/g, " "));
    const { values, marks } = line;
    const edit = editLine({ words: values, open: marks.map((mark) => mark !== true), cursor: cursor!, text, position: selectionEnd });
    const at = positionOf(edit.words, edit.cursor);
    put(edit.moved ? rangeAt(edit.words, edit.cursor) : { start: at, end: at });
    if (edit.words.some((word, i) => word !== values[i])) line.onType(edit.words);
    if (edit.check) onEnter();
  }

  /** The cursor can also move without a letter: with arrow keys, or with a finger on the space bar. */
  const onSelection = useEffectEvent(() => {
    const area = field.current;
    if (!area || document.activeElement !== area || line.kind !== "words" || area.value !== value) return;
    const { selectionStart: start, selectionEnd: end } = area;
    if (start !== range.start || end !== range.end) setChosen({ step, start, end });
  });
  useEffect(() => {
    const listener = () => onSelection();
    document.addEventListener("selectionchange", listener);
    return () => document.removeEventListener("selectionchange", listener);
  }, []);

  /** A tap on a wrong word chooses it. The next tap puts the cursor between its letters. */
  function onTap(event: React.MouseEvent<HTMLTextAreaElement>) {
    if (closed) return;
    const to = line.kind === "words" ? wordTap(event) : textTap(event.currentTarget);
    if (!to) return;
    put(to);
    clearTimeout(afterTap.current);
    afterTap.current = window.setTimeout(() => {
      if (field.current && document.activeElement === field.current) select(field.current, to);
    }, AFTER_TAP_MS);
  }

  function wordTap({ clientX, clientY }: React.MouseEvent): Range | null {
    const { values, marks } = line as WordsLine;
    const word = wordUnder(words.current!, clientX, clientY);
    if (word === null || marks[word] === true) return range;
    const chosenNow = range.end > range.start && cursor!.word === word;
    if (marks[word] === false && !chosenNow) return rangeAt(values, { word, at: 0 });
    // An empty place shows a letter in Level 2, but nothing is typed there yet.
    const letters = values[word] === "" ? 0 : letterUnder(words.current!, word, clientX);
    const at = positionOf(values, { word, at: letters });
    return { start: at, end: at };
  }

  function textTap({ selectionStart: start, selectionEnd: end }: HTMLTextAreaElement): Range | null {
    if (start !== end) return null;
    const wrong = (line as TextLine).marks?.words.find((word) => !word.ok && word.start <= start && start <= word.end);
    if (!wrong || (range.start === wrong.start && range.end === wrong.end)) {
      setChosen({ step, start, end });
      return null;
    }
    return { start: wrong.start, end: wrong.end };
  }

  return (
    <div className="relative min-h-11 font-lesson">
      <div aria-hidden className={cx(!visible && "invisible")}>
        {line.kind === "words" ? (
          <Words ref={words} line={line} range={range} cursor={closed ? null : cursor} focused={focused} />
        ) : (
          <>
            <div className="min-h-[1.25em] whitespace-pre-wrap break-words leading-tight">
              {line.value === "" && !focused && <span className="text-paper-faint">Tap here to write</span>}
              {colouredText(line.value, line.marks)}
              {/* Keeps the height of the last line, also when it is empty. */}
              {"\u200b"}
            </div>
            <div className="mt-1 h-[3px] rounded-full bg-crest" />
          </>
        )}
      </div>
      <textarea
        ref={field}
        rows={1}
        aria-label={label}
        tabIndex={visible ? undefined : -1}
        value={value}
        onChange={onChange}
        onClick={onTap}
        onCompositionStart={() => {
          openWord.current = true;
        }}
        onCompositionEnd={() => {
          openWord.current = false;
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          // The keyboard of a phone has no names for its letters, so only this key counts here.
          if (event.key !== "Enter" || event.nativeEvent.isComposing || event.ctrlKey) return;
          event.preventDefault();
          if (!event.repeat) onEnter();
        }}
        className={cx(
          "absolute inset-0 h-full w-full select-text resize-none overflow-hidden bg-transparent outline-none",
          !visible && "pointer-events-none",
          line.kind === "words" || !visible
            ? // An iPhone zooms in on letters under 16 px.
              "whitespace-pre text-base opacity-0"
            : cx(
                "whitespace-pre-wrap break-words leading-tight text-transparent",
                closed ? "caret-transparent" : "caret-crest",
              ),
        )}
        // Not "next": Android would look for another field, and send no Enter.
        enterKeyHint="go"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        data-gramm="false"
        data-1p-ignore
        data-lpignore="true"
      />
    </div>
  );
}

const isSelected = (field: HTMLTextAreaElement, { start, end }: Range) =>
  field.selectionStart === start && field.selectionEnd === end;

function select(field: HTMLTextAreaElement, range: Range) {
  if (!isSelected(field, range)) field.setSelectionRange(range.start, range.end);
}

/** A page cannot say "this word is ready" to a keyboard. But a new text ends it, also when it is the same one. */
function closeWord(field: HTMLTextAreaElement) {
  const { value } = field;
  field.value = "";
  field.value = value;
}

/** A very long line does not fit on a small screen, so it scrolls to the word with the cursor. */
export function showCurrentWord(inside: Element) {
  const scroller = inside.closest<HTMLElement>("[data-line]");
  const word = scroller?.querySelector("[data-current]")?.getBoundingClientRect();
  if (!scroller || !word || scroller.scrollHeight <= scroller.clientHeight) return;
  const { top, bottom } = scroller.getBoundingClientRect();
  if (word.top < top) scroller.scrollTop += word.top - top;
  else if (word.bottom > bottom) scroller.scrollTop += word.bottom - bottom;
}

function Words({
  ref,
  line,
  range,
  cursor,
  focused,
}: {
  ref: Ref<HTMLDivElement>;
  line: WordsLine;
  range: Range;
  /** null when the step is done. */
  cursor: Place | null;
  focused: boolean;
}) {
  const { answer, values, marks, showWords, letters } = line;
  return (
    <div ref={ref} className="flex flex-wrap items-end justify-center gap-x-[0.35em] gap-y-1 leading-[1.2]">
      {answer.map((word, index) => {
        const value = values[index] ?? "";
        const mark = marks[index];
        const current = cursor?.word === index && mark !== true;
        const start = positionOf(values, { word: index, at: 0 });
        const isChosen = current && value !== "" && range.start <= start && range.end >= start + value.length;
        return (
          <span key={index} data-word={index} data-current={current || undefined} className="relative inline-flex flex-col">
            {showWords && (
              <span className={cx("whitespace-pre", current ? "text-paper" : "text-paper-faint")}>
                {word.before}
                {word.text}
                {word.after}
              </span>
            )}
            <span className="inline-flex items-baseline text-paper-faint">
              {!showWords && word.before}
              <span className="relative inline-grid min-w-[0.8em]">
                {/* The place is at least as wide as its word. */}
                <span className="invisible col-start-1 row-start-1 whitespace-pre pr-0.5">{word.text}</span>
                <span
                  data-letters
                  className={cx(
                    "col-start-1 row-start-1 justify-self-start whitespace-pre rounded-sm",
                    isChosen && (mark === false ? "bg-bad/25 text-paper" : "bg-nib/45 text-paper"),
                    !isChosen && value && (mark === true ? "text-good" : mark === false ? "text-bad" : "text-paper"),
                  )}
                >
                  {value || letters?.[index]}
                </span>
                {current && focused && range.start === range.end && (
                  <span className="pointer-events-none absolute left-0 top-0 whitespace-pre">
                    <span className="invisible">{value.slice(0, cursor.at)}</span>
                    {/* A new one after every letter, so it does not blink while the learner types. */}
                    <span key={cursor.at} className="absolute -ml-px mt-[0.1em] h-[1em] w-0.5 animate-caret rounded-full bg-crest" />
                  </span>
                )}
              </span>
              {/* A learner can type the full stop too. */}
              {!showWords && !value.endsWith(word.after) && word.after}
            </span>
            {/* Both kinds of line have the same height, so nothing moves. */}
            <span className="block h-[5px]">
              {mark === false ? (
                <span className="wavy-line block" />
              ) : (
                <span
                  className={cx(
                    "block h-[3px] rounded-full",
                    mark === true ? "bg-good/60" : current ? "bg-crest" : value ? "bg-paper-faint" : "bg-line",
                  )}
                />
              )}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** How far from a word a finger can be and still mean it. */
const NEAR = 24;

function wordUnder(box: HTMLElement, x: number, y: number): number | null {
  let best: { word: number; far: number } | null = null;
  for (const place of box.querySelectorAll<HTMLElement>("[data-word]")) {
    const { left, right, top, bottom } = place.getBoundingClientRect();
    const far = Math.max(left - x, x - right, 0) + Math.max(top - y, y - bottom, 0);
    if (far <= NEAR && (!best || far < best.far)) best = { word: Number(place.dataset.word), far };
  }
  return best?.word ?? null;
}

/** After how many letters of the word the finger is. */
function letterUnder(box: HTMLElement, word: number, x: number): number {
  const place = box.querySelector(`[data-word="${word}"]`)!;
  const text = place.querySelector("[data-letters]")!.firstChild as Text;
  const letter = document.createRange();
  for (let i = 0; i < text.length; i++) {
    letter.setStart(text, i);
    letter.setEnd(text, i + 1);
    const { left, width } = letter.getBoundingClientRect();
    if (x < left + width / 2) return i;
  }
  return text.length;
}
