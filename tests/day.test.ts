import { describe, expect, it } from "vitest";
import { addDays, dayKey, daysBetween, isDayKey, streak } from "@/lib/day";

describe("days", () => {
  it("uses the local date, also late in the evening", () => {
    expect(dayKey(new Date(2026, 11, 25, 23, 59))).toBe("2026-12-25");
    expect(dayKey(new Date(2027, 0, 1, 0, 0))).toBe("2027-01-01");
  });

  it("moves over months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-12-25", "2027-01-24")).toBe(30);
  });

  it("knows real dates", () => {
    expect(isDayKey("2026-12-25")).toBe(true);
    for (const bad of ["2026-02-30", "2026-13-01", "25.12.2026", "", null, 5]) {
      expect(isDayKey(bad)).toBe(false);
    }
  });
});

describe("streak", () => {
  const today = "2026-12-25";

  it("counts days in a row up to today", () => {
    expect(streak(new Set(["2026-12-23", "2026-12-24", "2026-12-25"]), today)).toBe(3);
  });

  it("is not lost before today is over", () => {
    expect(streak(new Set(["2026-12-23", "2026-12-24"]), today)).toBe(2);
  });

  it("starts again after a missed day", () => {
    expect(streak(new Set(["2026-12-22", "2026-12-23"]), today)).toBe(0);
    expect(streak(new Set(["2026-12-22", "2026-12-23", "2026-12-25"]), today)).toBe(1);
    expect(streak(new Set(), today)).toBe(0);
  });
});
