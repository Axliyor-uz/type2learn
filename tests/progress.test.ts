import { describe, expect, it } from "vitest";
import {
  addWriting,
  clearUnfinished,
  editWriting,
  EMPTY_PROGRESS,
  finishLearn,
  finishWriting,
  firstPage,
  isSaved,
  openRound,
  recordAnswer,
  recordSession,
  recordUnfinished,
  removeCard,
  removeWriting,
  restoreCard,
  restoreWriting,
  suggestNext,
  toggleSaved,
  type Progress,
  type WritingEntry,
} from "@/lib/progress";
import type { ItemResult } from "@/lib/scoring";
import { dayTicks, filterSessions, mostMissed, roundTicks, statsByDay } from "@/lib/stats";
import { exampleLesson } from "./example";

const today = "2026-12-25";
const result = (changes: Partial<ItemResult> = {}): ItemResult => ({
  itemId: "airport/passport", outcome: "first-try", words: 1, wordsRight: 1, missed: [], chars: 8, typingMs: 2000, ...changes,
});
const wrong = result({ outcome: "retry", wordsRight: 0, missed: ["passport"] });
const answer = (progress: Progress, r: ItemResult, kind: "lesson" | "review" | "mistakes" = "lesson", day = today) =>
  recordAnswer(progress, { result: r, kind, today: day, ms: 5000 });
/** Two items, so four steps. */
const lesson = (id: string) => exampleLesson(id, ["passport", "bag"]);
/** A round of `lesson(id)` that was left after `count` steps. */
const left = (progress: Progress, lessonId: string, mode: "level-1" | "level-3", count: number, at: number) =>
  recordUnfinished(progress, {
    lessonId, mode, ms: 1, at,
    results: lesson(lessonId).steps.slice(0, count).map((step) => result({ itemId: step.id })),
  });

describe("recordAnswer", () => {
  it("adds time and answers to today", () => {
    const progress = answer(answer(EMPTY_PROGRESS, result()), result());
    expect(progress.activity).toEqual({ [today]: { ms: 10_000, items: 2 } });
    expect(progress.cards).toEqual({});
  });

  it("puts mistakes into review and counts the missed words", () => {
    const progress = answer(answer(EMPTY_PROGRESS, wrong), wrong, "mistakes");
    expect(progress.cards["airport/passport"]).toMatchObject({ step: 0, due: "2026-12-26", mistake: true });
    expect(progress.missed.passport).toEqual({ word: "passport", count: 2, lastOn: today });
  });

  it("moves a card in review, but not in a normal lesson", () => {
    const start = answer(EMPTY_PROGRESS, wrong);
    expect(answer(start, result(), "lesson", "2026-12-26").cards["airport/passport"].step).toBe(0);
    expect(answer(start, result(), "review", "2026-12-26").cards["airport/passport"]).toMatchObject({
      step: 1, due: "2026-12-29",
    });
    const hint = result({ outcome: "hint" });
    expect(answer(start, hint, "review", "2026-12-26").cards["airport/passport"]).toMatchObject({
      step: 0, due: "2026-12-27",
    });
  });

  it("does not change the old progress", () => {
    answer(EMPTY_PROGRESS, wrong);
    expect(EMPTY_PROGRESS.cards).toEqual({});
    expect(EMPTY_PROGRESS.missed).toEqual({});
  });
});

