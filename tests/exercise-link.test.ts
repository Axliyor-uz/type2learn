import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/exercise/[code]/route";
import { PROMPT_EXAMPLE } from "@/lib/ai-prompt";
import { exerciseLink, isCode, newCode, openExerciseLink } from "@/lib/exercise-link";
import { findExercise, keepExercise } from "@/lib/exercise-store";
import { readLesson } from "@/lib/lesson-file";

/** The Import page asks the real route, without a server. */
const useRoute = () =>
  vi.stubGlobal("fetch", (address: string) =>
    GET(new Request(`http://localhost${address}`), { params: Promise.resolve({ code: address.split("/").at(-1)! }) }),
  );

afterEach(() => vi.unstubAllGlobals());

describe("the code in a link", () => {
  it("is short, easy to copy and always new", () => {
    const codes = Array.from({ length: 500 }, newCode);
    expect(new Set(codes).size).toBe(500);
    for (const code of codes) {
      expect(code).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
      expect(isCode(code)).toBe(true);
    }
  });

  it("is checked before the app looks for it", async () => {
    for (const wrong of ["", "abcd", "ABCD-efgh-jkmn", "abcd-efgh-jkm1", "abcd-efgh-jkmn-pqrs", "../../secret"]) {
      expect(isCode(wrong)).toBe(false);
      expect(await findExercise(wrong)).toBeNull();
    }
  });
});

describe("a link from an AI app", () => {
  it("gives the Import page the same exercise", async () => {
    useRoute();
    const link = exerciseLink("https://example.com", (await keepExercise(PROMPT_EXAMPLE))!);
    expect(link.startsWith("https://example.com/import#exercise=")).toBe(true);
    const result = await openExerciseLink(new URL(link).hash);
    expect(result && "text" in result && readLesson(result.text)).toEqual({ file: PROMPT_EXAMPLE, notUsed: [] });
  });

  it("says when it is old or wrong", async () => {
    useRoute();
    for (const hash of [`#exercise=${newCode()}`, "#exercise=abc", "#exercise="]) {
      expect(await openExerciseLink(hash)).toEqual({ problem: expect.stringContaining("Ask your AI app for a new link") });
    }
  });

  it("says when the server does not answer", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
    expect(await openExerciseLink(`#exercise=${newCode()}`)).toEqual({ problem: expect.stringContaining("Check your internet") });
  });

  it("leaves other addresses alone", async () => {
    expect(await openExerciseLink("")).toBeUndefined();
    expect(await openExerciseLink("#content")).toBeUndefined();
  });
});
