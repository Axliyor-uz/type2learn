/**
 * The rules of a practice round, as a reducer. The screen only draws this
 * state and sends actions, so the whole game can be tested without a browser.
 */
import {
  checkText,
  checkWords,
  isFullHint,
  nextWord,
  moveMarks,
  splitWords,
  type TextCheck,
  type TextMarks,
  type Word,
} from "./answer";
import { rulesFor } from "./modes";
import { combo, outcomeOf, type ItemResult } from "./scoring";
import type { PracticeMode, Step } from "./types";

/** Longer pauses are for thinking, not typing, so they do not lower the speed. */
const LONGEST_PAUSE_MS = 3000;

export interface Hint {
  word: number;
  level: 1 | 2;
}

/** Everything about the step on the screen. */
interface Attempt {
  /** typing: not checked yet. fixing: checked and wrong. done: the card is open. */
  phase: "typing" | "fixing" | "done";
  /** Typed words, when there is one field per word. */
  words: string[];
  /** After a check: right, wrong, or null when it was changed since then. */
  marks: (boolean | null)[];
  /** Typed text, when there is one free text box. */
  text: string;
  /** After a check: which typed words are right, and where one is missing. */
  textMarks: TextMarks | null;
  hint: Hint | null;
  /** Words that needed a hint. */
  hinted: number[];
  mistakes: number;
  firstCheck: Pick<ItemResult, "wordsRight" | "missed"> | null;
  lastKeyAt: number | null;
  typingMs: number;
}

export interface PracticeState extends Attempt {
  mode: PracticeMode;
  hasVoice: boolean;
  steps: readonly Step[];
  index: number;
  finished: boolean;
  /** One result for each finished step. */
  results: ItemResult[];
}

export type PracticeAction =
  | { type: "typeWords"; from: number; values: string[]; now: number }
  | { type: "typeText"; text: string; now: number }
  | { type: "check"; now: number }
  /** `word` is the field with the cursor. Free text finds the word itself. */
  | { type: "hint"; word: number }
  | { type: "showAnswer" }
  | { type: "next" }
  | { type: "voice"; available: boolean };

function newAttempt(step: Step): Attempt {
  const count = splitWords(step.english).length;
  return {
    phase: "typing",
    words: Array<string>(count).fill(""),
    marks: Array<null>(count).fill(null),
    text: "",
    textMarks: null,
    hint: null,
    hinted: [],
    mistakes: 0,
    firstCheck: null,
    lastKeyAt: null,
    typingMs: 0,
  };
}

/** Starts a round, or continues one when there are results already. */
export function startPractice(
  mode: PracticeMode,
  steps: readonly Step[],
  results: readonly ItemResult[] = [],
): PracticeState {
  const index = Math.min(results.length, steps.length - 1);
  return {
    mode,
    hasVoice: true,
    steps,
    index,
    finished: false,
    results: results.slice(0, index),
    ...newAttempt(steps[index]),
  };
}

export function currentStep(state: PracticeState): Step {
  return state.steps[state.index];
}

/** The combo to show. It drops at the moment of the mistake, not later. */
export function currentCombo(state: PracticeState): number {
  return state.mistakes > 0 ? 0 : combo(state.results);
}

export function acceptedAnswers(state: PracticeState): string[] {
  const { english, accepted } = currentStep(state);
  return rulesFor(state.mode, state.hasVoice).otherAnswers ? [english, ...accepted] : [english];
}

/** Another correct answer than the one on the card, or null. */
export function otherAnswer(state: PracticeState): string | null {
  if (usesWords(state) || state.phase !== "done" || state.results.at(-1)?.outcome === "shown") return null;
  return checkText(state.text, [currentStep(state).english]).correct ? null : state.text.trim();
}

/** The word that a hint is for, with its text. */
export function hintedWord(state: PracticeState): { word: Word; level: 1 | 2 } | null {
  if (!state.hint) return null;
  const answer = usesWords(state)
    ? currentStep(state).english
    : checkCurrentText(state).answer;
  const word = splitWords(answer)[state.hint.word];
  return word ? { word, level: state.hint.level } : null;
}

export function practiceReducer(state: PracticeState, action: PracticeAction): PracticeState {
  if (state.finished) return state;
  if (action.type === "next") return state.phase === "done" ? goToNext(state) : state;
  if (action.type === "voice") {
    return state.hasVoice === action.available ? state : { ...state, hasVoice: action.available };
  }
  if (state.phase === "done") return state;

  switch (action.type) {
    case "typeWords":
      return typeWords(state, action.from, action.values, action.now);
    case "typeText":
      return typeText(state, action.text, action.now);
    case "check":
      return usesWords(state) ? checkFields(state, action.now) : checkBox(state, action.now);
    case "hint":
      return addHint(state, action.word);
    case "showAnswer":
      return finishStep(state, { answer: currentStep(state).english, shown: true });
  }
}

function usesWords(state: PracticeState): boolean {
  return rulesFor(state.mode, state.hasVoice).input === "words";
}

function addKeyTime<S extends PracticeState>(state: S, now: number): S {
  const pause = state.lastKeyAt === null ? 0 : Math.max(0, now - state.lastKeyAt);
  return {
    ...state,
    lastKeyAt: now,
    typingMs: state.typingMs + Math.min(pause, LONGEST_PAUSE_MS),
  };
}

