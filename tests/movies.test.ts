import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addLines, afterRound, endRound, levelStatus, nextRound, openRound, recordLine, removeMovieProgress, roundFor, startRound,
  type LevelKey, type MovieProgress,
} from "@/lib/movie-progress";
import {
  addMovie, changeMovie, finishedTimes, isSameFile, jumpTo, lastMinutes, lineAt, linesBetween, moveTime, movieEnd, movieHref, movieSteps, newMovieId,
  partRound, partsOf, placeOf, playUntil, readTimes, removeMovie, restOf, restoreMovie, roundAfter, roundBetween, roundFrom, roundName,
  shiftText, skipTo, timesOf, titleFrom, type Movie, type Round,
} from "@/lib/movies";
import { practiceReducer, startPractice } from "@/lib/practice";
import { EMPTY_PROGRESS, recordAnswer, recordSession } from "@/lib/progress";
import type { ItemResult } from "@/lib/scoring";
import { filterSessions } from "@/lib/stats";
import { cleanMovieProgress, cleanMovies, cleanProgress } from "@/lib/transfer";
import { changeVolume, cleanVolume } from "@/lib/volume";
import { saveMovieProgress, saveMovies, useMovieProgress, useMovies } from "@/store/movies";

const today = "2026-12-27";

/** A movie with a line every 5 seconds. Each line takes 2 seconds: 5 to 7, 10 to 12, and so on. */
const movie = (id: string, count = 45): Movie => ({
  id,
  title: id,
  lines: Array.from({ length: count }, (_, i) => ({ start: (i + 1) * 5000, end: (i + 1) * 5000 + 2000, text: `This is line ${i + 1}.` })),
  shift: 0,
  file: { name: "movie.mp4", size: 1000 },
});
const [a, b, c] = ["a", "b", "c"].map((id) => movie(id, 6));
const ids = (movies: readonly Movie[]) => movies.map(({ id }) => id).join();
const results = (id: string, from: number, count: number): ItemResult[] =>
  Array.from({ length: count }, (_, i) => ({
    itemId: `${id}/${from + i + 1}`, outcome: "first-try", words: 4, wordsRight: 4, missed: [], chars: 15, typingMs: 3000,
  }));

describe("the list of movies", () => {
  it("can be changed, and a deleted movie comes back to its place", () => {
    expect(ids(addMovie([a, b], c))).toBe("a,b,c");
    expect(changeMovie([a, b], "b", { title: "New", shift: -100 })).toEqual([a, { ...b, title: "New", shift: -100 }]);
    const without = removeMovie([a, b, c], "b");
    expect(ids(without)).toBe("a,c");
    expect(ids(restoreMovie(without, b, 1))).toBe("a,b,c");
    expect(ids(restoreMovie([a, b, c], b, 1))).toBe("a,b,c");
  });

  it("gives every movie its own id", () => {
    const first = { ...a, id: newMovieId(1000, []) };
    expect(newMovieId(1000, [first])).not.toBe(first.id);
  });

  it("makes a title from a file name", () => {
    expect(titleFrom("The.Big_Storm.mkv")).toBe("The Big Storm");
    expect(titleFrom("Dr. Who s01e02.srt")).toBe("Dr Who s01e02");
    expect(titleFrom(".srt")).toBe("");
  });

  it("knows the file from the last time", () => {
    expect(isSameFile(null, { name: "x.mp4", size: 1 })).toBe(true);
    expect(isSameFile(a.file, { name: "movie.mp4", size: 1000 })).toBe(true);
    expect(isSameFile(a.file, { name: "movie.mp4", size: 1001 })).toBe(false);
    expect(isSameFile(a.file, { name: "other.mp4", size: 1000 })).toBe(false);
  });
});