describe("recordSession", () => {
  const finish = (progress: Progress, results: ItemResult[], kind: "lesson" | "review" = "lesson") =>
    recordSession(progress, {
      kind, lessonId: kind === "lesson" ? "airport" : null, mode: "level-1", results, at: 1, today,
    });

  it("keeps the best score and closes the unfinished lesson", () => {
    let progress = recordUnfinished(EMPTY_PROGRESS, {
      lessonId: "airport", mode: "level-1", results: [result()], ms: 1000, at: 1,
    });
    progress = finish(progress, [result(), result()]);
    expect(progress.unfinished).toEqual({});
    progress = finish(progress, [result(), wrong]);
    expect(progress.modes.airport["level-1"]).toEqual({ times: 2, best: 200, most: 200, accuracy: 100, lastOn: today });
    expect(progress.sessions.map((s) => s.score)).toEqual([200, 150]);
  });

  it("starts a new best score when the lesson has more or fewer steps now", () => {
    const old = finish(EMPTY_PROGRESS, [result(), result(), result()]);
    expect(old.modes.airport["level-1"]).toMatchObject({ best: 300, most: 300 });
    expect(finish(old, [result(), wrong]).modes.airport["level-1"]).toMatchObject({ times: 2, best: 150, most: 200 });
  });

  it("does not count a review as a finished lesson", () => {
    const progress = finish(EMPTY_PROGRESS, [result()], "review");
    expect(progress.modes).toEqual({});
    expect(progress.sessions[0]).toMatchObject({ kind: "review", lessonId: null });
  });
});

describe("saved words", () => {
  it("can be saved and removed", () => {
    let progress = toggleSaved(EMPTY_PROGRESS, "airport/passport", today);
    expect(isSaved(progress, "airport/passport")).toBe(true);
    progress = toggleSaved(progress, "airport/passport", today);
    expect(progress.cards).toEqual({});
  });

  it("can be taken out of review and brought back", () => {
    const progress = toggleSaved(EMPTY_PROGRESS, "airport/passport", today);
    const without = removeCard(progress, "airport/passport");
    expect(without.cards).toEqual({});
    expect(restoreCard(without, progress.cards["airport/passport"])).toEqual(progress);
  });

  it("stay in review after removing, when they were a mistake too", () => {
    const progress = toggleSaved(toggleSaved(answer(EMPTY_PROGRESS, wrong), "airport/passport", today), "airport/passport", today);
    expect(progress.cards["airport/passport"]).toMatchObject({ saved: false, mistake: true });
  });
});

describe("writing", () => {
  const entry: WritingEntry = {
    id: "w1", at: 1, lessonId: "airport", lessonTitle: "Airport", expression: "hand luggage",
    sentence: "I have only hand luggage.", model: "I travel with hand luggage.", rating: 2,
  };

  it("can be added, changed and removed", () => {
    let progress = addWriting(EMPTY_PROGRESS, entry, { today, ms: 60_000 });
    expect(progress.activity[today]).toEqual({ ms: 60_000, items: 1 });
    progress = editWriting(progress, "w1", { sentence: "New.", rating: 3 });
    expect(progress.writings).toEqual([{ ...entry, sentence: "New.", rating: 3 }]);
    expect(removeWriting(progress, "w1").writings).toEqual([]);
    const two = addWriting(progress, { ...entry, id: "w2", at: 2 }, { today, ms: 1 });
    expect(restoreWriting(removeWriting(two, "w1"), two.writings[0]).writings).toEqual(two.writings);
    expect(finishWriting(progress, "airport", today).modes.airport.write?.times).toBe(1);
  });
});

describe("openRound", () => {
  it("finds a round that was left in the middle", () => {
    expect(openRound(left(EMPTY_PROGRESS, "airport", "level-1", 2, 1), lesson("airport"), "level-1")?.results).toHaveLength(2);
    expect(openRound(EMPTY_PROGRESS, lesson("airport"), "level-1")).toBeNull();
    expect(openRound(EMPTY_PROGRESS, lesson("airport"), "write")).toBeNull();
  });

  it("ignores rounds that are empty, complete, or do not fit the lesson any more", () => {
    for (const count of [0, 4]) {
      expect(openRound(left(EMPTY_PROGRESS, "airport", "level-1", count, 1), lesson("airport"), "level-1")).toBeNull();
    }
    const changed = { ...lesson("airport"), steps: lesson("airport").steps.slice().reverse() };
    expect(openRound(left(EMPTY_PROGRESS, "airport", "level-1", 2, 1), changed, "level-1")).toBeNull();
  });
});

