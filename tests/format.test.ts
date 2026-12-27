import { describe, expect, it } from "vitest";
import { clock, longDay, movieClock, plural, readClock, shortDay, whenDue, wholeMinutes } from "@/lib/format";

describe("format", () => {
  it("shows and reads times in a movie", () => {
    expect([0, 27, 2100, 3753].map(movieClock)).toEqual(["0:00:00", "0:00:27", "0:35:00", "1:02:33"]);
    expect(["35:00", "0:35:00", " 1:02:33 ", "0:05", "90:00"].map(readClock)).toEqual([2100, 2100, 3753, 5, 5400]);
    expect(["", "35", "0:3", "1:60", "1:75:00", "1:2:33", "a:10", "-1:00", "1:02:33:4"].map(readClock)).toEqual(Array(9).fill(null));
  });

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
