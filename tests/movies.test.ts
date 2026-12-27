import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearPart, levelStatus, openPart, recordLine, removeMovieProgress, type MovieProgress } from "@/lib/movie-progress";
import {
  addMovie, changeMovie, isSameFile, movieHref, movieSteps, newMovieId, partsOf, partStart, playUntil, removeMovie,
  restoreMovie, shiftText, skipTo, timesOf, titleFrom, type Movie,
} from "@/lib/movies";
import { practiceReducer, startPractice } from "@/lib/practice";
import { EMPTY_PROGRESS, recordAnswer, recordSession } from "@/lib/progress";
import type { ItemResult } from "@/lib/scoring";
import { filterSessions } from "@/lib/stats";
import { cleanMovieProgress, cleanMovies, cleanProgress } from "@/lib/transfer";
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
    const [first, second] = partsOf(45);
    expect(partStart(movie("m"), first)).toBe(0);
    expect(partStart(movie("m"), second)).toBe(102_000);
    expect(partStart({ ...movie("m"), shift: 300 }, first)).toBe(0);
    expect(partStart({ ...movie("m"), shift: 300 }, second)).toBe(102_300);
  });

  it("have an address, and there the first part is 1", () => {
    const url = new URL(movieHref("movie-1", 0, "level-2"), "http://localhost");
    expect([url.pathname, ...url.searchParams]).toEqual(["/practice/movie", ["id", "movie-1"], ["part", "1"], ["mode", "level-2"]]);
  });

  it("can be practised with the rules of the lessons", () => {
    const steps = movieSteps(movie("m"), partsOf(45)[1]);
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

describe("the progress of a movie", () => {
  const m = movie("m");
  const places = partsOf(45);
  const after = (progress: MovieProgress, part: number, count: number, at = 1) =>
    recordLine(progress, { movieId: "m", mode: "level-1", part, count: places[part].to - places[part].from, results: results("m", places[part].from, count), ms: 5, at });

  it("goes on from the line where a part was left", () => {
    const progress = after({}, 1, 7);
    expect(openPart(progress, m, "level-1", 1, places[1])?.results).toHaveLength(7);
    expect(openPart(progress, m, "level-1", 0, places[0])).toBeNull();
    expect(openPart(progress, m, "level-2", 1, places[1])).toBeNull();
    expect(levelStatus(progress, m, "level-1")).toEqual({ parts: 3, finished: 0, next: 1, share: 7 / 45 });
  });

  it("does not use the results of other lines", () => {
    const progress = recordLine({}, { movieId: "m", mode: "level-1", part: 1, count: 20, results: results("m", 0, 3), ms: 5, at: 1 });
    expect(openPart(progress, m, "level-1", 1, places[1])).toBeNull();
  });

  it("finishes a part with its last line", () => {
    let progress = after(after({}, 0, 19), 0, 20);
    expect(progress.m["level-1"]).toEqual({ finished: [0], open: {} });
    expect(levelStatus(progress, m, "level-1")).toEqual({ parts: 3, finished: 1, next: 1, share: 20 / 45 });
    progress = after(after(progress, 2, 5), 1, 20);
    expect(levelStatus(progress, m, "level-1")).toEqual({ parts: 3, finished: 3, next: 0, share: 1 });
    expect(levelStatus(progress, m, "level-3")).toEqual({ parts: 3, finished: 0, next: 0, share: 0 });
  });

  it("goes back to the part that was open last", () => {
    expect(levelStatus(after(after({}, 2, 1, 20), 1, 1, 10), m, "level-1").next).toBe(2);
  });

  it("can start a part again, and forget a movie", () => {
    const progress = after(after({}, 0, 20), 0, 3);
    expect(clearPart(progress, { movieId: "m", mode: "level-1", part: 0 }).m["level-1"]).toEqual({ finished: [0], open: {} });
    expect(removeMovieProgress(progress, "m")).toEqual({});
    expect(progress.m["level-1"]?.open[0].results).toHaveLength(3);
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
    const good = recordLine({}, { movieId: "a", mode: "level-1", part: 0, count: 6, results: results("a", 0, 2), ms: 5, at: 1 });
    const damaged = JSON.parse(JSON.stringify(good));
    damaged.a["level-1"].finished.push("x", -1, 3);
    damaged.a["level-1"].open[1] = { results: [{ itemId: "x" }], ms: 1, at: 1 };
    damaged.a.translate = damaged.a["level-1"];
    damaged.b = 5;
    expect(cleanMovieProgress(damaged)).toEqual({ a: { "level-1": { ...good.a["level-1"], finished: [3] } } });
    expect(cleanMovieProgress(null)).toEqual({});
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

  it("writes the movies and their progress to two different places", async () => {
    expect(saveMovies((now) => addMovie(now, a))).toBe(true);
    const movies = data.get("quillcrest:movies");
    expect(saveMovieProgress((now) => recordLine(now, { movieId: "a", mode: "level-1", part: 0, count: 6, results: results("a", 0, 1), ms: 5, at: 1 }))).toBe(true);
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
    expect(saveMovieProgress((now) => recordLine(now, { movieId: "a", mode: "level-1", part: 0, count: 6, results: [], ms: 5, at: 1 }))).toBe(false);
    expect(useMovieProgress.getState().progress).toEqual({});
  });
});