describe("Learn", () => {
  const airport = lesson("airport");

  it("saves only the day", () => {
    const progress = finishLearn(EMPTY_PROGRESS, "airport", today);
    expect(progress).toEqual({ ...EMPTY_PROGRESS, learned: { airport: today } });
    expect(finishLearn(progress, "airport", "2026-12-26").learned).toEqual({ airport: "2026-12-26" });
  });

  it("is the first page of a new lesson, but not of a lesson that was practised before Learn existed", () => {
    expect(firstPage(EMPTY_PROGRESS, airport)).toBe("learn");
    expect(firstPage(finishLearn(EMPTY_PROGRESS, "airport", today), airport)).toBe("level-1");
    expect(firstPage(finishWriting(EMPTY_PROGRESS, "airport", today), airport)).toBe("level-1");
    expect(firstPage(left(EMPTY_PROGRESS, "airport", "level-3", 2, 1), airport)).toBe("level-3");
  });
});

describe("suggestNext", () => {
  const lessons = [lesson("daily-routine"), lesson("airport")];
  const finish = (progress: Progress, id: string, modes: string[]): Progress => ({
    ...progress,
    lastLesson: id,
    modes: {
      ...progress.modes,
      [id]: Object.fromEntries(modes.map((m) => [m, { times: 1, best: 1, most: 1, accuracy: 1, lastOn: today }])),
    },
  });
  const all = ["level-1", "level-2", "level-3", "translate", "write"];

  it("starts with Learn of the first lesson", () => {
    expect(suggestNext(EMPTY_PROGRESS, lessons)).toMatchObject({
      lesson: { id: "daily-routine" }, page: "learn", reason: "start",
    });
  });

  it("goes from Learn to Level 1 of the same lesson", () => {
    const learned = finishLearn(EMPTY_PROGRESS, "daily-routine", today);
    expect(suggestNext(learned, lessons)).toMatchObject({ lesson: { id: "daily-routine" }, page: "level-1", reason: "start" });
    const second = finishLearn(finish(EMPTY_PROGRESS, "daily-routine", all), "airport", today);
    expect(suggestNext(second, lessons)).toMatchObject({ lesson: { id: "airport" }, page: "level-1", reason: "next-lesson" });
  });

  it("continues the lesson that was left last", () => {
    let progress = EMPTY_PROGRESS;
    for (const [id, at] of [["airport", 5], ["daily-routine", 3], ["removed", 9]] as const) {
      progress = left(progress, id, "level-3", 2, at);
    }
    expect(suggestNext(progress, lessons)).toMatchObject({
      lesson: { id: "airport" }, page: "level-3", done: 2, reason: "continue",
    });
    expect(suggestNext(clearUnfinished(progress, "airport", "level-3"), lessons).lesson.id).toBe("daily-routine");
  });

  it("does not go back to an old open round before the last lesson is done", () => {
    const progress = left(finish(EMPTY_PROGRESS, "airport", ["level-1"]), "daily-routine", "level-3", 1, 3);
    expect(suggestNext(progress, lessons)).toMatchObject({ lesson: { id: "airport" }, page: "level-2" });
    expect(suggestNext(finish(progress, "airport", all), lessons)).toMatchObject({
      lesson: { id: "daily-routine" }, page: "level-3", reason: "continue",
    });
  });

  it("goes forward to the lesson after the last one", () => {
    const three = [...lessons, lesson("job-interview")];
    expect(suggestNext(finish(EMPTY_PROGRESS, "airport", all), three).lesson.id).toBe("job-interview");
    expect(suggestNext(finish(EMPTY_PROGRESS, "job-interview", all), three).lesson.id).toBe("daily-routine");
  });

  it("goes through the modes, then to the next lesson", () => {
    expect(suggestNext(finish(EMPTY_PROGRESS, "daily-routine", ["level-1"]), lessons)).toMatchObject({
      lesson: { id: "daily-routine" }, page: "level-2", reason: "next-mode",
    });
    const first = finish(EMPTY_PROGRESS, "daily-routine", all);
    expect(suggestNext(first, lessons)).toMatchObject({
      lesson: { id: "airport" }, page: "learn", reason: "next-lesson",
    });
    expect(suggestNext(finish(first, "airport", all), lessons)).toMatchObject({
      lesson: { id: "airport" }, page: "level-3", reason: "all-done",
    });
  });

  it("finds the next step of one lesson, also when another one was the last", () => {
    const [daily, airport] = lessons;
    expect(suggestNext(EMPTY_PROGRESS, [airport])).toMatchObject({ lesson: airport, page: "learn", done: 0 });
    const progress = finish(finish(EMPTY_PROGRESS, "airport", ["level-1", "level-3"]), "daily-routine", all);
    expect(suggestNext(progress, [airport])).toMatchObject({ lesson: airport, page: "level-2", done: 0 });
    expect(suggestNext(left(progress, "airport", "level-3", 3, 1), [airport])).toMatchObject({
      lesson: airport, page: "level-3", done: 3, reason: "continue",
    });
    expect(suggestNext(progress, [daily])).toMatchObject({ lesson: daily, page: "level-3", reason: "all-done" });
  });
});

