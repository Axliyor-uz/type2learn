import { create } from "zustand";

/**
 * The opened movie files, by movie id. Only in memory: a browser cannot keep a file after
 * a reload, and a movie is too large to copy.
 */
export const useVideos = create<{ files: Readonly<Record<string, File>> }>(() => ({ files: {} }));

export function openVideo(movieId: string, file: File): void {
  useVideos.setState(({ files }) => ({ files: { ...files, [movieId]: file } }));
}