describe("parts", () => {
  const sizes = (lines: number) => partsOf(lines).map(({ from, to }) => to - from);

  it("have 20 lines, and a very short last part goes to the part before", () => {
    expect(sizes(1)).toEqual([1]);
    expect(sizes(20)).toEqual([20]);
    expect(sizes(24)).toEqual([24]);
    expect(sizes(25)).toEqual([20, 5]);
    expect(sizes(44)).toEqual([20, 24]);
    expect(sizes(1500)).toHaveLength(75);
  });

  it("have every line exactly one time", () => {
    for (let lines = 1; lines < 130; lines++) {
      const parts = partsOf(lines);
      expect([parts[0].from, parts.at(-1)!.to]).toEqual([0, lines]);
      parts.slice(1).forEach((part, i) => expect(part.from).toBe(parts[i].to));
    }
  });

  it("start where the last line before them ended", () => {
    expect(partRound(movie("m"), 0)).toEqual({ from: 0, to: 20, start: 0, stop: 102_000, length: 102_000, part: 0 });
    expect(partRound(movie("m"), 1)).toEqual({ from: 20, to: 40, start: 102_000, stop: 202_000, length: 100_000, part: 1 });
    expect(partRound({ ...movie("m"), shift: 300 }, 1)).toMatchObject({ start: 102_300, stop: 202_300 });
    expect(partRound(movie("m"), 1, 30)).toMatchObject({ from: 30, to: 40, start: 152_000, stop: 202_000, part: 1 });
  });

  it("can be practised with the rules of the lessons", () => {
    const steps = movieSteps(movie("m", 40), partsOf(40)[1]);
    expect(steps[0]).toEqual({
      id: "m/21", lessonId: "m", kind: "sentence", english: "This is line 21.", uzbek: "", accepted: [], items: [],
    });
    let state = startPractice("level-3", steps);
    state = practiceReducer(state, { type: "typeText", text: "this is line 21", now: 0 });
    state = practiceReducer(state, { type: "check", now: 900 });
    expect(state.results).toMatchObject([{ itemId: "m/21", outcome: "first-try", words: 4 }]);
  });
});

describe("when the movie waits", () => {
  const times = timesOf(movie("m"), { from: 0, to: 3 });

  it("is at the end of the first line that is not finished", () => {
    expect(playUntil(times, { index: 0, finished: false })).toBe(7000);
    expect(playUntil(times, { index: 0, finished: true })).toBe(12_000);
    expect(playUntil(times, { index: 2, finished: false })).toBe(17_000);
    // After the last line the part is over, so it plays only to the end of this line.
    expect(playUntil(times, { index: 2, finished: true })).toBe(17_000);
  });

  it("moves with the correction, but never before the movie", () => {
    expect(timesOf({ ...movie("m"), shift: -100 }, { from: 0, to: 1 })).toEqual([{ start: 4900, end: 6900 }]);
    expect(timesOf({ ...movie("m"), shift: -6000 }, { from: 0, to: 1 })).toEqual([{ start: 0, end: 1000 }]);
  });

  it("can be skipped only when the next line is more than 3 seconds away", () => {
    expect(skipTo(times, 0)).toBe(4700);
    expect(skipTo(times, 1999)).toBe(4700);
    expect(skipTo(times, 2000)).toBeNull();
    expect(skipTo(times, 6000)).toBeNull();
    expect(skipTo(times, 7000)).toBeNull();
    expect(skipTo(times, 17_000)).toBeNull();
  });

  it("shows the correction in seconds", () => {
    expect([0, 100, 1100, -1000, -300].map(shiftText)).toEqual(["0 s", "+0.1 s", "+1.1 s", "−1 s", "−0.3 s"]);
  });
});

