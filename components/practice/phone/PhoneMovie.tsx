"use client";

import { useEffect, useEffectEvent, useRef, useState, type Ref } from "react";
import { Timeline } from "@/components/Timeline";
import type { Briefly } from "@/hooks/useBriefly";
import { useVisibleArea } from "@/hooks/useVisibleArea";
import { cx } from "@/lib/cx";
import { movieClock } from "@/lib/format";
import { JUMP_SECONDS, PlayIcon } from "../PlayerBar";

/** Two taps on the same side in this time are a double tap. */
const DOUBLE_TAP_MS = 300;

export interface MovieScreenProps {
  video: Ref<HTMLVideoElement>;
  title: string;
  /** null: the movie does not answer to a finger now. */
  onTap: (() => void) | null;
  /** In Watch. While the controls are under the movie, a tap on it does only this. */
  onPlay?: () => void;
  /** −1 is the left side of the movie, and 1 is the right side. */
  onDoubleTap: (side: -1 | 1) => void;
  /** A short message for the learner. */
  said: string | null;
  /** What lies over the movie. */
  children: React.ReactNode;
}

/** The movie of a phone, from edge to edge. */
export function MovieScreen({ video, title, onTap, onPlay, onDoubleTap, said, children }: MovieScreenProps) {
  const { wide } = useVisibleArea();
  const box = useRef<HTMLDivElement>(null);
  /** The last tap on the movie itself, not on a button over it. */
  const last = useRef<{ at: number; side: -1 | 1 } | null>(null);
  /** This tap waits, because it can be the first half of a double tap. */
  const [waiting, setWaiting] = useState<number | null>(null);

  const oneTap = useEffectEvent(() => {
    setWaiting(null);
    onPlay?.();
  });
  useEffect(() => {
    if (waiting === null) return;
    const timer = setTimeout(() => oneTap(), DOUBLE_TAP_MS);
    return () => clearTimeout(timer);
  }, [waiting]);

  function sideOf(event: React.MouseEvent): -1 | 1 {
    const { left, width } = box.current!.getBoundingClientRect();
    return event.clientX < left + width / 2 ? -1 : 1;
  }

  /** The first tap brings the controls, so the second one can be on a button that was not there before. */
  function secondTap(event: React.MouseEvent) {
    const before = last.current;
    last.current = null;
    const side = sideOf(event);
    if (!before || before.side !== side || event.timeStamp - before.at > DOUBLE_TAP_MS) return;
    event.stopPropagation();
    // A third quick tap goes on in the same way.
    last.current = { at: event.timeStamp, side };
    setWaiting(null);
    onDoubleTap(side);
  }

  return (
    <div className="flex h-full items-center">
      <div ref={box} onClickCapture={onTap ? secondTap : undefined} className="relative aspect-video max-h-full w-full">
        <video
          ref={video}
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          aria-label={title}
          className="absolute inset-0 h-full w-full object-contain"
        />
        {onTap && (
          <button
            type="button"
            data-movie
            aria-label="Movie player"
            onClick={(event) => {
              last.current = { at: event.timeStamp, side: sideOf(event) };
              if (onPlay && !wide) setWaiting(event.timeStamp);
              else onTap();
            }}
            className="absolute inset-0 h-full w-full"
          />
        )}
        {children}
        <p
          role="status"
          className={cx(
            "pointer-events-none absolute inset-x-3 text-center text-sm",
            // The bar at the top lies over this movie.
            onPlay && wide ? "top-14" : "top-3",
          )}
        >
          {said && <span className="inline-block animate-open rounded-lg bg-ink-high px-3 py-1.5 font-medium">{said}</span>}
        </p>
      </div>
    </div>
  );
}

export interface MovieControlsProps {
  playing: boolean;
  /** All times are milliseconds. */
  now: number;
  end: number;
  finished: readonly { start: number; end: number }[];
  onPlay: () => void;
  onJumpBy: (seconds: number) => void;
  onJumpTo: (ms: number) => void;
  onWatch: () => void;
  touch: Briefly["touch"];
}

/** The player bar in Practise. It lies over the movie for a few seconds. */
export function MovieControls({ playing, now, end, finished, onPlay, onJumpBy, onJumpTo, onWatch, touch }: MovieControlsProps) {
  return (
    <div
      role="group"
      aria-label="Movie player"
      {...touch}
      // A tap between the buttons goes to the movie, and closes them.
      className="pointer-events-none absolute inset-0 flex animate-open flex-col bg-ink/65 px-3 pb-2 *:pointer-events-auto"
    >
      <div className="pointer-events-none! flex min-h-0 flex-1 items-center justify-center gap-2 *:pointer-events-auto">
        <PlayerButton label={`Back ${JUMP_SECONDS} seconds`} onPress={() => onJumpBy(-JUMP_SECONDS)}>
          −{JUMP_SECONDS} s
        </PlayerButton>
        <PlayerButton label={playing ? "Pause" : "Play"} onPress={onPlay}>
          <PlayIcon playing={playing} className="size-5" />
        </PlayerButton>
        <PlayerButton label={`Forward ${JUMP_SECONDS} seconds`} onPress={() => onJumpBy(JUMP_SECONDS)}>
          +{JUMP_SECONDS} s
        </PlayerButton>
        <PlayerButton label="Watch" onPress={onWatch}>
          Watch
        </PlayerButton>
      </div>
      <MoviePlace now={now} end={end} finished={finished} onJumpTo={onJumpTo} />
    </div>
  );
}

/** Where the movie is, and the way to another place. */
export function MoviePlace({
  now,
  end,
  finished,
  onJumpTo,
  long = false,
}: Pick<MovieControlsProps, "now" | "end" | "finished" | "onJumpTo"> & {
  /** The times are under the timeline, so it is longer, and a finger finds a place better. */
  long?: boolean;
}) {
  return (
    <div className={cx("text-sm font-semibold tabular-nums", long ? "grid grid-cols-2" : "flex items-center gap-3")}>
      <span className={cx(long && "row-start-2")}>{clockOf(now)}</span>
      <div className={long ? "col-span-2" : "flex-1"}>
        <Timeline
          length={end}
          finished={finished}
          keepCursor
          handles={[{ label: "Place in the movie", at: now, onLetGo: onJumpTo }]}
        />
      </div>
      <span className={cx(long && "text-right")}>{clockOf(end)}</span>
    </div>
  );
}

export const clockOf = (ms: number) => movieClock(Math.floor(ms / 1000));

const SIZES = {
  small: "h-11 min-w-14 rounded-lg px-3 text-sm",
  round: "size-16 rounded-full text-base",
  large: "size-20 rounded-full",
};

export function PlayerButton({
  label,
  pressed,
  size = "small",
  onPress,
  children,
}: {
  label: string;
  pressed?: boolean;
  size?: keyof typeof SIZES;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onPress}
      className={cx(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap bg-ink-high font-semibold tabular-nums text-paper active:bg-line",
        SIZES[size],
      )}
    >
      {children}
    </button>
  );
}
