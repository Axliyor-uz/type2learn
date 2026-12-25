import { describe, expect, it } from "vitest";
import { loadLessons } from "@/lib/load-lessons";
import { practiceText } from "@/lib/practice-text";

describe("practiceText", () => {
  const lessons = loadLessons();
  const textOf = (title: string) =>
    lessons.find((lesson) => lesson.title === title)!.items.map((item) => item.sentence).join(" ");

  it("gives the sentences of an A2 lesson for easy", () => {
    expect(practiceText(lessons, "easy", () => 0)).toBe(textOf("Daily routine"));
    expect(practiceText(lessons, "easy", () => 0.99)).toBe(textOf("At the airport"));
  });

  it("gives the sentences of a B1 or B2 lesson for hard", () => {
    expect(practiceText(lessons, "hard", () => 0)).toBe(textOf("University life"));
    expect(practiceText(lessons, "hard", () => 0.99)).toBe(textOf("Job interview"));
  });

  it("says so when no lesson fits", () => {
    expect(practiceText([], "easy")).toBe("There is no easy lesson yet.");
  });
});