describe("a round between two times", () => {
  const m = movie("m");
  const between = (start: number, stop: number, of = m) => linesBetween(of, { start: start * 1000, stop: stop * 1000 });

  it("takes the whole line when a time is inside it", () => {
    expect(between(6, 16)).toEqual({ from: 0, to: 3 });
    expect(between(5, 15)).toEqual({ from: 0, to: 2 });
  });

  it("starts with the next line in a silent place, and exactly at the end of a line", () => {
    expect(between(8, 13)).toEqual({ from: 1, to: 2 });
    expect(between(7, 13)).toEqual({ from: 1, to: 2 });
    expect(between(6.999, 13)).toEqual({ from: 0, to: 2 });
  });

  it("is not there when nobody speaks", () => {
    expect(between(7, 10)).toBeNull();
    expect(between(0, 5)).toBeNull();
    expect(between(228, 500)).toBeNull();
  });

  it("can go past the end of the movie", () => {
    expect(between(200, 9999)).toEqual({ from: 39, to: 45 });
    expect(movieEnd(m, null)).toBe(227_000);
    expect(movieEnd(m, 300_000)).toBe(300_000);
  });

  it("uses the times with the correction, and never loses the first lines", () => {
    expect(between(6, 16, { ...m, shift: 2000 })).toEqual({ from: 0, to: 2 });
    expect(between(0, 8, { ...m, shift: -8000 })).toEqual({ from: 0, to: 3 });
  });

  it("plays from the start of a line, or from a silent place", () => {
    const place = (start: number) => placeOf(m, roundBetween(m, { start, stop: 60_000, length: 1 })!);
    expect([6000, 5000, 8000, 7000, 0].map(place)).toEqual([5000, 5000, 8000, 7000, 0]);
    const round = roundBetween(m, { start: 6000, stop: 60_000, length: 1 })!;
    expect(placeOf(m, round, 2)).toBe(12_000);
    // The correction is different now. The movie must not start inside the line before.
    expect(placeOf({ ...m, shift: 1500 }, roundBetween(m, { start: 8000, stop: 60_000, length: 1 })!)).toBe(8500);
    expect(placeOf({ ...m, shift: -3000 }, roundBetween(m, { start: 8000, stop: 60_000, length: 1 })!)).toBe(7000);
  });

  it("is a part when it has the times of a part, or of the end of a part", () => {
    const again = (round: Round) => roundBetween(m, { start: round.start, stop: round.stop, length: round.length });
    for (const round of [partRound(m, 0), partRound(m, 1), partRound(m, 1, 33)]) expect(again(round)).toEqual(round);
    expect(roundBetween(m, { start: 1, stop: 102_000, length: 5 })).toMatchObject({ from: 0, to: 20, part: null, length: 5 });
    expect(roundName(m, partRound(m, 1, 33))).toBe("part 2 of 3");
    expect(roundName(m, { part: null, start: 2_403_400, stop: 3_723_000 })).toBe("0:40:03 to 1:02:03");
  });

  it("can be the last 20 minutes", () => {
    expect(lastMinutes(m, 300_000)).toEqual({ start: 0, stop: 300_000 });
    expect(lastMinutes(movie("long", 1000), 5_100_000)).toEqual({ start: 5_002_000 - 1_200_000, stop: 5_100_000 });
  });

  it("has a start and a stop that push each other, so a finger can bring them to every place", () => {
    const times = { start: 60_000, stop: 180_000 };
    const end = 6_000_000;
    // Between its limits, only one of them moves.
    expect(moveTime(times, "start", 90_000, end)).toEqual({ start: 90_000, stop: 180_000 });
    expect(moveTime(times, "stop", 70_000, end)).toEqual({ start: 60_000, stop: 70_000 });
    // Over the other one: both move, and the length stays.
    expect(moveTime(times, "start", 2_000_000, end)).toEqual({ start: 2_000_000, stop: 2_120_000 });
    expect(moveTime({ start: 600_000, stop: 720_000 }, "stop", 300_000, end)).toEqual({ start: 180_000, stop: 300_000 });
    // Never out of the movie, and never shorter than a second.
    expect(moveTime(times, "start", 5_999_900, end)).toEqual({ start: 5_999_000, stop: end });
    expect(moveTime(times, "start", -500, end)).toEqual({ start: 0, stop: 180_000 });
    expect(moveTime(times, "stop", 0, end)).toEqual({ start: 0, stop: 1000 });
    expect(moveTime(times, "stop", 9_000_000, end)).toEqual({ start: 60_000, stop: end });
    // The times of an address can both be the end of the movie.
    expect(moveTime({ start: end, stop: end }, "stop", end - 10_000, end)).toEqual({ start: end - 11_000, stop: end - 10_000 });
  });

  it("goes on with the same length, and no line comes two times or never", () => {
    const first = roundBetween(m, { start: 10_000, stop: 21_000, length: 11_000 })!;
    expect(first).toMatchObject({ from: 1, to: 4 });
    const second = roundAfter(m, first, 300_000)!;
    // Line 4 ends at 22 seconds, after the stop time.
    expect(second).toMatchObject({ from: 4, to: 6, start: 22_000, stop: 32_000, length: 11_000 });
    expect(roundAfter(m, second, 300_000)).toMatchObject({ from: 6, to: 8, start: 32_000, stop: 43_000, length: 11_000 });
    expect(roundAfter(m, roundBetween(m, { start: 200_000, stop: 226_000, length: 26_000 })!, 300_000)).toBeNull();
    expect(roundAfter(m, roundBetween(m, { start: 100_000, stop: 220_000, length: 120_000 })!, 230_000)).toMatchObject({ to: 45, stop: 230_000 });
  });

  it("goes on after a silence that is longer than its length", () => {
    const quiet = { ...m, lines: [m.lines[0], { start: 65_000, end: 66_000, text: "Hello again." }] };
    const first = roundBetween(quiet, { start: 5000, stop: 15_000, length: 10_000 })!;
    expect(roundAfter(quiet, first, 100_000)).toMatchObject({ from: 1, to: 2, start: 7000, stop: 75_000 });
  });

  it("knows the lines that are left", () => {
    const own = roundBetween(m, { start: 10_000, stop: 31_000, length: 21_000 })!;
    expect(restOf(m, own, 2)).toEqual({ ...own, from: 3, start: 17_000 });
    expect(restOf(m, partRound(m, 1), 3)).toEqual(partRound(m, 1, 23));
  });

  it("has an address with its times, also with decimals", () => {
    const read = (href: string) => readTimes(new URL(href, "http://localhost").searchParams);
    const round = { start: 2_403_400, stop: 2_700_000, length: 300_000 };
    const href = movieHref("movie-1", "level-2", round);
    expect(href).toBe("/practice/movie?id=movie-1&mode=level-2&from=2403.4&to=2700&length=300");
    expect(read(href)).toEqual(round);
    expect(movieHref("x", "level-1", { start: 0, stop: 5001, length: 5001 })).toBe("/practice/movie?id=x&mode=level-1&from=0&to=5.001");
    for (const wrong of ["from=5", "from=a&to=9", "from=9&to=9", "from=-1&to=9", "from=&to=9", "part=2"]) expect(read(`/?${wrong}`)).toBeNull();
  });
});

