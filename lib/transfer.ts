/**
 * Reads saved data that may be old, damaged or edited by hand. Good parts are
 * kept, and parts that do not fit are left out, so the app never breaks on them.
 */
import { splitWords } from "./answer";
import { APP_NAME, STORAGE_PREFIX } from "./app";
import { isDayKey } from "./day";
import { cleanExercises, type Exercises } from "./exercises";
import {
  EMPTY_PROGRESS,
  RATINGS,
  unfinishedKey,
  type Activity,
  type MissedWord,
  type ModeProgress,
  type Progress,
  type Rating,
  type SessionRecord,
  type Unfinished,
  type WritingEntry,
} from "./progress";
import { addLines, type LevelProgress, type MovieProgress, type OpenRound } from "./movie-progress";
import { partRound, partsOf, type Movie, type Movies, type Part, type Round, type VideoFile } from "./movies";
import { INTERVALS, type ReviewCard } from "./review";
import { mostPoints, POINTS, type ItemResult, type Outcome } from "./scoring";
import { DEFAULT_SETTINGS, MOTION, RATE, REPEATS, type Settings } from "./settings";
import type { MovieLine } from "./subtitles";
import { MODES, MOVIE_MODES, PRACTICE_MODES, type DayKey, type Mode, type PracticeMode } from "./types";

type Raw = Record<string, unknown>;

/*
 * The first version had other names for the three levels, and 8 steps in every
 * lesson. Old data and old export files still work.
 */
const OLD_NAMES: Record<string, PracticeMode> = { easy: "level-1", medium: "level-2", hard: "level-3" };
const newName = (mode: unknown) => (typeof mode === "string" && OLD_NAMES[mode]) || mode;
const OLD_MOST = mostPoints(8);

const isObject = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;
/** A number that can be a count, a time or a score. */
const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const isWhole = (value: unknown): value is number => isCount(value) && Number.isInteger(value);
const isOneOf = <T,>(list: readonly T[], value: unknown): value is T =>
  (list as readonly unknown[]).includes(value);

function list<T>(value: unknown, clean: (raw: unknown) => T | null): T[] {
  return Array.isArray(value) ? value.map(clean).filter((entry) => entry !== null) : [];
}

