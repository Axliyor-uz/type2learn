import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanExercises, exerciseFileName, exerciseText, putExercise, removeExercise, renameExercise, restoreExercise,
  withFreeId,
} from "@/lib/exercises";
import { readLesson, type LessonFile } from "@/lib/lesson-file";
import { allLessons, firstWords, practiceHref, sizeOf } from "@/lib/lessons";
import {
  EMPTY_PROGRESS, finishLearn, firstPage, knownCards, recordAnswer, recordSession, stepsById, suggestNext, toggleSaved,
} from "@/lib/progress";
import { cleanProgress } from "@/lib/transfer";
import { saveExercises, useExercises } from "@/store/exercises";
import { exampleItem } from "./example";

const today = "2026-12-25";
const file = (id: string, title = id): LessonFile => ({ version: 1, id, title, level: "B1", items: [exampleItem()] });
const ids = (files: readonly LessonFile[]) => files.map(({ id }) => id).join();
const [a, b, c] = ["a", "b", "c"].map((id) => file(id));

describe("the list of exercises", () => {
  it("gets a new exercise at the end", () => {
    expect(ids(putExercise([a, b], c))).toBe("a,b,c");
  });

  it("replaces an exercise with the same id in its place", () => {
    const next = putExercise([a, b, c], file("b", "Better"));
    expect(next.map(({ title }) => title)).toEqual(["a", "Better", "c"]);
  });

  it("keeps both with a new id and a number in the title", () => {
    const taken = new Set(["words", "words-2"]);
    expect(withFreeId(file("words", "My words"), new Set(["words"]))).toMatchObject({ id: "words-2", title: "My words (2)" });
    expect(withFreeId(file("words", "My words"), taken)).toMatchObject({ id: "words-3", title: "My words (3)" });
  });

  it("changes only the title when it is renamed", () => {
    expect(renameExercise([a, b], "b", "New")).toEqual([a, { ...b, title: "New" }]);
  });

  it("brings a deleted exercise back to its place", () => {
    const without = removeExercise([a, b, c], "b");
    expect(ids(without)).toBe("a,c");
    expect(ids(restoreExercise(without, b, 1))).toBe("a,b,c");
    // It was imported again before the click on Undo.
    expect(restoreExercise([a, c, file("b", "New")], b, 1).map(({ title }) => title)).toEqual(["a", "c", "New"]);
  });

  it("keeps only good exercises from damaged data", () => {
    const damaged = { ...b, items: [{ ...b.items[0], uzbek: "" }] };
    expect(cleanExercises([a, damaged, null, "x", c, file("a", "Second")])).toEqual([a, c]);
    for (const wrong of [undefined, null, {}, "text", 5]) expect(cleanExercises(wrong)).toEqual([]);
  });
});

describe("export", () => {
  it("gives a file that can be imported again", () => {
    const full = {
      ...file("x"),
      items: [exampleItem({ acceptedSentences: ["Friday is the deadline."], note: 'Say "the".' })],
      mixedSentences: [{ sentence: "We met the deadline.", sentenceUzbek: "Muddatga ulgurdik." }],
    };
    expect(readLesson(exerciseText(full))).toEqual({ file: full, notUsed: [] });
  });

  it("has a safe file name", () => {
    expect(exerciseFileName({ id: "university-words-01" })).toBe("university-words-01.json");
    expect(exerciseFileName({ id: "Unit 3 / oʻqish: a?" })).toBe("Unit-3-oʻqish-a-.json");
  });
});

