"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/Button";
import { LineChart } from "@/components/charts/LineChart";
import { Choice } from "@/components/Choice";
import { useToday } from "@/hooks/useToday";
import { addDays } from "@/lib/day";
import { longDay, plural } from "@/lib/format";
import { MODE_INFO } from "@/lib/modes";
import type { MissedWord } from "@/lib/progress";
import { accuracy, addTotals, wordsPerMinute } from "@/lib/scoring";
import { filterSessions, mostMissed, roundTicks, statsByDay, type DayStats } from "@/lib/stats";
import { PRACTICE_MODES, type DayKey, type PracticeMode } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";

const PERIODS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: null, label: "All time" },
] as const;

const MODE_OPTIONS = [
  { value: null, label: "All modes" },
  ...PRACTICE_MODES.map((value) => ({ value, label: MODE_INFO[value].name })),
];

const MOST_WORDS = 10;

export function StatsView() {
  const ready = useSavedDataReady();
  const today = useToday();
  if (!ready) return <div aria-busy className="min-h-96" />;
  return <Stats today={today} />;
}

function Stats({ today }: { today: DayKey }) {
  const all = useProgress((progress) => progress.sessions);
  const missed = useProgress((progress) => progress.missed);
  const [days, setDays] = useState<(typeof PERIODS)[number]["value"]>(30);
  const [mode, setMode] = useState<PracticeMode | null>(null);

  const words = mostMissed(missed, MOST_WORDS);
  const sessions = filterSessions(all, { today, days, mode });
  const list = statsByDay(sessions);

  return (
    <div className="animate-open">
      {all.length === 0 ? (
        <div className="mt-10 border-t border-line pt-8">
          <h2 className="text-2xl font-semibold">No numbers yet</h2>
          <p className="mt-2 max-w-[52ch] text-paper-soft">
            Finish a lesson, and your accuracy and speed appear here.
          </p>
          <ButtonLink href="/lessons" kind="main" className="mt-6">
            Choose a lesson
          </ButtonLink>
        </div>
      ) : (
        <section aria-label="Accuracy and speed" className="mt-8">
          <div className="flex flex-wrap gap-x-4 gap-y-3">
            <Choice label="Time" hideLabel value={days} options={PERIODS} onChange={setDays} />
            <Choice label="Mode" hideLabel value={mode} options={MODE_OPTIONS} onChange={setMode} />
          </div>
          {list.length === 0 ? (
            <p className="mt-8 border-t border-line pt-8 text-paper-soft">
              No finished rounds here. Choose a longer time or another mode.
            </p>
          ) : (
            <Charts
              list={list}
              totals={addTotals(sessions)}
              rounds={sessions.length}
              from={days === null ? list[0].day : addDays(today, 1 - days)}
              today={today}
            />
          )}
        </section>
      )}
      {words.length > 0 && <MissedWords words={words} />}
    </div>
  );
}

function Charts({
  list,
  totals,
  rounds,
  from,
  today,
}: {
  list: readonly DayStats[];
  totals: { words: number; wordsRight: number; chars: number; typingMs: number };
  rounds: number;
  from: DayKey;
  today: DayKey;
}) {
  const speeds = list.flatMap(({ day, wpm }) => (wpm === null ? [] : [{ day, value: wpm }]));
  const lowest = Math.min(...list.map((day) => day.accuracy));
  return (
    <>
      <p className="mt-5 text-sm text-paper-soft">
        {plural(rounds, "finished round")} on {plural(list.length, "day")}
      </p>
      <div className="mt-8 grid gap-x-12 gap-y-12 xl:grid-cols-2">
        <Figure title="Accuracy" value={`${accuracy(totals)}%`} about="of the words were right on the first check">
          <LineChart
            label="Accuracy in percent"
            points={list.map(({ day, accuracy }) => ({ day, value: accuracy }))}
            from={from}
            to={today}
            ticks={lowest < 50 ? [0, 25, 50, 75, 100] : [50, 75, 100]}
            format={(value) => `${value}%`}
            color="var(--color-chart-accuracy)"
          />
        </Figure>
        {speeds.length > 0 && (
          <Figure title="Speed" value={String(wordsPerMinute(totals))} about="words per minute">
            <LineChart
              label="Speed in words per minute"
              points={speeds}
              from={from}
              to={today}
              ticks={roundTicks(Math.max(...speeds.map((speed) => speed.value)))}
              format={String}
              color="var(--color-chart-speed)"
            />
          </Figure>
        )}
      </div>
      <details className="mt-8">
        <summary className="w-fit rounded text-sm font-medium text-paper-soft hover:text-paper">
          Show the numbers in a table
        </summary>
        <div className="mt-4 max-h-96 max-w-2xl overflow-y-auto" tabIndex={0} role="region" aria-label="Numbers for each day">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="sticky top-0 bg-ink text-paper-soft">
              <tr>
                {["Day", "Accuracy", "Words per minute", "Rounds"].map((name) => (
                  <th key={name} scope="col" className="py-2 pr-4 font-medium">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...list].reverse().map(({ day, accuracy, wpm, rounds }) => (
                <tr key={day} className="border-t border-line">
                  <th scope="row" className="py-2 pr-4 font-normal">
                    {longDay(day, today)}
                  </th>
                  <td className="py-2 pr-4">{accuracy}%</td>
                  <td className="py-2 pr-4">{wpm ?? "–"}</td>
                  <td className="py-2 pr-4">{rounds}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function Figure({
  title,
  value,
  about,
  children,
}: {
  title: string;
  value: string;
  about: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="min-w-0">
      <figcaption>
        <h2 className="font-semibold">{title}</h2>
        <p className="mb-4 mt-1 text-paper-soft">
          <span className="mr-1 text-3xl font-semibold tracking-tight text-paper">{value}</span> {about}
        </p>
      </figcaption>
      {children}
    </figure>
  );
}

function MissedWords({ words }: { words: readonly MissedWord[] }) {
  const most = words[0].count;
  return (
    <section className="mt-14 border-t border-line pt-8">
      <h2 className="font-semibold">Most missed words</h2>
      <p className="mt-1 text-sm text-paper-soft">All time and all modes. The number says how often.</p>
      <ol className="mt-5 grid max-w-2xl gap-1.5">
        {words.map(({ word, count }) => (
          <li key={word} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3">
            <span className="truncate font-lesson text-lg leading-snug">{word}</span>
            <span className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="h-4 rounded-r-[4px] bg-chart-accuracy"
                style={{ width: `calc((100% - 3rem) * ${count / most})` }}
              />
              <span className="text-sm font-semibold tabular-nums">{count}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
