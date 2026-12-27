import { describe, expect, it } from "vitest";
import { PROMPT_EXAMPLE } from "@/lib/ai-prompt";
import { exerciseText } from "@/lib/exercises";
import {
  addWriting, EMPTY_PROGRESS, finishLearn, knownCards, recordAnswer, recordSession, recordUnfinished, stepsById,
  suggestNext, toggleSaved, type Progress,
} from "@/lib/progress";
import type { ItemResult } from "@/lib/scoring";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import type { MovieProgress } from "@/lib/movie-progress";
import type { Movie } from "@/lib/movies";
import { cleanProgress, cleanSettings, makeBackup, readBackup, upgradeSettings } from "@/lib/transfer";
import { exampleLesson } from "./example";

const today = "2026-12-25";
const result: ItemResult = {
  itemId: "airport/passport", outcome: "retry", words: 1, wordsRight: 0, missed: ["passport"], chars: 8, typingMs: 900,
};

/** Progress with something in every part. */
function fullProgress(): Progress {
  let progress = recordAnswer(EMPTY_PROGRESS, { result, kind: "lesson", today, ms: 4000 });
  progress = recordSession(progress, { kind: "lesson", lessonId: "airport", mode: "level-1", results: [result], at: 5, today });
  progress = recordUnfinished(progress, { lessonId: "airport", mode: "level-3", results: [result], ms: 9, at: 6 });
  progress = toggleSaved(progress, "airport/luggage", today);
  progress = finishLearn(progress, "airport", today);
  progress = addWriting(
    progress,
    { id: "w", at: 7, lessonId: "airport", lessonTitle: "Airport", expression: "hand luggage", sentence: "Oʻzim.", model: "…", rating: 3 },
    { today, ms: 1000 },
  );
  return { ...progress, lastLesson: "airport" };
}

const movie: Movie = {
  id: "movie-1", title: "My film", shift: -300, file: { name: "film.mp4", size: 5 },
  lines: [{ start: 1000, end: 2500, text: "Good morning." }, { start: 3000, end: 4000, text: "Is it?" }],
};
const movieProgress: MovieProgress = {
  "movie-1": {
    "level-1": { lines: [{ from: 0, to: 2 }], open: null, ended: 2 },
    "level-3": {
      lines: [{ from: 0, to: 1 }],
      open: { from: 0, to: 2, start: 0, stop: 3700, length: 3700, part: 0, results: [{ ...result, itemId: "movie-1/1" }], ms: 9, at: 6 },
      ended: 0,
    },
  },
};
const noMovies = { movies: [], movieProgress: {} };

describe("export and import", () => {
  it("brings everything back", () => {
    const progress = fullProgress();
    const settings = { ...DEFAULT_SETTINGS, rate: 0.8, sounds: false, voice: "urn:voice" };
    const exercises = [PROMPT_EXAMPLE];
    const read = readBackup(makeBackup({ progress, settings, exercises, movies: [movie], movieProgress }, new Date("2026-12-25T10:00:00Z")));
    expect(read).toEqual({ backup: { progress, settings, exercises, movies: [movie], movieProgress, exportedAt: "2026-12-25T10:00:00.000Z" } });
  });

  it("opens a file from the time before Learn", () => {
    const { learned, ...old } = fullProgress();
    expect(learned).toEqual({ airport: today });
    const text = JSON.stringify({ app: "quillcrest", version: 4, progress: old, settings: DEFAULT_SETTINGS, exercises: [], ...noMovies });
    expect(readBackup(text)).toMatchObject({ backup: { progress: { ...old, learned: {} } } });
  });

  it("leaves out a damaged exercise and keeps the others", () => {
    const data = { app: "quillcrest", version: 2, progress: {}, settings: {} };
    const read = (exercises: unknown) => readBackup(JSON.stringify({ ...data, exercises }));
    expect(read([{ ...PROMPT_EXAMPLE, items: [] }, PROMPT_EXAMPLE])).toMatchObject({ backup: { exercises: [PROMPT_EXAMPLE] } });
    expect(read(undefined)).toMatchObject({ backup: { exercises: [] } });
  });

  it("leaves the movies in the browser when the file is older than the movies", () => {
    for (const version of [1, 2]) {
      const old = JSON.stringify({ app: "quillcrest", version, progress: fullProgress(), settings: DEFAULT_SETTINGS, exercises: [PROMPT_EXAMPLE] });
      expect(readBackup(old)).toMatchObject({
        backup: { progress: fullProgress(), exercises: version === 1 ? null : [PROMPT_EXAMPLE], movies: null, movieProgress: null },
      });
    }
    // A new file without movies means that there were none.
    const empty = makeBackup({ progress: EMPTY_PROGRESS, settings: DEFAULT_SETTINGS, exercises: [], ...noMovies }, new Date());
    expect(readBackup(empty)).toMatchObject({ backup: noMovies });
  });

  it("reads movies from version 3, which had finished parts", () => {
    const parts = { "movie-1": { "level-1": { finished: [0], open: {} }, "level-3": { finished: [], open: { 0: { results: [{ ...result, itemId: "movie-1/1" }], ms: 9, at: 6 } } } } };
    const old = JSON.stringify({ app: "quillcrest", version: 3, progress: fullProgress(), settings: DEFAULT_SETTINGS, exercises: [], movies: [movie], movieProgress: parts });
    const now = { "movie-1": { ...movieProgress["movie-1"], "level-1": { ...movieProgress["movie-1"]["level-1"], ended: 0 } } };
    expect(readBackup(old)).toMatchObject({ backup: { movies: [movie], movieProgress: now, progress: fullProgress() } });
  });

  it("explains why a file cannot be used", () => {
    const problem = (text: string) => (readBackup(text) as { problem: string }).problem;
    expect(problem("hello")).toContain("not valid JSON");
    expect(problem("[]")).toContain("not a Quillcrest progress file");
    expect(problem('{"app":"other","version":1,"progress":{}}')).toContain("not a Quillcrest");
    expect(problem('{"app":"quillcrest","version":5,"progress":{}}')).toContain("newer version");
    expect(problem(exerciseText(PROMPT_EXAMPLE))).toContain("Import exercise page");
  });
});