function record<T>(value: unknown, clean: (raw: unknown, key: string) => T | null): Record<string, T> {
  if (!isObject(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .map(([key, raw]) => [key, clean(raw, key)] as const)
      .filter((entry): entry is readonly [string, T] => entry[1] !== null),
  );
}

function cleanResult(raw: unknown): ItemResult | null {
  if (!isObject(raw) || !isText(raw.itemId) || !isText(raw.outcome) || !Object.hasOwn(POINTS, raw.outcome)) return null;
  const { words, wordsRight, chars, typingMs } = raw;
  if (![words, wordsRight, chars, typingMs].every(isCount)) return null;
  return {
    itemId: raw.itemId,
    outcome: raw.outcome as Outcome,
    words: words as number,
    wordsRight: wordsRight as number,
    chars: chars as number,
    typingMs: typingMs as number,
    missed: list(raw.missed, (word) => (isText(word) ? word : null)),
  };
}

function cleanSession(raw: unknown): SessionRecord | null {
  const mode = isObject(raw) && newName(raw.mode);
  if (!isObject(raw) || !isDayKey(raw.day) || !isOneOf(PRACTICE_MODES, mode)) return null;
  if (!isOneOf(["lesson", "review", "movie"] as const, raw.kind)) return null;
  const { at, items, score, words, wordsRight, chars, typingMs } = raw;
  const numbers = { at, items, score, words, wordsRight, chars, typingMs };
  if (!Object.values(numbers).every(isCount)) return null;
  return {
    ...(numbers as Record<keyof typeof numbers, number>),
    day: raw.day,
    kind: raw.kind,
    mode,
    lessonId: isText(raw.lessonId) ? raw.lessonId : null,
  };
}

function cleanModes(raw: unknown): Partial<Record<Mode, ModeProgress>> | null {
  if (!isObject(raw)) return null;
  const modes: Partial<Record<Mode, ModeProgress>> = {};
  for (const [name, value] of Object.entries(raw)) {
    const mode = newName(name);
    if (!isOneOf(MODES, mode) || !isObject(value) || !isDayKey(value.lastOn)) continue;
    const { times, best, most = mode === "write" ? 0 : OLD_MOST, accuracy } = value;
    if (!isCount(times) || times < 1 || !isCount(best) || !isCount(most) || !isCount(accuracy)) continue;
    modes[mode] = { times, best, most, accuracy: Math.min(100, accuracy), lastOn: value.lastOn };
  }
  return Object.keys(modes).length > 0 ? modes : null;
}

function cleanCard(raw: unknown, itemId: string): ReviewCard | null {
  if (!isObject(raw) || !isDayKey(raw.addedOn)) return null;
  if (raw.due !== null && !isDayKey(raw.due)) return null;
  if (!isCount(raw.step) || !Number.isInteger(raw.step) || raw.step >= INTERVALS.length) return null;
  const { due, step, addedOn } = raw as Raw & { due: DayKey | null; step: number };
  return { itemId, step, due, addedOn: addedOn as DayKey, mistake: raw.mistake === true, saved: raw.saved === true };
}

function cleanMissed(raw: unknown): MissedWord | null {
  if (!isObject(raw) || !isText(raw.word) || !isCount(raw.count) || !isDayKey(raw.lastOn)) return null;
  return { word: raw.word, count: raw.count, lastOn: raw.lastOn };
}

function cleanWriting(raw: unknown): WritingEntry | null {
  if (!isObject(raw) || !isCount(raw.at)) return null;
  if (raw.rating !== null && !isOneOf(RATINGS, raw.rating)) return null;
  const { id, lessonId, lessonTitle, expression, sentence, model } = raw;
  const texts = { id, lessonId, lessonTitle, expression, sentence, model };
  if (!Object.values(texts).every(isText)) return null;
  return { ...(texts as Record<keyof typeof texts, string>), at: raw.at, rating: raw.rating as Rating | null };
}

function cleanUnfinished(raw: unknown): Unfinished | null {
  const mode = isObject(raw) && newName(raw.mode);
  if (!isObject(raw) || !isText(raw.lessonId) || !isOneOf(PRACTICE_MODES, mode)) return null;
  if (!isCount(raw.ms) || !isCount(raw.at)) return null;
  const results = list(raw.results, cleanResult);
  if (!Array.isArray(raw.results) || results.length !== raw.results.length) return null;
  return { lessonId: raw.lessonId, mode, results, ms: raw.ms, at: raw.at };
}

export function cleanProgress(raw: unknown): Progress {
  if (!isObject(raw)) return EMPTY_PROGRESS;
  return {
    modes: record(raw.modes, cleanModes),
    learned: record(raw.learned, (day) => (isDayKey(day) ? day : null)),
    sessions: list(raw.sessions, cleanSession),
    activity: record<Activity>(raw.activity, (value, day) =>
      isDayKey(day) && isObject(value) && isCount(value.ms) && isCount(value.items)
        ? { ms: value.ms, items: value.items }
        : null,
    ),
    missed: record(raw.missed, cleanMissed),
    cards: record(raw.cards, cleanCard),
    writings: list(raw.writings, cleanWriting),
    unfinished: Object.fromEntries(
      Object.values(record(raw.unfinished, cleanUnfinished)).map((round) => [
        unfinishedKey(round.lessonId, round.mode),
        round,
      ]),
    ),
    lastLesson: isText(raw.lastLesson) ? raw.lastLesson : null,
  };
}

/** The first version read everything once, but nobody chose that: it was the default. */
export function upgradeSettings(raw: unknown): unknown {
  return isObject(raw) && raw.repeats === 1 ? { ...raw, repeats: DEFAULT_SETTINGS.repeats } : raw;
}

export function cleanSettings(raw: unknown): Settings {
  const value = isObject(raw) ? raw : {};
  const reviewMode = newName(value.reviewMode);
  const keep = <T,>(good: boolean, chosen: unknown, normal: T) => (good ? (chosen as T) : normal);
  const d = DEFAULT_SETTINGS;
  return {
    voice: keep<string | null>(isText(value.voice), value.voice, d.voice),
    rate: isCount(value.rate) ? Math.min(RATE.max, Math.max(RATE.min, value.rate)) : d.rate,
    repeats: keep(isOneOf(REPEATS, value.repeats), value.repeats, d.repeats),
    sounds: keep(typeof value.sounds === "boolean", value.sounds, d.sounds),
    motion: keep(isOneOf(MOTION, value.motion), value.motion, d.motion),
    reviewMode: keep<PracticeMode>(isOneOf(PRACTICE_MODES, reviewMode), reviewMode, d.reviewMode),
  };
}

function cleanLine(raw: unknown): MovieLine | null {
  if (!isObject(raw) || !isCount(raw.start) || !isCount(raw.end) || raw.end <= raw.start) return null;
  // A line without words could never be typed.
  if (!isText(raw.text) || splitWords(raw.text).length === 0) return null;
  return { start: raw.start, end: raw.end, text: raw.text };
}

function cleanMovie(raw: unknown): Movie | null {
  if (!isObject(raw) || !isText(raw.id) || !isText(raw.title) || !Array.isArray(raw.lines)) return null;
  const lines = list(raw.lines, cleanLine);
  // Progress is saved by the number of a line, so a movie with a missing line is no use.
  if (lines.length === 0 || lines.length !== raw.lines.length) return null;
  const { file } = raw;
  return {
    id: raw.id,
    title: raw.title,
    lines,
    shift: typeof raw.shift === "number" && Number.isFinite(raw.shift) ? raw.shift : 0,
    file: isObject(file) && isText(file.name) && isCount(file.size) ? ({ name: file.name, size: file.size } satisfies VideoFile) : null,
  };
}

export function cleanMovies(raw: unknown): Movie[] {
  const ids = new Set<string>();
  return list(raw, cleanMovie).filter(({ id }) => !ids.has(id) && ids.add(id));
}

function cleanPart(raw: unknown): Part | null {
  if (!isObject(raw) || !isWhole(raw.from) || !isWhole(raw.to) || raw.to <= raw.from) return null;
  return { from: raw.from, to: raw.to };
}

function cleanRound(raw: unknown): Round | null {
  const lines = cleanPart(raw);
  if (!isObject(raw) || !lines) return null;
  const { start, stop, length, part } = raw;
  if (!isCount(start) || !isCount(stop) || !isCount(length) || length === 0) return null;
  return { ...lines, start, stop, length, part: isWhole(part) ? part : null };
}

function cleanOpen(raw: unknown, round: Round | null): OpenRound | null {
  if (!isObject(raw) || !round || !isCount(raw.ms) || !isCount(raw.at)) return null;
  const results = list(raw.results, cleanResult);
  if (!Array.isArray(raw.results) || results.length !== raw.results.length) return null;
  return { ...round, results, ms: raw.ms, at: raw.at };
}

/**
 * The first version of the movies saved the numbers of finished parts, and every part that was
 * left in the middle. Only the number of lines says which part is the last, longer one.
 */
function upgradeLevel(raw: Raw, movie: Movie): LevelProgress {
  const parts = partsOf(movie.lines.length);
  const finished = list(raw.finished, (part) => (isWhole(part) && part < parts.length ? parts[part] : null));
  const open = Object.values(
    record(raw.open, (value, part) => (parts[Number(part)] ? cleanOpen(value, partRound(movie, Number(part))) : null)),
  ).filter(({ results }) => results.length > 0);
  const started = open.map(({ from, results }) => ({ from, to: from + results.length }));
  return {
    lines: [...finished, ...started].reduce<Part[]>(addLines, []),
    open: open.sort((a, b) => b.at - a.at)[0] ?? null,
    ended: 0,
  };
}

function cleanLevel(raw: unknown, movie: Movie | undefined): LevelProgress | null {
  if (!isObject(raw)) return null;
  if (!Array.isArray(raw.lines)) return movie ? upgradeLevel(raw, movie) : null;
  return {
    lines: list(raw.lines, cleanPart).reduce<Part[]>(addLines, []),
    open: cleanOpen(raw.open, cleanRound(raw.open)),
    ended: isWhole(raw.ended) ? raw.ended : 0,
  };
}

/** Old progress needs its movie, so the movies come first. */
export function cleanMovieProgress(raw: unknown, movies: Movies): MovieProgress {
  return record(raw, (value, id) => {
    const movie = movies.find((one) => one.id === id);
    const levels = record(value, (level, mode) => (isOneOf(MOVIE_MODES, mode) ? cleanLevel(level, movie) : null));
    return Object.keys(levels).length > 0 ? levels : null;
  });
}

/** 1 had no exercises, 2 had no movies, and 3 had finished parts in place of finished lines. */
const BACKUP_VERSION = 4;

/** Everything that is saved in the browser. */
export interface SavedData {
  progress: Progress;
  settings: Settings;
  exercises: Exercises;
  movies: Movies;
  movieProgress: MovieProgress;
}

export interface Backup extends Pick<SavedData, "progress" | "settings"> {
  exportedAt: string;
  /** null in files of the first version, which had no exercises. */
  exercises: Exercises | null;
  /** null in files from before the movies. Both are there, or both are null. */
  movies: Movies | null;
  movieProgress: MovieProgress | null;
}

export function makeBackup(data: SavedData, now: Date): string {
  const { progress, settings, exercises, movies, movieProgress } = data;
  // In one row: with spaces, the lines of the movies could be too large for the online save.
  return JSON.stringify({
    app: STORAGE_PREFIX, version: BACKUP_VERSION, exportedAt: now.toISOString(),
    settings, progress, exercises, movies, movieProgress,
  });
}

export function readBackup(text: string): { backup: Backup } | { problem: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { problem: "This file is not valid JSON. Choose the file that you exported here." };
  }
  if (!isObject(raw) || raw.app !== STORAGE_PREFIX || !isObject(raw.progress)) {
    return {
      problem:
        isObject(raw) && Array.isArray(raw.items)
          ? "This file is an exercise, not your progress. Open it on the Import exercise page."
          : `This is not a ${APP_NAME} progress file.`,
    };
  }
  if (!isOneOf([1, 2, 3, BACKUP_VERSION], raw.version)) {
    return { problem: `This file comes from a newer version of ${APP_NAME}.` };
  }
  const movies = Array.isArray(raw.movies) ? cleanMovies(raw.movies) : null;
  return {
    backup: {
      exportedAt: isText(raw.exportedAt) ? raw.exportedAt : "",
      progress: cleanProgress(raw.progress),
      settings: cleanSettings(raw.version === 1 ? upgradeSettings(raw.settings) : raw.settings),
      exercises: raw.version === 1 ? null : cleanExercises(raw.exercises),
      movies,
      movieProgress: movies && cleanMovieProgress(raw.movieProgress, movies),
    },
  };
}