describe("another time in the movie", () => {
  // Lines 5 to 8: 25 to 27, 30 to 32, 35 to 37 and 40 to 42 seconds. The first two are finished.
  const m = movie("m", 60);
  const round = roundBetween(m, { start: 24_000, stop: 41_000, length: 17_000 })!;
  const jump = (seconds: number, done = 2, end = 400_000) => jumpTo(m, round, { done, ms: seconds * 1000, end });

  it("stays in the round when it goes back inside it", () => {
    expect(round).toMatchObject({ from: 4, to: 8 });
    for (const time of [24, 26, 31, 34, 35]) expect(jump(time)).toEqual({ kind: "stay" });
  });

  it("stays when it goes forward, but not past the end of the line", () => {
    expect(jump(36)).toEqual({ kind: "stay" });
    expect(jump(37)).toEqual({ kind: "stay" });
  });

  it("starts a new round before this one, with the same stop time", () => {
    expect(jump(23.9)).toMatchObject({ kind: "round", round: { from: 4, to: 8, start: 23_900, stop: 41_000 } });
    expect(jump(11)).toMatchObject({ kind: "round", round: { from: 1, to: 8, start: 11_000, stop: 41_000, part: null } });
  });

  it("starts a new round after the line, and leaves out the lines between", () => {
    expect(jump(37.1)).toMatchObject({ kind: "round", round: { from: 7, to: 8, start: 37_100, stop: 41_000 } });
    expect(jump(28, 0)).toMatchObject({ kind: "round", round: { from: 5, to: 8 } });
  });

  it("goes to the end of the movie after the stop time, or when no line is left before it", () => {
    expect(jump(200)).toMatchObject({ kind: "round", round: { from: 39, to: 60, start: 200_000, stop: 400_000 } });
    expect(roundFrom(m, { ...round, stop: 44_000 }, 43_000, 400_000)).toMatchObject({ from: 8, to: 60, stop: 400_000 });
    // The end of a part is its stop time.
    expect(jumpTo(m, partRound(m, 0), { done: 3, ms: 110_000, end: 400_000 })).toMatchObject({ kind: "round", round: { from: 21, to: 60 } });
    expect(jumpTo(m, partRound(m, 0), { done: 3, ms: 50_500, end: 400_000 })).toMatchObject({ kind: "round", round: { from: 9, to: 20, stop: 102_000 } });
  });

  it("changes nothing past the last line", () => {
    expect(jump(303)).toEqual({ kind: "nothing" });
    expect(jump(400)).toEqual({ kind: "nothing" });
    expect(jumpTo(m, partRound(m, 2), { done: 5, ms: 303_000, end: 303_000 })).toEqual({ kind: "nothing" });
  });

  it("stays in the last line, when all lines are finished", () => {
    expect(jump(41, 4)).toEqual({ kind: "stay" });
    expect(jump(45, 4)).toMatchObject({ kind: "round", round: { from: 8, to: 60 } });
  });

  it("knows the subtitles, with the correction", () => {
    expect([4999, 5000, 6999, 7000].map((ms) => lineAt(m.lines, 0, ms))).toEqual(["", "This is line 1.", "This is line 1.", ""]);
    expect(lineAt(m.lines, 1000, 5500)).toBe("");
    expect(lineAt(m.lines, 1000, 7500)).toBe("This is line 1.");
  });
});

