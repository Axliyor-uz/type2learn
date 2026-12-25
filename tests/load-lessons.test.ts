import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PROMPT_EXAMPLE } from "@/lib/ai-prompt";
import { exerciseText } from "@/lib/exercises";
import { loadLessons } from "@/lib/load-lessons";

/** A project folder that has only lessons. */
let folder: string;
const put = (name: string, text: string) => writeFileSync(path.join(folder, "data", "lessons", name), text);
const second = { ...PROMPT_EXAMPLE, id: "project-words-2" };

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "quillcrest-lessons-"));
  mkdirSync(path.join(folder, "data", "lessons"), { recursive: true });
  vi.spyOn(process, "cwd").mockReturnValue(folder);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(folder, { recursive: true });
});

describe("the files in data/lessons", () => {
  it("are read in the order of their names", () => {
    put("02-second.json", exerciseText(second));
    put("01-first.json", exerciseText(PROMPT_EXAMPLE));
    put("notes.txt", "This is not a lesson.");
    expect(loadLessons()).toEqual([PROMPT_EXAMPLE, second]);
  });

  it.each([
    ["a mistake", exerciseText(PROMPT_EXAMPLE).replace('"B1"', '"C1"'), "“level”: Use A2, B1 or B2."],
    ["a second exercise", exerciseText(PROMPT_EXAMPLE) + exerciseText(second), "This file has more than one exercise."],
    ["an id that is no address", exerciseText({ ...second, id: "project words" }), "“id” is part of the address."],
    ["an id that is not new", exerciseText(PROMPT_EXAMPLE), "Another file already has the id “project-words-1”."],
  ])("stop the app with a clear message: %s", (_, text, message) => {
    put("01-first.json", exerciseText(PROMPT_EXAMPLE));
    put("02-second.json", text);
    expect(loadLessons).toThrow(`Please fix data/lessons/02-second.json:\n  - ${message}`);
  });
});