function typeWords(state: PracticeState, from: number, values: string[], now: number) {
  const words = [...state.words];
  const marks = [...state.marks];
  values.forEach((value, offset) => {
    const i = from + offset;
    if (i >= words.length || words[i] === value) return;
    words[i] = value;
    marks[i] = null;
  });
  // A hint goes away when its word is right.
  const hint = state.hint;
  const answer = splitWords(currentStep(state).english);
  const helped = hint !== null && checkWords(words, answer)[hint.word];
  return { ...addKeyTime(state, now), words, marks, hint: helped ? null : hint };
}

function typeText(state: PracticeState, text: string, now: number): PracticeState {
  return {
    ...addKeyTime(state, now),
    text,
    textMarks: state.textMarks && moveMarks(state.textMarks, state.text, text),
    hint: keepHint(state, text),
  };
}

function checkFields(state: PracticeState, now: number): PracticeState {
  // Enter on empty fields is an accident, not an answer.
  if (state.words.every((word) => word.trim() === "")) return state;
  const answer = splitWords(currentStep(state).english);
  const right = checkWords(state.words, answer);
  return afterCheck(addKeyTime(state, now), {
    correct: right.every(Boolean),
    answer: currentStep(state).english,
    right,
    extra: 0,
    changes: { marks: right },
  });
}

function checkCurrentText(state: PracticeState): TextCheck {
  return checkText(state.text, acceptedAnswers(state), {
    contractions: rulesFor(state.mode, state.hasVoice).otherAnswers,
  });
}

function checkBox(state: PracticeState, now: number): PracticeState {
  const check = checkCurrentText(state);
  if (check.words.length === 0) return state;
  const wrongTyped = check.words.filter((word) => !word.ok).length;
  const wrongAnswer = check.found.filter((found) => !found).length;
  return afterCheck(addKeyTime(state, now), {
    correct: check.correct,
    answer: check.answer,
    right: check.found,
    extra: Math.max(0, wrongTyped - (wrongAnswer - check.missing)),
    changes: { textMarks: { words: check.words, gaps: check.gaps } },
  });
}

function afterCheck(
  state: PracticeState,
  check: {
    correct: boolean;
    answer: string;
    right: boolean[];
    /** Typed words that belong nowhere. They lower the accuracy too. */
    extra: number;
    changes: Partial<PracticeState>;
  },
): PracticeState {
  const labels = wordLabels(check.answer, currentStep(state).kind);
  const known = check.right.map((ok, i) => ok && !state.hinted.includes(i));
  const next: PracticeState = {
    ...state,
    ...check.changes,
    lastKeyAt: null,
    firstCheck: state.firstCheck ?? {
      wordsRight: Math.max(0, known.filter(Boolean).length - check.extra),
      missed: labels.filter((_, i) => !known[i]),
    },
  };
  return check.correct
    ? finishStep(next, { answer: check.answer, shown: false })
    : { ...next, phase: "fixing", mistakes: state.mistakes + 1, hint: null };
}

/** Words as they should look in a list: "On weekdays…" gives "on", "weekdays". */
function wordLabels(answer: string, kind: Step["kind"]): string[] {
  return splitWords(answer).map(({ text }, i) =>
    kind === "word" || i > 0 || /^I(?!\p{L})/u.test(text) ? text : text[0].toLowerCase() + text.slice(1),
  );
}

function finishStep(state: PracticeState, end: { answer: string; shown: boolean }): PracticeState {
  const result: ItemResult = {
    itemId: currentStep(state).id,
    outcome: outcomeOf({
      mistakes: state.mistakes,
      hintUsed: state.hinted.length > 0,
      answerShown: end.shown,
    }),
    words: splitWords(end.answer).length,
    wordsRight: state.firstCheck?.wordsRight ?? 0,
    missed: state.firstCheck?.missed ?? [],
    // An answer that was shown was not typed, so it says nothing about speed.
    chars: end.shown ? 0 : end.answer.length,
    typingMs: end.shown ? 0 : Math.round(state.typingMs),
  };
  return { ...state, phase: "done", hint: null, results: [...state.results, result] };
}

function addHint(state: PracticeState, field: number): PracticeState {
  let index = field;
  let words = splitWords(currentStep(state).english);
  if (!usesWords(state)) {
    const check = checkCurrentText(state);
    words = splitWords(check.answer);
    index = nextWord(check);
  }
  const word = words[index];
  if (!word) return state;
  const again = state.hint?.word === index;
  const level = again && !isFullHint(word.text, 1) ? 2 : 1;
  return {
    ...state,
    hint: { word: index, level },
    hinted: state.hinted.includes(index) ? state.hinted : [...state.hinted, index],
  };
}

/** A hint in free text goes away when its word is right. */
function keepHint(state: PracticeState, text: string): Hint | null {
  if (!state.hint) return null;
  const check = checkCurrentText({ ...state, text });
  return check.found[state.hint.word] ? null : state.hint;
}

function goToNext(state: PracticeState): PracticeState {
  const index = state.index + 1;
  if (index >= state.steps.length) return { ...state, finished: true };
  return { ...state, index, ...newAttempt(state.steps[index]) };
}