describe("the volume", () => {
  it("is clean, and stays between 0 and 100", () => {
    for (const wrong of [null, "x", { volume: 120 }, { volume: "5" }, { volume: NaN }]) expect(cleanVolume(wrong)).toEqual({ volume: 100, muted: false });
    expect(cleanVolume({ volume: 40, muted: true })).toEqual({ volume: 40, muted: true });
    expect(changeVolume({ volume: 95, muted: true }, 10)).toEqual({ volume: 100, muted: false });
    expect(changeVolume({ volume: 5, muted: true }, -10)).toEqual({ volume: 0, muted: true });
  });
});

describe("the progress of a movie", () => {
  const m = movie("m", 60);
  const key: LevelKey = { movieId: "m", mode: "level-1" };
  const own = roundBetween(m, { start: 111_000, stop: 130_000, length: 19_000 })!;
  const type = (progress: MovieProgress, round: Round, count: number, at = 1) =>
    recordLine(progress, key, round, { results: results("m", round.from, count), ms: 5, at });
  const at = (progress: MovieProgress, address: string) => roundFor(progress, m, "level-1", new URLSearchParams(address));

  it("saves finished lines as pieces", () => {
    let pieces = addLines([], { from: 5, to: 6 });
    pieces = addLines(pieces, { from: 9, to: 12 });
    expect(pieces).toEqual([{ from: 5, to: 6 }, { from: 9, to: 12 }]);
    expect(addLines(pieces, { from: 6, to: 9 })).toEqual([{ from: 5, to: 12 }]);
    expect(addLines(pieces, { from: 0, to: 2 })).toEqual([{ from: 0, to: 2 }, ...pieces]);
    expect(addLines(pieces, { from: 10, to: 11 })).toEqual(pieces);
    expect(finishedTimes(m, pieces)).toEqual([{ start: 30_000, end: 32_000 }, { start: 50_000, end: 62_000 }]);
  });

  it("goes on with the open round", () => {
    const progress = type(startRound({}, key, own, 1), own, 2);
    expect(nextRound(progress, m, "level-1")).toMatchObject({ from: 21, to: 25, part: null, results: [{}, {}] });
    expect(nextRound(progress, m, "level-2")).toEqual(partRound(m, 0));
    expect(levelStatus(progress, m, "level-1")).toEqual({ done: 2, share: 2 / 60 });
  });

  it("uses the numbers of the lines, also with another correction", () => {
    const moved = { ...m, shift: 40_000 };
    const progress = type({}, own, 2);
    const round = roundFor(progress, moved, "level-1", new URLSearchParams("from=111&to=130"));
    expect(round).toMatchObject({ from: 21, to: 25, results: [{}, {}] });
    expect(roundFor({}, moved, "level-1", new URLSearchParams("from=111&to=130"))).toMatchObject({ from: 13, to: 17 });
  });

  it("opens a new round for other times, and the open round stays until the start", () => {
    const progress = type({}, own, 2);
    expect(at(progress, "from=0&to=102")).toEqual(partRound(m, 0));
    expect(at(progress, "part=2")).toEqual(partRound(m, 1));
    expect(at(progress, "part=99")).toEqual(partRound(m, 2));
    for (const wrong of ["", "from=9&to=5", "from=x&to=5", "from=1&to=2", "part=x", "part=0"]) expect(at({}, wrong)).toEqual(partRound(m, 0));
    expect(openRound(progress, m, "level-1")).toMatchObject({ from: 21 });
    const next = startRound(progress, key, partRound(m, 0), 2);
    expect(openRound(next, m, "level-1")).toMatchObject({ from: 0, results: [] });
    expect(next.m["level-1"]!.lines).toEqual([{ from: 21, to: 23 }]);
  });

  it("does not use the results of other lines", () => {
    const wrong = recordLine({}, key, partRound(m, 1), { results: results("m", 0, 3), ms: 5, at: 1 });
    expect(openRound(wrong, m, "level-1")).toBeNull();
    expect(openRound(type({}, partRound(m, 2), 3), movie("m", 50), "level-1")).toBeNull();
  });

  it("starts after the place where the last round ended, and then looks from the beginning", () => {
    // Lines 22 to 25 are finished, so line 26 comes next, and it goes to the end of part 2.
    let progress = type({}, own, 4);
    expect(progress.m["level-1"]).toEqual({ lines: [{ from: 21, to: 25 }], open: null, ended: 25 });
    expect(nextRound(progress, m, "level-1")).toEqual(partRound(m, 1, 25));
    progress = type(type(progress, partRound(m, 1, 25), 15), partRound(m, 2), 20);
    expect(nextRound(progress, m, "level-1")).toEqual(partRound(m, 0));
    progress = type(progress, partRound(m, 0), 20);
    expect(nextRound(progress, m, "level-1")).toEqual(partRound(m, 1, 20));
    // Everything is finished.
    progress = type(progress, partRound(m, 1), 20);
    expect(progress.m["level-1"]!.lines).toEqual([{ from: 0, to: 60 }]);
    expect(levelStatus(progress, m, "level-1").share).toBe(1);
    expect(nextRound(progress, m, "level-1")).toEqual(partRound(m, 0));
  });

  it("ends a round early, and goes on with the lines that are left", () => {
    const round = partRound(m, 1);
    const progress = endRound(type({}, round, 8), key, round, 8);
    expect(progress.m["level-1"]).toEqual({ lines: [{ from: 20, to: 28 }], open: null, ended: 28 });
    expect(afterRound(progress, m, "level-1", round, { done: 8, end: 400_000 })).toEqual({ label: "Go on", round: partRound(m, 1, 28) });
    const rest = type(progress, partRound(m, 1, 28), 12);
    expect(afterRound(rest, m, "level-1", partRound(m, 1, 28), { done: 12, end: 400_000 })).toEqual({ label: "Next part", round: partRound(m, 2) });
    const left = endRound({}, key, own, 1);
    expect(afterRound(left, m, "level-1", own, { done: 1, end: 400_000 })).toEqual({ label: "Go on", round: restOf(m, own, 1) });
  });

  it("offers the next part only when the part is complete", () => {
    const end = partRound(m, 1, 30);
    expect(afterRound(type({}, end, 10), m, "level-1", end, { done: 10, end: 400_000 })).toEqual({ label: "Go on", round: partRound(m, 2) });
    const last = partRound(m, 2);
    expect(afterRound(type({}, last, 20), m, "level-1", last, { done: 20, end: 400_000 })).toBeNull();
    expect(afterRound(type({}, own, 4), m, "level-1", own, { done: 4, end: 400_000 })).toMatchObject({ label: "Go on", round: { from: 25, start: 127_000, stop: 149_000 } });
  });

  it("keeps finished lines when they are done again, and can forget a movie", () => {
    const round = partRound(m, 0);
    const progress = type(startRound(type({}, round, 20), key, round, 2), round, 3);
    expect(progress.m["level-1"]!.lines).toEqual([{ from: 0, to: 20 }]);
    expect(removeMovieProgress(progress, "m")).toEqual({});
  });
});

