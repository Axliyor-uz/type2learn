import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_PREFIX } from "@/lib/app";
import type { MovieProgress } from "@/lib/movie-progress";
import type { Movies } from "@/lib/movies";
import { cleanMovieProgress, cleanMovies } from "@/lib/transfer";
import { browserStorage } from "./storage";

interface MovieState {
  movies: Movies;
}

interface MovieProgressState {
  progress: MovieProgress;
}

/**
 * The movies with all of their lines. This is a lot of text, so it is written only when a
 * movie is added, changed or deleted. Change it with saveMovies().
 */
export const useMovies = create<MovieState>()(
  persist((): MovieState => ({ movies: [] }), {
    name: `${STORAGE_PREFIX}:movies`,
    version: 1,
    storage: browserStorage<MovieState>(),
    skipHydration: true,
    merge: (saved) => ({ movies: cleanMovies((saved as MovieState | undefined)?.movies) }),
  }),
);

/** How far every movie is. It is small, because it is written after every line. */
export const useMovieProgress = create<MovieProgressState>()(
  persist((): MovieProgressState => ({ progress: {} }), {
    name: `${STORAGE_PREFIX}:movie-progress`,
    version: 2,
    // cleanMovieProgress() knows the first version. Without this, the store would drop it.
    migrate: (saved) => saved as MovieProgressState,
    storage: browserStorage<MovieProgressState>(),
    skipHydration: true,
    // store/hydration.ts loads the movies before their progress, because old progress needs them.
    merge: (saved) => ({
      progress: cleanMovieProgress((saved as MovieProgressState | undefined)?.progress, useMovies.getState().movies),
    }),
  }),
);

/**
 * Changes the movies with a function from lib/movies.ts. When the browser cannot save
 * them, nothing changes and the answer is false.
 */
export function saveMovies(change: (movies: Movies) => Movies): boolean {
  const before = useMovies.getState();
  if (useMovies.setState({ movies: change(before.movies) }) === true) return true;
  useMovies.setState(before);
  return false;
}

/** The same for a function from lib/movie-progress.ts. */
export function saveMovieProgress(change: (progress: MovieProgress) => MovieProgress): boolean {
  const before = useMovieProgress.getState();
  if (useMovieProgress.setState({ progress: change(before.progress) }) === true) return true;
  useMovieProgress.setState(before);
  return false;
}
