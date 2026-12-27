/** How far the learner is in every movie. Pure functions. */
import {
  movieSteps, partRound, partsOf, readTimes, restOf, roundAfter, roundBetween,
  type Movie, type Part, type Round, type RoundTimes,
} from "./movies";
import type { ItemResult } from "./scoring";
import type { MovieMode } from "./types";

/**
 * The round that is not finished yet. After a reload, its line numbers count and not its
 * times, because the correction of the subtitles can be different then.
 */
export interface OpenRound extends Round {
  results: ItemResult[];
  ms: number;
  at: number;
}

export interface LevelProgress {
  /** Finished lines, as pieces: { from: 0, to: 20 } are the first 20 lines. In order, and never touching. */
  lines: Part[];
  open: OpenRound | null;
  /** The line after the place where the last round ended. */
  ended: number;
}

/** By movie id. */
export type MovieProgress = Record<string, Partial<Record<MovieMode, LevelProgress>>>;

export const EMPTY_LEVEL: LevelProgress = { lines: [], open: null, ended: 0 };

export interface LevelKey {
  movieId: string;
  mode: MovieMode;
}

/** Pieces that touch become one, so the list stays short. */
export function addLines(pieces: readonly Part[], { from, to }: Part): Part[] {
  const apart = pieces.filter((piece) => piece.to < from || piece.from > to);
  const touching = pieces.filter((piece) => !apart.includes(piece));
  const all = {
    from: Math.min(from, ...touching.map((piece) => piece.from)),
    to: Math.max(to, ...touching.map((piece) => piece.to)),
  };
  return [...apart, all].sort((a, b) => a.from - b.from);
}

/** The first line from `from` on that is not finished. */
function firstLeft(pieces: readonly Part[], from: number, count: number): number | null {
  const line = pieces.reduce((next, piece) => (piece.from <= next && next < piece.to ? piece.to : next), from);
  return line < count ? line : null;
}

function changeLevel(
  progress: MovieProgress,
  { movieId, mode }: LevelKey,
  change: (level: LevelProgress) => Partial<LevelProgress>,
): MovieProgress {
  const level = progress[movieId]?.[mode] ?? EMPTY_LEVEL;
  return { ...progress, [movieId]: { ...progress[movieId], [mode]: { ...level, ...change(level) } } };
}

/** With the Start button. The round that was open before ends, and its finished lines stay. */
export function startRound(progress: MovieProgress, key: LevelKey, round: Round, at: number): MovieProgress {
  return changeLevel(progress, key, () => ({ open: { ...round, results: [], ms: 0, at } }));
}

/** After every line. With the last line, the round is over. */
export function recordLine(
  progress: MovieProgress,
  key: LevelKey,
  round: Round,
  { results, ms, at }: Pick<OpenRound, "results" | "ms" | "at">,
): MovieProgress {
  const next = round.from + results.length;
  if (next >= round.to) return endRound(progress, key, round, results.length);
  return changeLevel(progress, key, ({ lines }) => ({
    // All lines of the round, because one of them may not be saved when the browser was full.
    lines: addLines(lines, { from: round.from, to: next }),
    open: { ...round, results, ms, at },
  }));
}

/** The end of a round, also when only its first `done` lines are finished. */
export function endRound(progress: MovieProgress, key: LevelKey, round: Round, done: number): MovieProgress {
  const ended = round.from + done;
  return changeLevel(progress, key, ({ lines }) => ({
    lines: done > 0 ? addLines(lines, { from: round.from, to: ended }) : lines,
    open: null,
    ended,
  }));
}

export function removeMovieProgress(progress: MovieProgress, movieId: string): MovieProgress {
  const rest = { ...progress };
  delete rest[movieId];
  return rest;
}

/** The round to go on with, if it fits the lines of the movie. */
export function openRound(progress: MovieProgress, movie: Movie, mode: MovieMode): OpenRound | null {
  const open = progress[movie.id]?.[mode]?.open;
  if (!open || open.to > movie.lines.length || open.results.length >= open.to - open.from) return null;
  const steps = movieSteps(movie, { from: open.from, to: open.from + open.results.length });
  return open.results.every((result, i) => result.itemId === steps[i].id) ? open : null;
}

/** Are these the times of the open round? */
export function sameTimes(a: Pick<RoundTimes, "start" | "stop">, b: Pick<RoundTimes, "start" | "stop">): boolean {
  return a.start === b.start && a.stop === b.stop;
}

/** From the first line that is not finished to the end of its part. It looks first after the last round. */
export function nextPart(progress: MovieProgress, movie: Movie, mode: MovieMode): Round {
  const { lines, ended } = progress[movie.id]?.[mode] ?? EMPTY_LEVEL;
  const count = movie.lines.length;
  const line = firstLeft(lines, ended, count) ?? firstLeft(lines, 0, count);
  if (line === null) return partRound(movie, 0);
  return partRound(movie, partsOf(count).findIndex(({ to }) => line < to), line);
}

/** What the button of a level opens. */
export function nextRound(progress: MovieProgress, movie: Movie, mode: MovieMode): Round {
  return openRound(progress, movie, mode) ?? nextPart(progress, movie, mode);
}

/** The round of an address, with times or with the number of a part. The first part is 1 there. */
export function roundFor(
  progress: MovieProgress,
  movie: Movie,
  mode: MovieMode,
  params: Pick<URLSearchParams, "get">,
): Round {
  const times = readTimes(params);
  if (times) {
    const open = openRound(progress, movie, mode);
    const round = open && sameTimes(open, times) ? open : roundBetween(movie, times);
    if (round) return round;
  }
  const part = Math.floor(Number(params.get("part")));
  const parts = partsOf(movie.lines.length).length;
  return !times && part >= 1 ? partRound(movie, Math.min(part, parts) - 1) : nextRound(progress, movie, mode);
}

/** The best thing to do after a round, or null at the end of the movie. `end` is the end of the movie. */
export function afterRound(
  progress: MovieProgress,
  movie: Movie,
  mode: MovieMode,
  round: Round,
  { done, end }: { done: number; end: number },
): { label: "Next part" | "Go on"; round: Round } | null {
  if (done < round.to - round.from) return { label: "Go on", round: restOf(movie, round, done) };
  if (round.part === null) {
    const next = roundAfter(movie, round, end);
    return next && { label: "Go on", round: next };
  }
  const part = partsOf(movie.lines.length)[round.part];
  const left = firstLeft(progress[movie.id]?.[mode]?.lines ?? [], part.from, part.to);
  if (left !== null) return { label: "Go on", round: nextPart(progress, movie, mode) };
  return round.to < movie.lines.length ? { label: "Next part", round: partRound(movie, round.part + 1) } : null;
}

/** For the list of movies: how many lines are finished, and which share of the movie it is, from 0 to 1. */
export function levelStatus(progress: MovieProgress, movie: Movie, mode: MovieMode): { done: number; share: number } {
  const count = movie.lines.length;
  const lines = progress[movie.id]?.[mode]?.lines ?? [];
  const done = Math.min(count, lines.reduce((sum, { from, to }) => sum + to - from, 0));
  return { done, share: done / count };
}