describe("progress from the first version, with finished parts", () => {
  const m = movie("m", 64);
  const old = { m: { "level-1": { finished: [0, 2], open: { 1: { results: results("m", 20, 7), ms: 5, at: 9 } } } } };

  it("becomes finished lines, and the open part stays open", () => {
    expect(cleanMovieProgress(old, [m])).toEqual({
      m: {
        "level-1": {
          // The last part has 24 lines.
          lines: [{ from: 0, to: 27 }, { from: 40, to: 64 }],
          open: { ...partRound(m, 1), results: results("m", 20, 7), ms: 5, at: 9 },
          ended: 0,
        },
      },
    });
    expect(nextRound(cleanMovieProgress(old, [m]), m, "level-1")).toMatchObject({ from: 20, results: { length: 7 } });
  });

  it("goes on with the newest open part, and keeps the lines of the others", () => {
    const open = { 0: { results: results("m", 0, 3), ms: 1, at: 5 }, 1: { results: results("m", 20, 2), ms: 1, at: 7 }, 9: { results: [], ms: 1, at: 99 } };
    const level = cleanMovieProgress({ m: { "level-2": { finished: ["x", 77], open } } }, [m]).m["level-2"]!;
    expect(level.open).toMatchObject({ from: 20, results: { length: 2 } });
    expect(level.lines).toEqual([{ from: 0, to: 3 }, { from: 20, to: 22 }]);
  });

  it("is left out when its movie is not there", () => {
    expect(cleanMovieProgress(old, [])).toEqual({});
  });
});

