/** Everything the app remembers, and how it changes. Pure functions. */
import { normalizeWord } from "./answer";
import { addMistake, reviewCard, saveCard, unsaveCard, type ReviewCard } from "./review";
import { accuracy, addTotals, isMistake, mostPoints, totalScore, type ItemResult, type Totals } from "./scoring";
import { MODES, type DayKey, type Lesson, type LessonPage, type Mode, type PracticeMode, type Step } from "./types";

export interface ModeProgress {
  times: number;
  /** The best score, and the most points this lesson can give. Zero for Write mode. */
  best: number;
  most: number;
  /** The best accuracy in percent. */
  accuracy: number;
  lastOn: DayKey;
}

/** One finished lesson, review or part of a movie. */
export interface SessionRecord extends Totals {
  at: number;
  day: DayKey;
  kind: "lesson" | "review" | "movie";
  /** For a movie, the id of the movie. */
  lessonId: string | null;
  mode: PracticeMode;
  /** Finished steps. */
  items: number;
  score: number;
}

export interface Activity {
  ms: number;
  items: number;
}

export interface MissedWord {
  word: string;
  count: number;
  lastOn: DayKey;
}

export const RATINGS = [1, 2, 3] as const;
export type Rating = (typeof RATINGS)[number];

export interface WritingEntry {
  id: string;
  at: number;
  lessonId: string;
  lessonTitle: string;
  expression: string;
  sentence: string;
  model: string;
  /** null when the learner went on without rating it. */
  rating: Rating | null;
}

/** A lesson that was left in the middle. */
export interface Unfinished {
  lessonId: string;
  mode: PracticeMode;
  results: ItemResult[];
  ms: number;
  at: number;
}

export interface Progress {
  /** Finished modes for each lesson id. */
  modes: Record<string, Partial<Record<Mode, ModeProgress>>>;
  /** The day when Learn was finished, for each lesson id. */
  learned: Record<string, DayKey>;
  sessions: SessionRecord[];
  activity: Record<DayKey, Activity>;
  missed: Record<string, MissedWord>;
  /** Review cards by step id. */
  cards: Record<string, ReviewCard>;
  writings: WritingEntry[];
  /** By "<lesson id>/<mode>". */
  unfinished: Record<string, Unfinished>;
  lastLesson: string | null;
}

export const EMPTY_PROGRESS: Progress = {
  modes: {},
  learned: {},
  sessions: [],
  activity: {},
  missed: {},
  cards: {},
  writings: [],
  unfinished: {},
  lastLesson: null,
};

const MOST_SESSIONS = 2000;

/** "mistakes" is the extra round after a lesson. It never changes best scores. */
export type RoundKind = "lesson" | "review" | "mistakes" | "movie";

export function unfinishedKey(lessonId: string, mode: PracticeMode): string {
  return `${lessonId}/${mode}`;
}

function addActivity(progress: Progress, today: DayKey, ms: number, items: number) {
  const day = progress.activity[today] ?? { ms: 0, items: 0 };
  return {
    ...progress.activity,
    [today]: { ms: day.ms + Math.max(0, Math.round(ms)), items: day.items + items },
  };
}

/** After every step, so nothing is lost when a lesson is left in the middle. */
export function recordAnswer(
  progress: Progress,
  { result, kind, today, ms }: { result: ItemResult; kind: RoundKind; today: DayKey; ms: number },
): Progress {
  const missed = { ...progress.missed };
  for (const word of result.missed) {
    const key = normalizeWord(word);
    missed[key] = { word, count: (missed[key]?.count ?? 0) + 1, lastOn: today };
  }

  const activity = addActivity(progress, today, ms, 1);
  // Review shows the Uzbek text, and a movie has none.
  if (kind === "movie") return { ...progress, missed, activity };

  const cards = { ...progress.cards };
  const card = cards[result.itemId];
  if (kind === "review" && card) {
    cards[result.itemId] = reviewCard(card, !isMistake(result), today);
  } else if (isMistake(result)) {
    cards[result.itemId] = addMistake(card, result.itemId, today);
  }

  return { ...progress, missed, cards, activity };
}

