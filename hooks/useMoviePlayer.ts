"use client";

import { useCallback, useEffect, useEffectEvent, useRef } from "react";
import type { Volume } from "@/lib/volume";

/** broken: it does not play at all. silent: no sound. blind: no picture. */
export type MovieProblem = "broken" | "silent" | "blind";

export interface MoviePlayerOptions {
  file: File | null;
  /** Where the movie starts when a file is opened. All times are milliseconds. */
  startAt: number;
  /** May the movie play now? */
  going: boolean;
  /** It never plays past this moment. Infinity: it plays to the end of the movie. */
  until: number;
  volume: Volume;
  /** Many times in a second. `stopped`: the movie is at `until`, or at its own end. */
  onFrame: (now: number, stopped: boolean) => void;
  /** The browser wants a click or a key before it plays sound. */
  onBlocked: () => void;
  onProblem: (problem: MovieProblem) => void;
  /** The length of the movie, when the browser knows it. */
  onLength: (ms: number) => void;
}

/**
 * Plays a movie file up to a moment, and not further. In every frame it looks where the
 * movie is, and starts or stops it. So nothing else has to remember if the movie plays,
 * and the play key of a keyboard cannot break the rule.
 */
export function useMoviePlayer({ file, startAt, going, until, volume, onFrame, onBlocked, onProblem, onLength }: MoviePlayerOptions) {
  const video = useRef<HTMLVideoElement>(null);
  /** The file is opening, or the movie is on its way to another place. */
  const busy = useRef(true);
  /** Where the picture goes when it arrives at the place before. */
  const wish = useRef<number | null>(null);
  const starting = useRef(false);
  /** Why the browser did not play, until the next frame looks at it. */
  const refused = useRef<string | null>(null);
  const soundChecked = useRef(false);

  const blocked = useEffectEvent(onBlocked);
  const report = useEffectEvent(onProblem);
  useEffect(() => {
    if (!video.current) return;
    video.current.volume = volume.volume / 100;
    video.current.muted = volume.muted;
  }, [volume]);
  const measured = useEffectEvent((movie: HTMLVideoElement) => {
    if (Number.isFinite(movie.duration)) onLength(Math.floor(movie.duration * 1000));
  });

  const start = useCallback(() => {
    const movie = video.current;
    wish.current = null;
    if (!movie || starting.current || busy.current || movie.ended) return;
    starting.current = true;
    movie
      .play()
      .catch((error: unknown) => {
        refused.current = error instanceof Error ? error.name : "";
      })
      .finally(() => {
        starting.current = false;
      });
  }, []);

  /** The movie waits there, and the next frame decides if it plays. */
  const goTo = useCallback((ms: number) => {
    const movie = video.current;
    wish.current = null;
    if (!movie || movie.readyState === 0) return;
    busy.current = true;
    movie.pause();
    movie.currentTime = ms / 1000;
  }, []);

  /** The same for a finger that moves. It is quicker than the picture, so only its newest place counts. */
  const show = useCallback(
    (ms: number) => {
      if (video.current?.seeking) wish.current = ms;
      else goTo(ms);
    },
    [goTo],
  );

  const pause = useCallback(() => video.current?.pause(), []);
  const isPaused = useCallback(() => video.current?.paused ?? true, []);
  const now = useCallback(() => (video.current?.currentTime ?? 0) * 1000, []);

  const look = useEffectEvent(() => {
    const movie = video.current;
    if (!movie || busy.current) return;
    const why = refused.current;
    refused.current = null;
    if (why === "NotAllowedError") return blocked();
    // AbortError: a pause came before the movie really played. That is normal here.
    if (why !== null && why !== "AbortError") return report("broken");

    const at = movie.currentTime * 1000;
    const stopped = at >= until || movie.ended;
    if (!going || stopped) {
      if (!movie.paused) movie.pause();
    } else if (movie.paused) {
      start();
    }
    if (!soundChecked.current && playedSeconds(movie) > 1) {
      soundChecked.current = true;
      if (!hasSound(movie)) report("silent");
    }
    onFrame(at, stopped);
  });

  // Not the "timeupdate" event, because it can be 250 ms late.
  useEffect(() => {
    let frame = requestAnimationFrame(function loop() {
      look();
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const opened = useEffectEvent((movie: HTMLVideoElement) => {
    hideSubtitles(movie);
    if (movie.videoWidth === 0) report("blind");
    goTo(startAt);
  });

  const arrived = useEffectEvent((movie: HTMLVideoElement) => {
    if (wish.current !== null) goTo(wish.current);
    // Of two quick jumps, the first one can say "seeked" while the second is still on its way.
    else busy.current = movie.seeking;
  });

  useEffect(() => {
    const movie = video.current;
    if (!movie || !file) return;
    busy.current = true;
    wish.current = null;
    refused.current = null;
    soundChecked.current = false;
    const url = URL.createObjectURL(file);
    const listeners = new AbortController();
    const { signal } = listeners;
    movie.addEventListener("loadedmetadata", () => opened(movie), { signal });
    movie.addEventListener("durationchange", () => measured(movie), { signal });
    movie.addEventListener("error", () => report("broken"), { signal });
    movie.addEventListener("seeked", () => arrived(movie), { signal });
    // The play key of the keyboard also works while the tab is hidden, and no frame comes then.
    movie.addEventListener("play", () => look(), { signal });
    movie.textTracks.addEventListener("addtrack", () => hideSubtitles(movie), { signal });
    movie.src = url;
    return () => {
      listeners.abort();
      movie.removeAttribute("src");
      movie.load();
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return { video, start, goTo, show, pause, isPaused, now };
}

/** Subtitles inside the file would show the answer. */
function hideSubtitles(movie: HTMLVideoElement) {
  for (const track of movie.textTracks) track.mode = "disabled";
}

function playedSeconds({ played }: HTMLVideoElement): number {
  let seconds = 0;
  for (let i = 0; i < played.length; i++) seconds += played.end(i) - played.start(i);
  return seconds;
}

/** Every browser says it in its own way. When it says nothing, the learner will hear it. */
function hasSound(movie: HTMLVideoElement): boolean {
  const { mozHasAudio, webkitAudioDecodedByteCount, audioTracks } = movie as HTMLVideoElement & {
    mozHasAudio?: boolean;
    webkitAudioDecodedByteCount?: number;
    audioTracks?: { length: number };
  };
  if (mozHasAudio !== undefined) return mozHasAudio;
  if (webkitAudioDecodedByteCount !== undefined) return webkitAudioDecodedByteCount > 0;
  return audioTracks === undefined || audioTracks.length > 0;
}
