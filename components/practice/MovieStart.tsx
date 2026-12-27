"use client";

import { TextInput } from "@astryxdesign/core/TextInput";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { SmallButton } from "@/components/SmallButton";
import { Timeline } from "@/components/Timeline";
import { movieClock, plural, readClock } from "@/lib/format";
import { MODE_INFO, MOVIE_ABOUT } from "@/lib/modes";
import { nextPart, openRound, sameTimes, type OpenRound } from "@/lib/movie-progress";
import {
  finishedTimes,
  isSameFile,
  lastMinutes,
  movieEnd,
  partName,
  roundBetween,
  type Movie,
  type Round,
} from "@/lib/movies";
import type { MovieMode } from "@/lib/types";
import { useMovieProgress } from "@/store/movies";

export interface RoundChoice {
  /** null: there is no line between the times. */
  round: Round | null;
  /** The round was left in the middle, so it goes on from there. */
  open: OpenRound | null;
  /** Lines of another round that ends when this one starts. */
  ending: number;
  /** For the normal choice. */
  part: Round;
  own: boolean;
  start: number;
  stop: number;
  end: number;
  finished: { start: number; end: number }[];
  setOwn: (own: boolean) => void;
  setTimes: (times: Partial<Pick<Round, "start" | "stop">>) => void;
}

/** What the learner chooses before the start: a part, or two times. `first` is the round of the address. */
export function useRoundChoice(movie: Movie, mode: MovieMode, first: Round, fileMs: number | null): RoundChoice {
  const progress = useMovieProgress((state) => state.progress);
  const [own, setOwn] = useState(first.part === null);
  const [chosen, setChosen] = useState({ start: first.start, stop: first.stop });
  const saved = openRound(progress, movie, mode);
  const part = first.part === null ? nextPart(progress, movie, mode) : first;
  const end = movieEnd(movie, fileMs);

  // The times of an address can be after the end of the movie. Only the file knows that.
  const most = fileMs ?? Infinity;
  const times = own ? chosen : part;
  const open = saved && sameTimes(saved, times) ? saved : null;
  const start = Math.min(times.start, most);
  const stop = Math.min(times.stop, most);
  const length = sameTimes(first, times) ? first.length : stop - start;
  const round = open ?? (own ? (stop > start ? roundBetween(movie, { start, stop, length }) : null) : part);
  return {
    round,
    open,
    ending: saved && !open ? saved.results.length : 0,
    part,
    own,
    start,
    stop,
    end,
    finished: finishedTimes(movie, progress[movie.id]?.[mode]?.lines ?? []),
    setOwn,
    setTimes: (change) => {
      const next = { start, stop, ...change };
      setChosen({ start: Math.min(end, Math.max(0, next.start)), stop: Math.min(end, Math.max(0, next.stop)) });
    },
  };
}

/** The round was left after some lines, so it does not start again from its first line. */
export const goesOn = ({ open }: RoundChoice): boolean => open !== null && open.results.length > 0;

/** What the round has, or why it cannot start. */
export function aboutRound({ round, open, start, stop }: RoundChoice): string {
  if (!round) return stop > start ? "Nobody speaks between these times." : "The stop time must be after the start time.";
  const lines = plural(round.to - round.from, "line");
  return open && open.results.length > 0
    ? `You did ${open.results.length} of ${lines} in this round.`
    : `${lines}. The movie stops after each one.`;
}

export interface MovieStartProps {
  movie: Movie;
  mode: MovieMode;
  file: File | null;
  choice: RoundChoice;
  /** Opens the file, or starts the round. */
  onBegin: () => void;
  /** Plays the movie without stopping. */
  onWatch: () => void;
  /** Does an open round again from its first line. */
  onAgain: () => void;
  onOpenFile: () => void;
  /** Shows the picture of the movie at this time. */
  onShow: (ms: number) => void;
}