function updateMode(
  progress: Progress,
  lessonId: string,
  mode: Mode,
  round: { score: number; most: number; accuracy: number; today: DayKey },
) {
  const lesson = progress.modes[lessonId] ?? {};
  const before = lesson[mode];
  // Scores can only be compared when the lesson still has as many steps as before.
  const best = before?.most === round.most ? Math.max(before.best, round.score) : round.score;
  return {
    ...progress.modes,
    [lessonId]: {
      ...lesson,
      [mode]: {
        times: (before?.times ?? 0) + 1,
        best,
        most: round.most,
        accuracy: Math.max(before?.accuracy ?? 0, round.accuracy),
        lastOn: round.today,
      },
    },
  };
}

/** At the end of a lesson, a review or a part of a movie. */
export function recordSession(
  progress: Progress,
  round: {
    kind: SessionRecord["kind"];
    lessonId: string | null;
    mode: PracticeMode;
    results: readonly ItemResult[];
    at: number;
    today: DayKey;
  },
): Progress {
  const { kind, lessonId, mode, results, at, today } = round;
  const totals = addTotals(results);
  const score = totalScore(results);
  const session: SessionRecord = {
    ...totals, at, day: today, kind, lessonId, mode, items: results.length, score,
  };
  const next = { ...progress, sessions: [...progress.sessions, session].slice(-MOST_SESSIONS) };
  if (kind !== "lesson" || lessonId === null) return next;

  const unfinished = { ...progress.unfinished };
  delete unfinished[unfinishedKey(lessonId, mode)];
  return {
    ...next,
    unfinished,
    modes: updateMode(progress, lessonId, mode, {
      score,
      most: mostPoints(results.length),
      accuracy: accuracy(totals),
      today,
    }),
  };
}

export function recordUnfinished(progress: Progress, round: Unfinished): Progress {
  return {
    ...progress,
    unfinished: { ...progress.unfinished, [unfinishedKey(round.lessonId, round.mode)]: round },
  };
}

export function clearUnfinished(progress: Progress, lessonId: string, mode: PracticeMode): Progress {
  const unfinished = { ...progress.unfinished };
  delete unfinished[unfinishedKey(lessonId, mode)];
  return { ...progress, unfinished };
}

export function isSaved(progress: Progress, stepId: string): boolean {
  return progress.cards[stepId]?.saved ?? false;
}

export function toggleSaved(progress: Progress, stepId: string, today: DayKey): Progress {
  const cards = { ...progress.cards };
  const card = cards[stepId];
  const next = card?.saved ? unsaveCard(card) : saveCard(card, stepId, today);
  if (next) cards[stepId] = next;
  else delete cards[stepId];
  return { ...progress, cards };
}

/** Takes a step out of review completely. */
export function removeCard(progress: Progress, stepId: string): Progress {
  const cards = { ...progress.cards };
  delete cards[stepId];
  return { ...progress, cards };
}

export function restoreCard(progress: Progress, card: ReviewCard): Progress {
  return { ...progress, cards: { ...progress.cards, [card.itemId]: card } };
}

export function addWriting(
  progress: Progress,
  entry: WritingEntry,
  { today, ms }: { today: DayKey; ms: number },
): Progress {
  return {
    ...progress,
    writings: [...progress.writings, entry],
    activity: addActivity(progress, today, ms, 1),
  };
}

export function finishWriting(progress: Progress, lessonId: string, today: DayKey): Progress {
  return {
    ...progress,
    modes: updateMode(progress, lessonId, "write", { score: 0, most: 0, accuracy: 0, today }),
  };
}

export function editWriting(
  progress: Progress,
  id: string,
  changes: Partial<Pick<WritingEntry, "sentence" | "rating">>,
): Progress {
  return {
    ...progress,
    writings: progress.writings.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)),
  };
}

export function removeWriting(progress: Progress, id: string): Progress {
  return { ...progress, writings: progress.writings.filter((entry) => entry.id !== id) };
}

