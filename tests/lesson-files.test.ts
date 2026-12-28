/** The browser loads all lessons from one file. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/lessons.json/route";
import { loadLessons } from "@/lib/load-lessons";
import { loadLessonFiles, useLessonFiles } from "@/store/lessons";

beforeEach(() => {
  useLessonFiles.setState({ files: null, failed: false });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the lessons in the browser", () => {
  it("are the same as in data/lessons", async () => {
    vi.stubGlobal("fetch", async () => GET());
    await loadLessonFiles();
    expect(useLessonFiles.getState()).toEqual({ files: loadLessons(), failed: false });
  });

  it("are loaded only once", async () => {
    const load = vi.fn(async () => GET());
    vi.stubGlobal("fetch", load);
    await Promise.all([loadLessonFiles(), loadLessonFiles()]);
    await loadLessonFiles();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["there is no network", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["the server has a problem", async () => new Response("", { status: 500 })],
    ["the answer is not JSON", async () => new Response("<html>")],
  ])("can be loaded again after %s", async (_, answer) => {
    vi.stubGlobal("fetch", answer);
    await loadLessonFiles();
    expect(useLessonFiles.getState()).toEqual({ files: null, failed: true });

    vi.stubGlobal("fetch", async () => GET());
    await loadLessonFiles();
    expect(useLessonFiles.getState()).toMatchObject({ failed: false });
    expect(useLessonFiles.getState().files).toHaveLength(loadLessons().length);
  });
});