describe("a movie in the other progress", () => {
  const wrong: ItemResult = { ...results("m", 0, 1)[0], outcome: "retry", wordsRight: 3, missed: ["line"] };

  it("counts minutes and missed words, but makes no review cards", () => {
    const progress = recordAnswer(EMPTY_PROGRESS, { result: wrong, kind: "movie", today, ms: 4000 });
    expect(progress.activity[today]).toEqual({ ms: 4000, items: 1 });
    expect(progress.missed.line).toMatchObject({ count: 1 });
    expect(progress.cards).toEqual({});
  });

  it("is a round in Stats, also after a reload", () => {
    const progress = recordSession(EMPTY_PROGRESS, { kind: "movie", lessonId: "m", mode: "level-2", results: [wrong], at: 1, today });
    expect(progress.modes).toEqual({});
    const again = cleanProgress(JSON.parse(JSON.stringify(progress)));
    expect(again).toEqual(progress);
    expect(filterSessions(again.sessions, { today, days: 7, mode: "level-2" })).toHaveLength(1);
  });
});

describe("damaged movies", () => {
  it("are left out, and the good ones stay", () => {
    const noWords = { ...b, lines: [...b.lines, { start: 90_000, end: 91_000, text: "..." }] };
    expect(cleanMovies([a, noWords, null, { ...c, lines: [] }, { ...c, title: "" }, a])).toEqual([a]);
    expect(cleanMovies([{ ...a, shift: "x", file: { name: 5 } }])).toEqual([{ ...a, shift: 0, file: null }]);
    for (const wrong of [undefined, null, {}, "text", 5]) expect(cleanMovies(wrong)).toEqual([]);
  });

  it("have clean progress too", () => {
    const key: LevelKey = { movieId: "a", mode: "level-1" };
    const good = recordLine({}, key, partRound(a, 0), { results: results("a", 0, 2), ms: 5, at: 1 });
    const damaged = JSON.parse(JSON.stringify(good));
    expect(cleanMovieProgress(damaged, [a])).toEqual(good);
    damaged.a["level-1"].lines.push("x", { from: 5, to: 4 }, { from: 1, to: 3 }, { from: 0.5, to: 7 });
    damaged.a["level-1"].ended = "x";
    damaged.a["level-2"] = { lines: [], open: { ...damaged.a["level-1"].open, results: [{ itemId: "x" }] }, ended: 4 };
    damaged.a.translate = damaged.a["level-1"];
    damaged.b = 5;
    expect(cleanMovieProgress(damaged, [a])).toEqual({
      a: { "level-1": { ...good.a["level-1"], lines: [{ from: 0, to: 3 }] }, "level-2": { lines: [], open: null, ended: 4 } },
    });
    expect(cleanMovieProgress(null, [a])).toEqual({});
  });
});

