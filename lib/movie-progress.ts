/** How far the learner is in every movie. Pure functions. */
import { movieSteps, partsOf, type Movie, type Part } from "./movies";
import type { ItemResult } from "./scoring";
import type { MovieMode } from "./types";

/** A part that was left in the middle. */
export interface OpenPart {
  results: ItemResult[];
  ms: number;
  at: number;
}

export interface LevelProgress {
  /** Finished parts. The first part of a movie is 0. */
  finished: number[];
  open: Record<number, OpenPart>;
}

/** By movie id. */
export type MovieProgress = Record<string, Partial<Record<MovieMode, LevelProgress>>>;

export const EMPTY_LEVEL: LevelProgress = { finished: [], open: {} };

/** Which round it is. */
export interface PartRound {
  movieId: string;
  mode: MovieMode;
  part: number;
}

function changeLevel(
  progress: MovieProgress,
  { movieId, mode, part }: PartRound,
  change: (level: LevelProgress) => Partial<LevelProgress>,
): MovieProgress {
  const before = progress[movieId]?.[mode] ?? EMPTY_LEVEL;
  const open = { ...before.open };
  delete open[part];
  const level = { ...before, open, ...change({ ...before, open }) };
  return { ...progress, [movieId]: { ...progress[movieId], [mode]: level } };
}

/** After every line. With the last line, the part is finished. */
export function recordLine(
  progress: MovieProgress,
  round: PartRound & OpenPart & { /** Lines in the part. */ count: number },
): MovieProgress {
  const { part, count, results, ms, at } = round;
  return changeLevel(progress, round, ({ finished, open }) =>
    results.length < count
      ? { open: { ...open, [part]: { results, ms, at } } }
      : { finished: [...new Set([...finished, part])].sort((a, b) => a - b) },
  );
}

/** Forgets the lines of an open part, to start it again. */
export function clearPart(progress: MovieProgress, round: PartRound): MovieProgress {
  return changeLevel(progress, round, () => ({}));
}

export function removeMovieProgress(progress: MovieProgress, movieId: string): MovieProgress {
  const rest = { ...progress };
  delete rest[movieId];
  return rest;
}

/** The lines that are done, if the part was left in the middle and still has the same lines. */
export function openPart(progress: MovieProgress, movie: Movie, mode: MovieMode, part: number, place: Part): OpenPart | null {
  const open = progress[movie.id]?.[mode]?.open[part];
  if (!open || open.results.length === 0 || open.results.length >= place.to - place.from) return null;
  const steps = movieSteps(movie, place);
  return open.results.every((result, i) => result.itemId === steps[i].id) ? open : null;
}

/** For the list of movies. */
export interface LevelStatus {
  parts: number;
  finished: number;
  /** The part to go on with: an open one, or the first new one. */
  next: number;
  /** Finished lines, as a share of all the lines, from 0 to 1. */
  share: number;
}

export function levelStatus(progress: MovieProgress, movie: Movie, mode: MovieMode): LevelStatus {
  const parts = partsOf(movie.lines.length).map((place, i) => ({
    i,
    count: place.to - place.from,
    finished: progress[movie.id]?.[mode]?.finished.includes(i) ?? false,
    open: openPart(progress, movie, mode, i, place),
  }));
  const last = parts.filter(({ open }) => open).sort((a, b) => b.open!.at - a.open!.at)[0];
  const lines = parts.reduce((sum, part) => sum + (part.finished ? part.count : (part.open?.results.length ?? 0)), 0);
  return {
    parts: parts.length,
    finished: parts.filter(({ finished }) => finished).length,
    next: (last ?? parts.find(({ finished }) => !finished) ?? parts[0]).i,
    share: lines / movie.lines.length,
  };
}
