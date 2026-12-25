import type { DayKey } from "./types";

/** Days are local calendar days, so "tomorrow" always starts at midnight. */
export function dayKey(date: Date = new Date()): DayKey {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Noon, so clock changes in spring and autumn cannot move the day. */
export function dayDate(day: DayKey): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 12);
}

export function addDays(day: DayKey, count: number): DayKey {
  const date = dayDate(day);
  date.setDate(date.getDate() + count);
  return dayKey(date);
}

export function daysBetween(from: DayKey, to: DayKey): number {
  return Math.round((dayDate(to).getTime() - dayDate(from).getTime()) / 86_400_000);
}

export function isDayKey(value: unknown): value is DayKey {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    dayKey(dayDate(value)) === value
  );
}

/** Days in a row with practice. Today only counts once something is done. */
export function streak(activeDays: ReadonlySet<DayKey>, today: DayKey): number {
  let day = activeDays.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (activeDays.has(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}