describe("saving", () => {
  let room = 0;
  const data = new Map<string, string>();

  beforeEach(() => {
    room = 100_000;
    data.clear();
    vi.stubGlobal("localStorage", {
      getItem: (name: string) => data.get(name) ?? null,
      setItem(name: string, text: string) {
        if (text.length > room) throw new DOMException("full", "QuotaExceededError");
        data.set(name, text);
      },
    });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    useMovies.setState({ movies: [] });
    useMovieProgress.setState({ progress: {} });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const saveLine = (count: number) =>
    saveMovieProgress((now) =>
      recordLine(now, { movieId: "a", mode: "level-1" }, partRound(a, 0), { results: results("a", 0, count), ms: 5, at: 1 }),
    );

  it("writes the movies and their progress to two different places", async () => {
    expect(saveMovies((now) => addMovie(now, a))).toBe(true);
    const movies = data.get("quillcrest:movies");
    expect(saveLine(1)).toBe(true);
    expect(data.get("quillcrest:movies")).toBe(movies);
    const before = [useMovies.getState(), useMovieProgress.getState()];
    await Promise.all([useMovies.persist.rehydrate(), useMovieProgress.persist.rehydrate()]);
    expect([useMovies.getState(), useMovieProgress.getState()]).toEqual(before);
  });

  it("changes nothing when the browser has no room", () => {
    saveMovies((now) => addMovie(now, a));
    room = data.get("quillcrest:movies")!.length;
    expect(saveMovies((now) => addMovie(now, b))).toBe(false);
    expect(useMovies.getState().movies).toEqual([a]);
    room = 0;
    expect(saveLine(1)).toBe(false);
    expect(useMovieProgress.getState().progress).toEqual({});
    // The next line saves the lost one too.
    room = 100_000;
    expect(saveLine(2)).toBe(true);
    expect(useMovieProgress.getState().progress.a["level-1"]!.lines).toEqual([{ from: 0, to: 2 }]);
  });

  it("changes old progress when the page opens, and writes it", async () => {
    const old = { a: { "level-1": { finished: [], open: { 0: { results: results("a", 0, 2), ms: 5, at: 1 } } } } };
    data.set("quillcrest:movies", JSON.stringify({ state: { movies: [a] }, version: 1 }));
    data.set("quillcrest:movie-progress", JSON.stringify({ state: { progress: old }, version: 1 }));
    await useMovies.persist.rehydrate();
    await useMovieProgress.persist.rehydrate();
    const now = { a: { "level-1": { lines: [{ from: 0, to: 2 }], open: { ...partRound(a, 0), results: results("a", 0, 2), ms: 5, at: 1 }, ended: 0 } } };
    expect(useMovieProgress.getState().progress).toEqual(now);
    expect(JSON.parse(data.get("quillcrest:movie-progress")!)).toEqual({ state: { progress: now }, version: 2 });
  });
});
