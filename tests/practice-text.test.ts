import { describe, expect, it } from "vitest";
import { loadLessons } from "@/lib/load-lessons";
import { practiceText } from "@/lib/practice-text";

describe("practiceText", () => {
  const lessons = loadLessons();
  const textsOf = (...levels: string[]) =>
    lessons.filter(({ level }) => levels.includes(level)).map(({ items }) => items.map((item) => item.sentence).join(" "));

  it("gives the sentences of an A2 lesson for easy", () => {
    expect(practiceText(lessons, "easy", () => 0)).toBe(textsOf("A2")[0]);
    expect(practiceText(lessons, "easy", () => 0.99)).toBe(textsOf("A2").at(-1));
  });

  it("gives the sentences of a B1 or B2 lesson for hard", () => {
    expect(practiceText(lessons, "hard", () => 0)).toBe(textsOf("B1", "B2")[0]);
    expect(practiceText(lessons, "hard", () => 0.99)).toBe(textsOf("B1", "B2").at(-1));
  });

  it("says so when no lesson fits", () => {
    expect(practiceText([], "easy")).toBe("There is no easy lesson yet.");
  });
});
