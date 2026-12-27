/** The learner's movies: their lines, their parts, and when a movie has to wait. Pure functions. */
import type { MovieLine } from "./subtitles";
import type { MovieMode, Step } from "./types";

/** To know the file again. The file itself is never saved, and it never leaves the computer. */
export interface VideoFile {
  name: string;
  size: number;
}

export interface Movie {
  id: string;
  title: string;
  lines: readonly MovieLine[];
  /** Milliseconds to add to every time, when the subtitles are too early or too late. */
  shift: number;
  /** The file from the last time, or null when no file was opened yet. */
  file: VideoFile | null;
}

/** In the order of import. Every id is there only once. */
export type Movies = readonly Movie[];

/** An id that no movie had before, because progress is saved under it. */
export function newMovieId(now: number, movies: Movies): string {
  let number = now;
  const id = () => `movie-${number.toString(36)}`;
  while (movies.some((movie) => movie.id === id())) number++;
  return id();
}

/** "The.Big_Storm.mkv" gives "The Big Storm". */
export function titleFrom(fileName: string): string {
  const name = fileName.replace(/\.[a-z\d]{2,4}$/i, "");
  return name.replace(/[._\s]+/g, " ").trim();
}

export function addMovie(movies: Movies, movie: Movie): Movie[] {
  return [...movies, movie];
}

export function changeMovie(movies: Movies, id: string, changes: Partial<Pick<Movie, "title" | "shift" | "file">>): Movie[] {
  return movies.map((movie) => (movie.id === id ? { ...movie, ...changes } : movie));
}

export function removeMovie(movies: Movies, id: string): Movie[] {
  return movies.filter((movie) => movie.id !== id);
}

/** Undo after removeMovie. */
export function restoreMovie(movies: Movies, movie: Movie, place: number): Movie[] {
  return movies.some(({ id }) => id === movie.id) ? [...movies] : movies.toSpliced(place, 0, movie);
}

/** Is this the file from the last time? Many files are called movie.mp4, so the size counts too. */
export function isSameFile(before: VideoFile | null, now: VideoFile): boolean {
  return before === null || (before.name === now.name && before.size === now.size);
}

const LINES_IN_PART = 20;
/** Fewer lines than this are too short for a part of their own. */
const FEWEST_LINES = 5;

/** One round of a movie: the lines from `from` up to, but not with, `to`. */
export interface Part {
  from: number;
  to: number;
}

/** The parts are never saved, only calculated from the number of lines. */
export function partsOf(lines: number): Part[] {
  const count = Math.max(1, Math.ceil(lines / LINES_IN_PART));
  const last = lines - (count - 1) * LINES_IN_PART;
  const parts = count > 1 && last < FEWEST_LINES ? count - 1 : count;
  return Array.from({ length: parts }, (_, i) => ({
    from: i * LINES_IN_PART,
    to: i === parts - 1 ? lines : (i + 1) * LINES_IN_PART,
  }));
}

/** Every line is a sentence without an Uzbek text, so the rules of the lessons work for it. */
export function movieSteps(movie: Pick<Movie, "id" | "lines">, { from, to }: Part): Step[] {
  return movie.lines.slice(from, to).map(({ text }, i) => ({
    id: `${movie.id}/${from + i + 1}`,
    lessonId: movie.id,
    kind: "sentence",
    english: text,
    uzbek: "",
    accepted: [],
    items: [],
  }));
}

/** The address of one part. There, the first part is number 1. */
export function movieHref(id: string, part: number, mode: MovieMode): string {
  return `/practice/movie?${new URLSearchParams({ id, part: String(part + 1), mode })}`;
}

/** When a line is spoken, in milliseconds. */
export type Times = Pick<MovieLine, "start" | "end">;

/** The times of a part, with the correction. */
export function timesOf({ lines, shift }: Pick<Movie, "lines" | "shift">, { from, to }: Part): Times[] {
  const move = (time: number) => Math.max(0, time + shift);
  return lines.slice(from, to).map(({ start, end }) => ({ start: move(start), end: move(end) }));
}

/** Where a part starts: at the end of the line before it, so nothing of the movie is lost. */
export function partStart(movie: Pick<Movie, "lines" | "shift">, { from }: Part): number {
  return from === 0 ? 0 : timesOf(movie, { from: from - 1, to: from })[0].end;
}

/**
 * The one rule of the movie: it never plays past the end of the first line that is
 * not finished. A line that was only shown is finished when the learner goes on.
 */
export function playUntil(times: readonly Times[], line: { index: number; finished: boolean }): number {
  const first = line.finished ? line.index + 1 : line.index;
  return times[Math.min(first, times.length - 1)].end;
}

const LONG_WAIT_MS = 3000;
/** Subtitles are often a little late, so the first word must not be lost. */
const BEFORE_LINE_MS = 300;

/** Where to go when nobody speaks for a long time, or null when a line is near. */
export function skipTo(times: readonly Times[], now: number): number | null {
  const next = times.find(({ end }) => end > now);
  return next && next.start - now > LONG_WAIT_MS ? next.start - BEFORE_LINE_MS : null;
}

/** "+0.3 s", "−1 s" or "0 s" */
export function shiftText(shift: number): string {
  const seconds = Number((Math.abs(shift) / 1000).toFixed(1));
  return `${shift > 0 ? "+" : shift < 0 ? "−" : ""}${seconds} s`;
}