describe("imported exercises and lessons together", () => {
  it("come first, and win when a lesson has the same id", () => {
    const lessons = allLessons([a, b], [c, file("a", "Mine")]);
    expect(lessons.map(({ title, imported }) => [title, imported])).toEqual([["c", true], ["Mine", true], ["b", false]]);
    expect(allLessons([a, b], []).map(({ imported }) => imported)).toEqual([false, false]);
  });

  it("do not change the numbers of the units", () => {
    expect(allLessons([a, b, c], [file("b", "Mine")]).map(({ id, unit }) => [id, unit])).toEqual([["b", undefined], ["a", 1], ["c", 3]]);
  });

  it("have an address that works with every id", () => {
    expect(practiceHref({ id: "airport", imported: false }, "level-1")).toBe("/practice/airport/level-1");
    expect(practiceHref({ id: "airport", imported: false }, "learn")).toBe("/practice/airport/learn");
    expect(practiceHref({ id: "words", imported: true }, "learn")).toBe("/practice/imported?id=words&mode=learn");
    for (const id of ["university-words-01", "Unit 3 & 4/oʻqish?", "50%+", "constructor", "__proto__"]) {
      const url = new URL(practiceHref({ id, imported: true }, "level-2"), "http://localhost");
      expect([url.pathname, url.searchParams.get("id"), url.searchParams.get("mode")]).toEqual(["/practice/imported", id, "level-2"]);
    }
  });

  it("show their first words", () => {
    const items = ["one", "two", "three"].map((word) => exampleItem({ word }));
    expect(firstWords(items)).toBe("one, two, three");
    expect(firstWords(items, 2)).toBe("one, two, and 1 more word");
    expect(firstWords(items, 1)).toBe("one, and 2 more words");
  });

  it("show their size", () => {
    const mixed = { sentence: "We met the deadline.", sentenceUzbek: "Muddatga ulgurdik." };
    expect(sizeOf(a)).toBe("1 item");
    expect(sizeOf({ ...a, mixedSentences: [] })).toBe("1 item");
    expect(sizeOf({ items: [exampleItem(), exampleItem()], mixedSentences: [mixed] })).toBe("2 items and 1 mixed sentence");
    expect(sizeOf({ ...a, mixedSentences: [mixed, mixed] })).toBe("1 item and 2 mixed sentences");
  });
});

describe("progress of an imported exercise", () => {
  const result = { itemId: "", outcome: "retry", words: 1, wordsRight: 0, missed: ["constructor"], chars: 11, typingMs: 900 } as const;

  it("works with ids and words that JavaScript knows itself", () => {
    for (const id of ["constructor", "__proto__", "toString"]) {
      const exercise = { ...file(id), items: [exampleItem({ word: "constructor", sentence: "The constructor is here.", formInSentence: "constructor" })] };
      const lessons = allLessons([a], [exercise]);
      const [step] = lessons[0].steps;
      expect(firstPage(EMPTY_PROGRESS, lessons[0])).toBe("learn");
      expect(firstPage(cleanProgress(JSON.parse(JSON.stringify(finishLearn(EMPTY_PROGRESS, id, today)))), lessons[0])).toBe("level-1");
      let progress = recordAnswer(EMPTY_PROGRESS, { result: { ...result, missed: ["constructor"], itemId: step.id }, kind: "lesson", today, ms: 1 });
      progress = toggleSaved(progress, lessons[0].steps[1].id, today);
      progress = recordSession(progress, { kind: "lesson", lessonId: id, mode: "level-1", results: [{ ...result, missed: [], itemId: step.id }], at: 1, today });
      const saved = JSON.parse(JSON.stringify({ ...progress, lastLesson: id }));
      expect(saved.missed.constructor).toMatchObject({ count: 1 });
      expect(knownCards(saved, stepsById(lessons))).toHaveLength(2);
      expect(suggestNext(saved, lessons)).toMatchObject({ page: "level-2", lesson: { id } });
    }
  });

  it("waits when the exercise is deleted, and is there again when it comes back", () => {
    const lessons = allLessons([a], [b]);
    const progress = { ...toggleSaved(EMPTY_PROGRESS, lessons[0].steps[0].id, today), lastLesson: "b" };
    expect(knownCards(progress, stepsById(allLessons([a], [])))).toEqual([]);
    expect(suggestNext(progress, allLessons([a], []))).toMatchObject({ lesson: { id: "a" }, reason: "next-lesson" });
    expect(knownCards(progress, stepsById(lessons))).toHaveLength(1);
  });
});

describe("saving", () => {
  let room = 0;
  const data = new Map<string, string>();
  const saved = () => JSON.parse(data.get("quillcrest:exercises") ?? "null")?.state.exercises ?? null;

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
    useExercises.setState({ exercises: [] });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("writes the exercises to the browser", async () => {
    expect(saveExercises((now) => putExercise(now, a))).toBe(true);
    expect(saved()).toEqual([a]);
    await useExercises.persist.rehydrate();
    expect(useExercises.getState().exercises).toEqual([a]);
  });

  it("changes nothing when the browser has no room", () => {
    saveExercises((now) => putExercise(now, a));
    room = data.get("quillcrest:exercises")!.length;
    expect(saveExercises((now) => putExercise(now, b))).toBe(false);
    expect(useExercises.getState().exercises).toEqual([a]);
    expect(saved()).toEqual([a]);
  });

  it("leaves out an exercise that was damaged in the browser", async () => {
    data.set("quillcrest:exercises", JSON.stringify({ state: { exercises: [{ ...a, level: "C9" }, b] }, version: 1 }));
    await useExercises.persist.rehydrate();
    expect(useExercises.getState().exercises).toEqual([b]);
  });
});