export function restoreWriting(progress: Progress, entry: WritingEntry): Progress {
  return { ...progress, writings: [...progress.writings, entry].sort((a, b) => a.at - b.at) };
}

/** Every step of every lesson, by id. */
export function stepsById(lessons: readonly Lesson[]): Map<string, Step> {
  return new Map(lessons.flatMap((lesson) => lesson.steps.map((step) => [step.id, step])));
}

/** Review cards whose step still exists. Lessons can be changed or removed. */
export function knownCards(
  progress: Progress,
  steps: { has(stepId: string): boolean },
): ReviewCard[] {
  return Object.values(progress.cards).filter((card) => steps.has(card.itemId));
}

export function finishedModes(progress: Progress, lessonId: string): Mode[] {
  return MODES.filter((mode) => progress.modes[lessonId]?.[mode]);
}

/** Learn is not practice: it gives no points, no review cards and no time, only this day. */
export function finishLearn(progress: Progress, lessonId: string, today: DayKey): Progress {
  return { ...progress, learned: { ...progress.learned, [lessonId]: today } };
}

/** An id can be a name that every object has, for example "constructor". */
export function isLearned(progress: Progress, lessonId: string): boolean {
  return Object.hasOwn(progress.learned, lessonId);
}

export interface Suggestion {
  lesson: Lesson;
  page: LessonPage;
  /** Steps that are finished already, when the lesson was left in the middle. */
  done: number;
  reason: "start" | "continue" | "next-mode" | "next-lesson" | "all-done";
}

/** The round that was left in the middle, if the lesson still has the same steps. */
export function openRound(progress: Progress, lesson: Lesson, mode: Mode): Unfinished | null {
  if (mode === "write") return null;
  const round = progress.unfinished[unfinishedKey(lesson.id, mode)];
  if (!round || round.results.length === 0 || round.results.length >= lesson.steps.length) return null;
  return round.results.every((result, i) => result.itemId === lesson.steps[i].id) ? round : null;
}

/** The next page of a lesson that has no open round. A lesson that is new starts with Learn. */
function nextPage(progress: Progress, { id }: Lesson): LessonPage | undefined {
  const isNew = !isLearned(progress, id) && finishedModes(progress, id).length === 0;
  return isNew ? "learn" : MODES.find((mode) => !progress.modes[id]?.[mode]);
}

/** Where a link to a lesson goes: to its open round or its next page. */
export function firstPage(progress: Progress, lesson: Lesson): LessonPage {
  return suggestNext(progress, [lesson]).page;
}

/**
 * What to do next. The last lesson comes first: its open round, then its next
 * page. After that open rounds of other lessons, and then the lessons after it.
 */
export function suggestNext(progress: Progress, lessons: readonly Lesson[]): Suggestion {
  const last = lessons.find((lesson) => lesson.id === progress.lastLesson);

  const continueOne = (list: readonly Lesson[]): Suggestion | undefined => {
    const open = list
      .flatMap((lesson) => MODES.map((mode) => ({ lesson, mode, round: openRound(progress, lesson, mode) })))
      .filter(({ round }) => round !== null)
      .sort((a, b) => b.round!.at - a.round!.at)[0];
    return open && { lesson: open.lesson, page: open.mode, done: open.round!.results.length, reason: "continue" };
  };

  if (last) {
    const open = continueOne([last]);
    if (open) return open;
    const page = nextPage(progress, last);
    const reason = finishedModes(progress, last.id).length > 0 ? "next-mode" : "start";
    if (page) return { lesson: last, page, done: 0, reason };
  }

  const open = continueOne(lessons);
  if (open) return open;
  const after = last ? lessons.indexOf(last) + 1 : 0;
  // The last lesson can be an exercise that is deleted now.
  const isNew = progress.lastLesson === null;
  for (const lesson of [...lessons.slice(after), ...lessons.slice(0, after)]) {
    const page = nextPage(progress, lesson);
    if (page) return { lesson, page, done: 0, reason: isNew ? "start" : "next-lesson" };
  }
  return { lesson: last ?? lessons[0], page: "level-3", done: 0, reason: "all-done" };
}
