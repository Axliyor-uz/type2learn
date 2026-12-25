import { describe, expect, it } from "vitest";
import { clock, longDay, plural, shortDay, whenDue, wholeMinutes } from "@/lib/format";

describe("format", () => {
  it("writes times and counts", () => {
    expect(clock(84)).toBe("1:24");
    expect(plural(1, "word")).toBe("1 word");
    expect(plural(2, "answer")).toBe("2 answers");
    expect([0, 5_000, 80_000, 100_000].map(wholeMinutes)).toEqual([0, 1, 1, 2]);
  });

  it("writes days in simple words", () => {
    const today = "2026-12-25";
    expect(longDay("2026-12-24", today)).toBe("24 December");
    expect(longDay("2025-12-24", today)).toBe("24 December 2025");
    expect(shortDay("2026-01-05")).toBe("5 Jan");
    expect(["2026-12-20", "2026-12-25", "2026-12-26", "2027-01-08"].map((day) => whenDue(day, today))).toEqual([
      "today", "today", "tomorrow", "in 14 days",
    ]);
  });
});