describe("stats", () => {
  const session = (day: string, mode: "level-1" | "level-3", words: number, wordsRight: number, typingMs = 12_000) => ({
    at: 1, day, kind: "lesson" as const, lessonId: "airport", mode, items: 1, score: 100, words, wordsRight, chars: 50, typingMs,
  });
  const sessions = [
    session("2026-12-25", "level-1", 10, 10), session("2026-11-01", "level-1", 10, 5),
    session("2026-12-25", "level-3", 30, 15), session("2026-12-19", "level-1", 10, 9, 0),
  ];

  it("joins the rounds of one day, and long rounds weigh more", () => {
    expect(statsByDay(sessions)).toEqual([
      { day: "2026-11-01", accuracy: 50, wpm: 50, rounds: 1 },
      { day: "2026-12-19", accuracy: 90, wpm: null, rounds: 1 },
      { day: "2026-12-25", accuracy: 63, wpm: 50, rounds: 2 },
    ]);
  });

  it("filters by time and mode", () => {
    const count = (days: number | null, mode: "level-1" | "level-3" | null) =>
      filterSessions(sessions, { today, days, mode }).length;
    expect(count(null, null)).toBe(4);
    expect(count(7, null)).toBe(3); // 19 to 25 December are seven days
    expect(count(6, null)).toBe(2);
    expect(count(30, "level-1")).toBe(2);
  });

  it("chooses good numbers and days for the charts", () => {
    expect(roundTicks(43)).toEqual([0, 20, 40, 60]);
    expect(roundTicks(40)).toEqual([0, 10, 20, 30, 40]);
    expect(roundTicks(0)).toEqual([0, 5]);
    expect(roundTicks(2500)).toEqual([0, 1000, 2000, 3000]);
    expect(dayTicks("2026-12-01", "2026-12-31", 4)).toEqual(["2026-12-01", "2026-12-11", "2026-12-21", "2026-12-31"]);
    expect(dayTicks("2026-12-24", "2026-12-25", 5)).toEqual(["2026-12-24", "2026-12-25"]);
    expect(dayTicks("2026-12-25", "2026-12-25", 5)).toEqual(["2026-12-25"]);
  });

  it("lists the most missed words", () => {
    const missed = {
      a: { word: "a", count: 2, lastOn: "2026-12-01" },
      b: { word: "b", count: 5, lastOn: "2026-12-01" },
      c: { word: "c", count: 2, lastOn: "2026-12-20" },
    };
    expect(mostMissed(missed, 2).map((m) => m.word)).toEqual(["b", "c"]);
  });
});
