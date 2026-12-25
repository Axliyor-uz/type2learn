/** Numbers for the Stats page. Pure functions. */
import { addDays, daysBetween } from "./day";
import type { MissedWord, Progress, SessionRecord } from "./progress";
import { accuracy, addTotals, wordsPerMinute } from "./scoring";
import type { DayKey, PracticeMode } from "./types";

export interface DayStats {
  day: DayKey;
  accuracy: number;
  /** null when nothing was typed that day, for example only shown answers. */
  wpm: number | null;
  rounds: number;
}

export function filterSessions(
  sessions: readonly SessionRecord[],
  filter: { today: DayKey; days: number | null; mode: PracticeMode | null },
): SessionRecord[] {
  const from = filter.days === null ? "" : addDays(filter.today, 1 - filter.days);
  return sessions.filter(
    (session) => session.day >= from && (filter.mode === null || session.mode === filter.mode),
  );
}

/** One entry for each day with practice. Long rounds weigh more than short ones. */
export function statsByDay(sessions: readonly SessionRecord[]): DayStats[] {
  const days = new Map<DayKey, SessionRecord[]>();
  for (const session of sessions) {
    days.set(session.day, [...(days.get(session.day) ?? []), session]);
  }
  return [...days]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, list]) => {
      const totals = addTotals(list);
      return {
        day,
        accuracy: accuracy(totals),
        wpm: totals.typingMs > 0 ? wordsPerMinute(totals) : null,
        rounds: list.length,
      };
    });
}

/** Days for the bottom of a chart: the first, the last, and some evenly between them. */
export function dayTicks(from: DayKey, to: DayKey, most: number): DayKey[] {
  const span = daysBetween(from, to);
  const steps = Math.min(most - 1, span);
  if (steps < 1) return [to];
  return Array.from({ length: steps + 1 }, (_, i) => addDays(from, Math.round((i * span) / steps)));
}

/** Round numbers from zero to just over the largest value, five at most. */
export function roundTicks(largest: number): number[] {
  const step = [5, 10, 20, 25, 50, 100, 200, 500].find((size) => largest <= size * 4) ?? 1000;
  const steps = Math.max(1, Math.ceil(largest / step));
  return Array.from({ length: steps + 1 }, (_, i) => i * step);
}

export function mostMissed(missed: Progress["missed"], limit: number): MissedWord[] {
  return Object.values(missed)
    .sort((a, b) => b.count - a.count || (a.lastOn < b.lastOn ? 1 : -1) || a.word.localeCompare(b.word))
    .slice(0, limit);
}