/** The screen before a round: the movie file, and which lines to practise. */
export function MovieStart({ movie, mode, file, choice, onBegin, onWatch, onAgain, onOpenFile, onShow }: MovieStartProps) {
  const { round, own, part } = choice;
  return (
    <section className="mx-auto flex w-full max-w-3xl shrink-0 animate-open flex-col items-center py-3 text-center">
      {!file && <h2 className="text-4xl font-semibold tracking-tight">{MODE_INFO[mode].name}</h2>}
      <p className={file ? "text-paper-soft" : "mt-3 text-lg text-paper-soft"}>{MOVIE_ABOUT[mode]}</p>
      <div className="mt-3">
        <Choice
          label="What to practise"
          hideLabel
          value={own ? "times" : "part"}
          options={[
            { value: "part", label: partName(movie, part.part!) },
            { value: "times", label: "Choose the times" },
          ]}
          onChange={(value) => choice.setOwn(value === "times")}
        />
      </div>
      {own && <Times movie={movie} choice={choice} onBegin={onBegin} onShow={onShow} />}
      <p className="mt-3 text-pretty text-paper-soft" aria-live="polite">
        {aboutRound(choice)}
      </p>
      <EndingRound choice={choice} />
      {!file && (
        <p className="mt-3 max-w-xl text-pretty text-paper-soft">
          {movie.file ? (
            <>
              Open <b className="break-words font-semibold text-paper">{movie.file.name}</b> again. A browser forgets the file
              when the page is closed or loaded again.
            </>
          ) : (
            "Open the movie file on your computer. It stays there: nothing is sent."
          )}
        </p>
      )}
      {file && <OtherFile movie={movie} file={file} />}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <Button kind="main" size="lg" shortcut="Enter" disabled={file !== null && !round} onClick={onBegin}>
          {!file ? "Open the movie file" : goesOn(choice) ? "Continue" : "Practise"}
        </Button>
        {file && (
          <Button size="lg" shortcut="Ctrl+Enter" onClick={onWatch}>
            Watch
          </Button>
        )}
        {file && goesOn(choice) && (
          <Button size="lg" onClick={onAgain}>
            Start this round again
          </Button>
        )}
      </div>
      {file && (
        <div className="mt-2 flex max-w-full items-center justify-center gap-x-2 text-sm text-paper-soft">
          <span className="min-w-0 truncate">{file.name}</span>
          <SmallButton label="Open another file" onClick={onOpenFile}>
            Open another file
          </SmallButton>
        </div>
      )}
    </section>
  );
}

/** Only one round can be open, so the start of this one ends the other. */
export function EndingRound({ choice: { round, ending } }: { choice: RoundChoice }) {
  if (!round || ending === 0) return null;
  return (
    <p className="mt-1 text-pretty text-sm text-paper-soft">
      Another round is open. It ends when you start this one, and its {plural(ending, "finished line")} stay finished.
    </p>
  );
}

/** A warning, when it is not the file from the last time. */
export function OtherFile({ movie, file }: { movie: Movie; file: File }) {
  if (isSameFile(movie.file, file)) return null;
  return (
    <p role="alert" className="mt-1 text-pretty text-crest">
      This is not the file from the last time ({movie.file!.name}). Is it the right movie?
    </p>
  );
}

/** The two times, as text and on the bar. Both always show the same. */
function Times({ movie, choice, onBegin, onShow }: Pick<MovieStartProps, "movie" | "choice" | "onBegin" | "onShow">) {
  const { start, stop, end, finished, setTimes } = choice;
  const put = (times: Partial<Pick<Round, "start" | "stop">>, show: number) => {
    setTimes(times);
    onShow(show);
  };
  return (
    <div className="mt-3 w-full">
      <Timeline
        length={end}
        finished={finished}
        handles={[
          {
            label: "Start of the round",
            at: start,
            // The handles never go over each other.
            onMove: (ms) => setTimes({ start: Math.min(ms, stop - 1000) }),
            onLetGo: (ms) => put({ start: Math.min(ms, stop - 1000) }, Math.min(ms, stop - 1000)),
          },
          {
            label: "Stop of the round",
            at: stop,
            onMove: (ms) => setTimes({ stop: Math.max(ms, start + 1000) }),
            onLetGo: (ms) => put({ stop: Math.max(ms, start + 1000) }, Math.max(ms, start + 1000)),
          },
        ]}
      />
      <div className="mt-2 flex flex-wrap items-start justify-center gap-x-3 gap-y-2">
        <TimeField label="Start at" at={start} onChange={(ms) => put({ start: ms }, ms)} onEnter={onBegin} />
        <TimeField label="Stop at" at={stop} onChange={(ms) => put({ stop: ms }, ms)} onEnter={onBegin} />
        <Button onClick={() => put({ stop: end }, start)}>To the end</Button>
        <Button
          onClick={() => {
            const last = lastMinutes(movie, end);
            put(last, last.start);
          }}
        >
          Last 20 minutes
        </Button>
      </div>
    </div>
  );
}

function TimeField({ label, at, onChange, onEnter }: { label: string; at: number; onChange: (ms: number) => void; onEnter: () => void }) {
  /** What the learner types, until the field is left. */
  const [text, setText] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const wrong = text !== null && readClock(text) === null;
  return (
    <div className="w-44 text-left">
      <div className="flex items-center gap-2">
        <span aria-hidden className="shrink-0 text-sm text-paper-soft">
          {label}
        </span>
        <TextInput
          label={label}
          isLabelHidden
          value={text ?? movieClock(Math.floor(at / 1000))}
          onChange={(typed) => {
            setText(typed);
            setChecked(false);
            const seconds = readClock(typed);
            if (seconds !== null) onChange(seconds * 1000);
          }}
          onFocus={(event) => (event.target as HTMLInputElement).select()}
          onBlur={() => {
            if (wrong) setChecked(true);
            else setText(null);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (wrong) setChecked(true);
            else onEnter();
          }}
          autoComplete="off"
        />
      </div>
      {wrong && checked && (
        <p role="alert" className="mt-1 text-sm text-bad">
          Write a time like 0:35:00.
        </p>
      )}
    </div>
  );
}
