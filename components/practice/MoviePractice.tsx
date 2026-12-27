"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/Button";
import { MessagePage } from "@/components/MessagePage";
import { dayKey } from "@/lib/day";
import { MODE_INFO } from "@/lib/modes";
import { afterRound, endRound, openRound, recordLine, roundFor, startRound } from "@/lib/movie-progress";
import { movieHref, movieSteps, roundName, type Movie, type Round } from "@/lib/movies";
import { recordAnswer, recordSession } from "@/lib/progress";
import type { ItemResult } from "@/lib/scoring";
import { MOVIE_MODES, type MovieMode } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { saveMovieProgress, useMovieProgress, useMovies } from "@/store/movies";
import { useProgress } from "@/store/progress";
import { MovieRunner, type FinishedRound, type LineAnswer } from "./MovieRunner";
import { Results, type ResultAction } from "./Results";

/** Reads the movie, the times and the mode from the address. */
export function MoviePractice() {
  const params = useSearchParams();
  const ready = useSavedDataReady();
  const id = params.get("id") ?? "";
  const movie = useMovies(({ movies }) => movies.find((one) => one.id === id));
  if (!ready) return <div aria-busy className="min-h-dvh" />;
  if (!movie) {
    return (
      <MessagePage title="This movie is not here" text="It was deleted, or you added it in another browser.">
        <ButtonLink href="/movies" kind="main">
          Movies
        </ButtonLink>
      </MessagePage>
    );
  }
  return <Rounds key={id} movie={movie} params={params} />;
}

interface LevelRound {
  movie: Movie;
  mode: MovieMode;
  round: Round;
}

/** In Stats. The answer is false when the browser has no room. */
function countRound({ movie, mode }: LevelRound, results: readonly ItemResult[], at: number): boolean {
  const today = dayKey(new Date(at));
  return (
    useProgress.setState((progress) =>
      recordSession(progress, { kind: "movie", lessonId: movie.id, mode, results, at, today }),
    ) !== false
  );
}

/** A new round ends the one that was open before. That one counts too, on the day of its last line. */
function saveStart(level: LevelRound): boolean {
  const { movie, mode, round } = level;
  const before = openRound(useMovieProgress.getState().progress, movie, mode);
  const at = Date.now();
  if (!saveMovieProgress((progress) => startRound(progress, { movieId: movie.id, mode }, round, at))) return false;
  return !before || before.results.length === 0 || countRound(level, before.results, before.at);
}

function saveLine(level: LevelRound, { result, ms, results, totalMs }: LineAnswer): boolean {
  const { movie, mode, round } = level;
  const at = Date.now();
  const today = dayKey();
  const lineSaved = saveMovieProgress((progress) =>
    recordLine(progress, { movieId: movie.id, mode }, round, { results, ms: totalMs, at }),
  );
  const answerSaved = useProgress.setState((progress) => recordAnswer(progress, { result, kind: "movie", today, ms })) !== false;
  const counted = results.length < round.to - round.from || countRound(level, results, at);
  return lineSaved && answerSaved && counted;
}

/** The learner ended a round before its last line. */
function saveEnd(level: LevelRound, results: readonly ItemResult[]) {
  const { movie, mode, round } = level;
  saveMovieProgress((progress) => endRound(progress, { movieId: movie.id, mode }, round, results.length));
  countRound(level, results, Date.now());
}

function Rounds({ movie, params }: { movie: Movie; params: Pick<URLSearchParams, "get"> }) {
  // The address is read only one time. After that, the screen changes the address.
  const [now, setNow] = useState(() => {
    const mode = MOVIE_MODES.find((name) => name === params.get("mode")) ?? "level-1";
    return { number: 1, mode, round: roundFor(useMovieProgress.getState().progress, movie, mode, params), autoStart: false };
  });
  const [finished, setFinished] = useState<FinishedRound | null>(null);
  const progress = useMovieProgress((state) => state.progress);
  const { mode, round } = now;

  // So a reload opens the round that is on the screen.
  const href = movieHref(movie.id, mode, round);
  useEffect(() => window.history.replaceState(null, "", href), [href]);

  function open(nextRound: Round, nextMode = mode) {
    // Another level can have an open round, and only its Start button may end it.
    const autoStart = openRound(progress, movie, nextMode) === null;
    if (autoStart) saveStart({ movie, mode: nextMode, round: nextRound });
    setNow({ number: now.number + 1, mode: nextMode, round: nextRound, autoStart });
    setFinished(null);
  }

  if (finished) {
    const { results, totalMs, end } = finished;
    const next = afterRound(progress, movie, mode, round, { done: results.length, end });
    const nextMode = MOVIE_MODES[MOVIE_MODES.indexOf(mode) + 1];
    const actions: ResultAction[] = [
      { label: "Do it again", shortcut: "R", to: () => open(round) },
      { label: "All movies", to: "/movies" },
    ];
    // The next level has the same lines, because the learner knows them now.
    if (nextMode) actions.unshift({ label: `These lines in ${MODE_INFO[nextMode].name}`, shortcut: "L", to: () => open(round, nextMode) });
    if (next) actions.unshift({ label: next.label, to: () => open(next.round) });
    return (
      <Results
        title={`${movie.title}, ${roundName(movie, round)}`}
        mode={mode}
        kind="movie"
        steps={movieSteps(movie, { from: round.from, to: round.from + results.length })}
        results={results}
        ms={totalMs}
        actions={actions}
      />
    );
  }

  return (
    <MovieRunner
      key={now.number}
      movie={movie}
      mode={mode}
      first={round}
      autoStart={now.autoStart}
      onStart={(started) => {
        setNow({ ...now, round: started });
        return saveStart({ movie, mode, round: started });
      }}
      onAnswer={(started, answer) => saveLine({ movie, mode, round: started }, answer)}
      onFinish={(end) => {
        if (end.results.length < end.round.to - end.round.from) saveEnd({ movie, mode, round: end.round }, end.results);
        setFinished(end);
      }}
    />
  );
}