describe("data from the first version", () => {
  /** What the first version saved: other names for the levels, and no `most`. */
  const session = {
    at: 5, day: today, kind: "lesson", lessonId: "airport", mode: "hard", items: 8, score: 650, words: 30, wordsRight: 25, chars: 150, typingMs: 60_000,
  };
  const old = {
    modes: {
      airport: {
        easy: { times: 2, best: 800, accuracy: 100, lastOn: today },
        hard: { times: 1, best: 650, accuracy: 90, lastOn: today },
        write: { times: 1, best: 0, accuracy: 0, lastOn: today },
      },
    },
    sessions: [session, { ...session, mode: "translate" }],
    unfinished: { "airport/medium": { lessonId: "airport", mode: "medium", results: [result], ms: 9, at: 6 } },
    cards: { "airport/face-a-challenge": { itemId: "airport/face-a-challenge", step: 1, due: today, mistake: true, saved: false, addedOn: today } },
  };

  it("has the new names of the levels", () => {
    const progress = cleanProgress(old);
    expect(progress.modes.airport).toEqual({
      "level-1": { times: 2, best: 800, most: 800, accuracy: 100, lastOn: today },
      "level-3": { times: 1, best: 650, most: 800, accuracy: 90, lastOn: today },
      write: { times: 1, best: 0, most: 0, accuracy: 0, lastOn: today },
    });
    expect(progress.sessions.map((s) => s.mode)).toEqual(["level-3", "translate"]);
    expect(progress.unfinished["airport/level-2"].mode).toBe("level-2");
    // Cleaning it again changes nothing.
    expect(cleanProgress(progress)).toEqual(progress);
  });

  it("does not crash on items that are not in the lessons any more", () => {
    const lessons = [exampleLesson("airport", ["passport", "gate"])];
    const progress = cleanProgress(old);
    expect(Object.keys(progress.cards)).toHaveLength(1);
    expect(knownCards(progress, stepsById(lessons))).toEqual([]);
    expect(suggestNext(progress, lessons)).toMatchObject({ page: "level-2" });
  });

  it("reads three times now, because reading once was only the old default", () => {
    const settings = { voice: null, rate: 1.3, repeats: 1, sounds: false, motion: "full", reviewMode: "hard" };
    expect(cleanSettings(upgradeSettings(settings))).toEqual({ ...settings, rate: 1.2, repeats: 3, reviewMode: "level-3" });
    expect(cleanSettings(upgradeSettings({ ...settings, repeats: 2 })).repeats).toBe(2);
    const read = readBackup(JSON.stringify({ app: "quillcrest", version: 1, progress: old, settings }));
    // It knew no exercises, so the ones in the browser must stay.
    expect(read).toMatchObject({ backup: { settings: { repeats: 3 }, progress: cleanProgress(old), exercises: null } });
  });

  it("keeps one reading when it was chosen in this version", () => {
    const settings = { ...DEFAULT_SETTINGS, repeats: 1 as const };
    const read = readBackup(makeBackup({ progress: EMPTY_PROGRESS, settings, exercises: [], ...noMovies }, new Date()));
    expect(read).toMatchObject({ backup: { settings: { repeats: 1 } } });
  });
});

describe("damaged data", () => {
  it("becomes empty progress when nothing can be used", () => {
    for (const raw of [null, 5, "x", [], {}, { sessions: "no", cards: [], activity: 3 }]) {
      expect(cleanProgress(raw)).toEqual(EMPTY_PROGRESS);
    }
  });

  it("keeps the good parts and leaves out the bad ones", () => {
    const good = fullProgress();
    const damaged = JSON.parse(JSON.stringify(good));
    damaged.sessions.push({ day: today }, null, { ...good.sessions[0], words: "8" });
    damaged.cards["bad/step"] = { ...good.cards["airport/luggage"], step: 9 };
    damaged.cards["bad/date"] = { ...good.cards["airport/luggage"], due: "tomorrow" };
    damaged.activity["yesterday"] = { ms: 1, items: 1 };
    damaged.activity["2026-12-24"] = { ms: -5, items: 1 };
    damaged.missed.x = { word: "x" };
    damaged.learned.gate = "yesterday";
    damaged.learned.exam = 5;
    damaged.writings.push({ ...good.writings[0], rating: 7 });
    damaged.modes.airport.expert = { times: 1 };
    damaged.unfinished["airport/level-3"].results.push({ itemId: "x" });
    expect(cleanProgress(damaged)).toEqual({ ...good, unfinished: {} });
  });

  it("uses normal settings for values that do not fit", () => {
    expect(cleanSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(cleanSettings({ rate: "fast", repeats: 9, sounds: "yes", motion: "fast", reviewMode: "write", voice: 3 })).toEqual(DEFAULT_SETTINGS);
    expect(cleanSettings({ rate: 0.8, repeats: 5, motion: "reduce" })).toMatchObject({ rate: 0.8, repeats: 5, motion: "reduce" });
    expect(cleanSettings({ rate: 40 }).rate).toBe(1.2);
    expect(cleanSettings({ rate: 0.1 }).rate).toBe(0.6);
  });
});
