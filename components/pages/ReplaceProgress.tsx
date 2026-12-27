/** What a progress file and a cloud save have in common: they replace everything, so they ask first. */
"use client";

import { Card } from "@astryxdesign/core/Card";
import { useState } from "react";
import { Button } from "@/components/Button";
import { UndoBar, type Removed } from "@/components/UndoBar";
import { useToday } from "@/hooks/useToday";
import { dayKey } from "@/lib/day";
import { longDay, plural } from "@/lib/format";
import type { Backup, SavedData } from "@/lib/transfer";
import { saveExercises, useExercises } from "@/store/exercises";
import { saveMovieProgress, saveMovies, useMovieProgress, useMovies } from "@/store/movies";
import { useProgress } from "@/store/progress";
import { useSettings } from "@/store/settings";

/** For example "12 finished rounds, 4 sentences, 9 items in review, 2 exercises, 1 movie". */
export function contentOf({ progress, exercises, movies }: Pick<Backup, "progress" | "exercises" | "movies">): string {
  return [
    plural(progress.sessions.length, "finished round"),
    plural(progress.writings.length, "sentence"),
    `${plural(Object.keys(progress.cards).length, "item")} in review`,
    exercises && plural(exercises.length, "exercise"),
    movies && plural(movies.length, "movie"),
  ]
    .filter(Boolean)
    .join(", ");
}

export const savedNow = (): SavedData => ({
  progress: useProgress.getState(),
  settings: useSettings.getState(),
  exercises: useExercises.getState().exercises,
  movies: useMovies.getState().movies,
  movieProgress: useMovieProgress.getState().progress,
});

/** Replaces everything. The answer is false when the browser could not save all of it. */
function putAll({ progress, settings, exercises, movies, movieProgress }: Omit<Backup, "exportedAt">): boolean {
  // The old ones go away first. Movies are large, so old and new may not fit together.
  if (exercises !== null) saveExercises(() => []);
  if (movies !== null) saveMovies(() => []);
  return (
    (exercises === null || saveExercises(() => exercises)) &&
    (movies === null || saveMovies(() => movies)) &&
    (movieProgress === null || saveMovieProgress(() => movieProgress)) &&
    useProgress.setState(progress, true) !== false &&
    useSettings.setState(settings, true) !== false
  );
}

/** Puts a backup in place of everything, with an Undo. */
export function useReplaceProgress(onProblem: (problem: string) => void, done: string) {
  const [replaced, setReplaced] = useState<Removed | null>(null);

  function replace(next: Backup, onUndo?: () => void): boolean {
    const before = savedNow();
    if (!putAll(next)) {
      putAll(before);
      onProblem("This browser has no room for it, so nothing changed.");
      return false;
    }
    setReplaced({
      text: done,
      undo: () => {
        putAll(before);
        onUndo?.();
      },
    });
    return true;
  }

  return {
    replace,
    forgetUndo: () => setReplaced(null),
    undoBar: <UndoBar removed={replaced} onClose={() => setReplaced(null)} />,
  };
}

/** Shows both sides, so the learner sees what would be lost. */
export function Comparison({
  question,
  source,
  backup,
  replaceLabel,
  onReplace,
  onCancel,
}: {
  question: string;
  source: string;
  backup: Backup;
  replaceLabel: string;
  onReplace: () => void;
  onCancel: () => void;
}) {
  const today = useToday();
  const progress = useProgress();
  const exercises = useExercises((state) => state.exercises);
  const movies = useMovies((state) => state.movies);
  const savedOn = backup.exportedAt ? dayKey(new Date(backup.exportedAt)) : null;
  return (
    <Card variant="muted" padding={5} role="status" className="mt-5 max-w-xl animate-open">
      <h3 className="font-semibold">{question}</h3>
      <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-paper-soft">
            {source}
            {savedOn && `, from ${longDay(savedOn, today)}`}
          </dt>
          <dd>{contentOf(backup)}</dd>
        </div>
        <div>
          <dt className="text-paper-soft">This browser now</dt>
          <dd>{contentOf({ progress, exercises, movies })}</dd>
        </div>
      </dl>
      {backup.exercises === null && exercises.length > 0 && (
        <p className="mt-3 text-sm text-paper-soft">This is an old file without exercises, so yours stay.</p>
      )}
      {backup.movies === null && movies.length > 0 && (
        <p className="mt-3 text-sm text-paper-soft">This is an old file without movies, so yours stay.</p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button kind="main" onClick={onReplace}>
          {replaceLabel}
        </Button>
        <Button onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </Card>
  );
}
