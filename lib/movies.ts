/** The learner's movies: their lines, their parts, and when a movie has to wait. Pure functions. */
import { movieClock } from "./format";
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

/** Lines that come one after another: from `from` up to, but not with, `to`. The first line is 0. */
export interface Part {
  from: number;
  to: number;
}

/** What the learner practises in one go: a part, or the lines between two times. */
export interface Round extends Part {
  /** From when to when, in milliseconds of the movie. */
  start: number;
  stop: number;
  /** How long the learner wanted it to be. After "Go on", `start` can be a little later than that. */
  length: number;
  /** The number of the part, also when only the end of it is left. null: the learner chose the times. */
  part: number | null;
}

export type RoundTimes = Pick<Round, "start" | "stop" | "length">;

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

/** The address of a round, with its times in seconds. */
export function movieHref(id: string, mode: MovieMode, { start, stop, length }: RoundTimes): string {
  const params = new URLSearchParams({ id, mode, from: String(start / 1000), to: String(stop / 1000) });
  if (length !== stop - start) params.set("length", String(length / 1000));
  return `/practice/movie?${params}`;
}

/** The times in an address, or null when they are not there or make no sense. */
export function readTimes(params: Pick<URLSearchParams, "get">): RoundTimes | null {
  const read = (name: string) => {
    const text = params.get(name);
    const ms = text ? Math.round(Number(text) * 1000) : NaN;
    return Number.isFinite(ms) && ms >= 0 ? ms : null;
  };
  const [start, stop] = [read("from"), read("to")];
  if (start === null || stop === null || stop <= start) return null;
  return { start, stop, length: read("length") || stop - start };
}

/** When a line is spoken, in milliseconds. */
export type Times = Pick<MovieLine, "start" | "end">;

/** The times of a part, with the correction. */
export function timesOf({ lines, shift }: Pick<Movie, "lines" | "shift">, { from, to }: Part): Times[] {
  const move = (time: number) => Math.max(0, time + shift);
  return lines.slice(from, to).map(({ start, end }) => ({ start: move(start), end: move(end) }));
}

type Lines = Pick<Movie, "lines" | "shift">;

const allTimes = (movie: Lines) => timesOf(movie, { from: 0, to: movie.lines.length });

/** Where the line before this one ends, or the start of the movie. */
export function endBefore(movie: Lines, line: number): number {
  return line === 0 ? 0 : timesOf(movie, { from: line - 1, to: line })[0].end;
}

/** The length of the movie. Without a file, the end of the last line. */
export function movieEnd(movie: Lines, fileMs: number | null): number {
  return fileMs ?? endBefore(movie, movie.lines.length);
}

/**
 * The lines between two times, or null when nobody speaks there. A line that is playing at
 * one of the times is in it, because a line is never cut.
 */
export function linesBetween(movie: Lines, { start, stop }: Pick<Round, "start" | "stop">): Part | null {
  const times = allTimes(movie);
  // With a correction, the first lines can be before the movie. They are still the first lines.
  const from = start <= 0 ? 0 : times.findIndex(({ end }) => end > start);
  const to = times.findLastIndex((line) => line.start < stop) + 1;
  return from >= 0 && from < to ? { from, to } : null;
}

/** A part, or the end of it from the line `from`. */
export function partRound(movie: Lines, part: number, from?: number): Round {
  const place = partsOf(movie.lines.length)[part];
  const lines = { from: from ?? place.from, to: place.to };
  // It starts at the end of the line before it, so nothing of the movie is lost.
  const start = endBefore(movie, lines.from);
  const stop = endBefore(movie, lines.to);
  return { ...lines, start, stop, length: stop - start, part };
}

/** The round between two times. They can also be the times of a part. */
export function roundBetween(movie: Lines, times: RoundTimes): Round | null {
  const lines = linesBetween(movie, times);
  if (!lines) return null;
  const part = partsOf(movie.lines.length).findIndex(({ from, to }) => to === lines.to && from <= lines.from);
  if (part >= 0) {
    const round = partRound(movie, part, lines.from);
    if (round.start === times.start && round.stop === times.stop) return round;
  }
  const { start, stop, length } = times;
  return { ...lines, start, stop, length, part: null };
}

/** The lines that are left when only the first `done` lines of a round are finished. */
export function restOf(movie: Lines, round: Round, done: number): Round {
  const from = round.from + done;
  if (round.part !== null) return partRound(movie, round.part, from);
  return { ...round, from, start: endBefore(movie, from) };
}

/**
 * After a round with chosen times comes the next piece of the same length. It starts at the
 * end of the last line, so nothing comes two times. null: there are no more lines.
 */
