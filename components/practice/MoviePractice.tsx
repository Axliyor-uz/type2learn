"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ButtonLink } from "@/components/Button";
import { MessagePage } from "@/components/MessagePage";
import { dayKey } from "@/lib/day";
import { MODE_INFO } from "@/lib/modes";
import { clearPart, openPart, recordLine, type PartRound } from "@/lib/movie-progress";
import { movieHref, movieSteps, partsOf, type Movie } from "@/lib/movies";
import { recordAnswer, recordSession } from "@/lib/progress";
import type { ItemResult } from "@/lib/scoring";
import { MOVIE_MODES, type MovieMode } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { saveMovieProgress, useMovieProgress, useMovies } from "@/store/movies";
import { useProgress } from "@/store/progress";
import { MovieRunner } from "./MovieRunner";
import { Results, type ResultAction } from "./Results";

/** Reads the movie, the part and the mode from the address. */
export function MoviePractice() {
  const params = useSearchParams();
  const router = useRouter();
  const ready = useSavedDataReady();
  const id = params.get("id") ?? "";
  const mode = MOVIE_MODES.find((name) => name === params.get("mode")) ?? "level-1";
  const movie = useMovies(({ movies }) => movies.find((one) => one.id === id));
  /** After "Next part" the movie goes on without the Start button. */
  const [goesOn, setGoesOn] = useState(false);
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
  const count = partsOf(movie.lines.length).length;
  const part = Math.min(count, Math.max(1, Math.floor(Number(params.get("part"))) || 1)) - 1;
  return (
    <PartPractice
      key={`${id}/${part}/${mode}`}
      movie={movie}
      part={part}
      mode={mode}
      autoStart={goesOn}
      onOpen={(nextPart, nextMode) => {
        setGoesOn(true);
        router.push(movieHref(movie.id, nextPart, nextMode));
      }}
    />
  );
}

/** After every line. The answer is false when the browser has no room. */
function saveLine(
  round: PartRound,
  count: number,
  { result, ms, results, totalMs }: { result: ItemResult; ms: number; results: ItemResult[]; totalMs: number },
): boolean {
  const { movieId, mode } = round;
  const today = dayKey();
  const at = Date.now();
  const lineSaved = saveMovieProgress((progress) => recordLine(progress, { ...round, count, results, ms: totalMs, at }));
  const progressSaved = useProgress.setState((progress) => {
    const next = recordAnswer(progress, { result, kind: "movie", today, ms });
    return results.length < count
      ? next
      : recordSession(next, { kind: "movie", lessonId: movieId, mode, results, at, today });
  });
  return lineSaved && progressSaved !== false;
}

function PartPractice({
  movie,
  part,
  mode,
  autoStart,
  onOpen,
}: {
  movie: Movie;
  part: number;
  mode: MovieMode;
  autoStart: boolean;
  onOpen: (part: number, mode: MovieMode) => void;
}) {
  const parts = partsOf(movie.lines.length);
  const place = parts[part];
  const count = place.to - place.from;
  const round = { movieId: movie.id, mode, part };
  /** Goes on with the part that was left in the middle. "Do it again" has a new number. */
  const [{ number, startResults, startMs }, setRound] = useState(() => {
    const open = openPart(useMovieProgress.getState().progress, movie, mode, part, place);
    return { number: 1, startResults: open?.results ?? [], startMs: open?.ms ?? 0 };
  });
  const [finished, setFinished] = useState<{ results: ItemResult[]; totalMs: number } | null>(null);
  const title = `${movie.title}, part ${part + 1} of ${parts.length}`;

  function again() {
    saveMovieProgress((progress) => clearPart(progress, round));
    setRound({ number: number + 1, startResults: [], startMs: 0 });
    setFinished(null);
  }

  if (finished) {
    const nextMode = MOVIE_MODES[MOVIE_MODES.indexOf(mode) + 1];
    const actions: ResultAction[] = [{ label: "All movies", to: "/movies" }];
    actions.unshift({ label: "Do it again", shortcut: "R", to: again });
    // The next level starts with the same part, because the learner knows its lines now.
    if (nextMode) actions.unshift({ label: `This part in ${MODE_INFO[nextMode].name}`, shortcut: "L", to: () => onOpen(part, nextMode) });
    if (part + 1 < parts.length) actions.unshift({ label: "Next part", to: () => onOpen(part + 1, mode) });
    return (
      <Results
        title={title}
        mode={mode}
        kind="movie"
        steps={movieSteps(movie, place)}
        results={finished.results}
        ms={finished.totalMs}
        actions={actions}
      />
    );
  }

  return (
    <MovieRunner
      key={number}
      title={title}
      movie={movie}
      place={place}
      mode={mode}
      startResults={startResults}
      startMs={startMs}
      autoStart={autoStart || number > 1}
      onRestart={again}
      onAnswer={(answer) => saveLine(round, count, answer)}
      onFinish={setFinished}
    />
  );
}
