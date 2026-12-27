import { dayDate, daysBetween } from "./day";
import type { DayKey } from "./types";

/** 84 gives "1:24". */
export function clock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

/** 2100 gives "0:35:00", for times in a movie. */
export function movieClock(seconds: number): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${Math.floor(seconds / 3600)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}

/** Reads "0:35:00", "35:00" and "1:02:33" as seconds. null: this is not a time. */
export function readClock(text: string): number | null {
  const match = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/.exec(text.trim());
  if (!match || (match[1] !== undefined && !/^[0-5]\d$/.test(match[2]))) return null;
  const [hours, minutes, seconds] = [match[1] ?? 0, match[2], match[3]].map(Number);
  return hours * 3600 + minutes * 60 + seconds;
}

/** plural(1, "word") gives "1 word", plural(2, "word") gives "2 words". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Whole minutes. A short practice still counts as one minute. */
export function wholeMinutes(ms: number): number {
  return ms > 0 ? Math.max(1, Math.round(ms / 60_000)) : 0;
}

/** "25 December", and with the year when it is not this year. */
export function longDay(day: DayKey, today: DayKey): string {
  return dayDate(day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });
}

/** "14:05" */
export function clockTime(at: Date): string {
  return at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** "25 Dec", for charts. */
export function shortDay(day: DayKey): string {
  return dayDate(day).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** "today", "tomorrow", "in 3 days". Days in the past are due today. */
export function whenDue(day: DayKey, today: DayKey): string {
  const days = daysBetween(today, day);
  if (days <= 0) return "today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
}