export function roundAfter(movie: Lines, round: Round, end: number): Round | null {
  if (round.to >= movie.lines.length) return null;
  const { length } = round;
  const start = endBefore(movie, round.to);
  const next = timesOf(movie, { from: round.to, to: round.to + 1 })[0];
  // Nobody may speak for longer than this length. Then it is two or more lengths.
  const lengths = Math.max(1, Math.floor((next.start - round.stop) / length) + 1);
  const stop = Math.min(end, round.stop + lengths * length);
  return stop > start ? roundBetween(movie, { start, stop, length }) : null;
}

/** A round is never shorter than this. */
const SHORTEST_MS = 1000;

/**
 * Moves the start or the stop of a round. When it goes over the other one, that one moves
 * too, and the round keeps its length.
 */
export function moveTime(
  { start, stop }: Pick<Round, "start" | "stop">,
  which: "start" | "stop",
  ms: number,
  end: number,
): Pick<Round, "start" | "stop"> {
  const length = Math.max(SHORTEST_MS, stop - start);
  if (which === "start") {
    const at = Math.max(0, Math.min(ms, end - SHORTEST_MS));
    return { start: at, stop: at <= stop - SHORTEST_MS ? stop : Math.min(end, at + length) };
  }
  const at = Math.min(end, Math.max(ms, SHORTEST_MS));
  return { start: at >= start + SHORTEST_MS ? start : Math.max(0, at - length), stop: at };
}

const LAST_MS = 20 * 60_000;

/** The last 20 minutes before the end of the last line, and then to the end of the movie. */
export function lastMinutes(movie: Lines, end: number): Pick<Round, "start" | "stop"> {
  return { start: Math.max(0, endBefore(movie, movie.lines.length) - LAST_MS), stop: end };
}

/** When the finished lines are spoken, for the bar of the movie. */
export function finishedTimes(movie: Lines, pieces: readonly Part[]): Times[] {
  const count = movie.lines.length;
  return pieces
    .filter(({ from }) => from < count)
    .map(({ from, to }) => ({
      start: timesOf(movie, { from, to: from + 1 })[0].start,
      end: endBefore(movie, Math.min(to, count)),
    }));
}

/** "Part 3 of 35". The first part is 0 in the code, and 1 on the screen. */
export function partName({ lines }: Pick<Movie, "lines">, part: number): string {
  return `Part ${part + 1} of ${partsOf(lines.length).length}`;
}

/** For the top of the screen: "part 3 of 35", or "0:35:00 to 0:40:00". */
export function roundName(movie: Pick<Movie, "lines">, { part, start, stop }: Pick<Round, "part" | "start" | "stop">): string {
  if (part !== null) return partName(movie, part).toLowerCase();
  return [start, stop].map((ms) => movieClock(Math.floor(ms / 1000))).join(" to ");
}

/**
 * Where the movie starts to play. Inside a line it goes to the start of this line. When the
 * correction is different now, it still never starts inside another line.
 */
export function placeOf(movie: Lines, round: Round, done = 0): number {
  const line = round.from + done;
  if (done > 0) return endBefore(movie, line);
  const { start } = timesOf(movie, { from: line, to: line + 1 })[0];
  return Math.min(start, Math.max(endBefore(movie, line), round.start));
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

/**
 * A new round from any moment of the movie. It keeps the stop time of the round before. After
 * that time, or when no line is left before it, the new round goes to the end of the movie.
 * null: nobody speaks after this moment.
 */
export function roundFrom(movie: Lines, before: Round, ms: number, end: number): Round | null {
  const until = (stop: number) => (stop > ms ? roundBetween(movie, { start: ms, stop, length: stop - ms }) : null);
  return until(before.stop) ?? until(end);
}

/** What happens when the learner goes to another time while practising. */
export type Jump =
  /** Only the movie moves. The line and the typed text stay. */
  | { kind: "stay" }
  /** This round ends, and a new one starts there. */
  | { kind: "round"; round: Round }
  /** There is nothing to practise, so nothing changes. */
  | { kind: "nothing" };

/** `done` is the number of finished lines in the round, and `end` is the end of the movie. */
export function jumpTo(
  movie: Lines,
  round: Round,
  { done, ms, end }: { done: number; ms: number; end: number },
): Jump {
  const line = Math.min(round.from + done, round.to - 1);
  const inside = ms >= placeOf(movie, round) && ms <= endBefore(movie, line + 1);
  if (inside) return { kind: "stay" };
  const next = roundFrom(movie, round, ms, end);
  return next ? { kind: "round", round: next } : { kind: "nothing" };
}

/** The text of the line that is spoken at this moment, for the subtitles. */
export function lineAt(lines: readonly MovieLine[], shift: number, ms: number): string {
  return lines.find(({ start, end }) => start + shift <= ms && ms < end + shift)?.text ?? "";
}

/** "+0.3 s", "−1 s" or "0 s" */
export function shiftText(shift: number): string {
  const seconds = Number((Math.abs(shift) / 1000).toFixed(1));
  return `${shift > 0 ? "+" : shift < 0 ? "−" : ""}${seconds} s`;
}
