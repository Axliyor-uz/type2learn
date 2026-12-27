"use client";

import { useRef, type Ref } from "react";
import { Timeline } from "@/components/Timeline";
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
  /** −1 is the left side of the movie, and 1 is the right side. */
  onDoubleTap: (side: -1 | 1) => void;
  /** A short message for the learner. */
  said: string | null;
  /** What lies over the movie. */
  children: React.ReactNode;
}

/** The movie of a phone, from edge to edge. */
export function MovieScreen({ video, title, onTap, onDoubleTap, said, children }: MovieScreenProps) {
  const box = useRef<HTMLDivElement>(null);
  /** The last tap on the movie itself, not on a button over it. */
  const last = useRef<{ at: number; side: -1 | 1 } | null>(null);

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
              onTap();
            }}
            className="absolute inset-0 h-full w-full"
          />
        )}
        {children}
        <p role="status" className="pointer-events-none absolute inset-x-3 top-3 text-center text-sm">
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
  /** For every touch, so they do not go away under the finger. */
  onUse: () => void;
}

/** The player bar in Practise. It lies over the movie for a few seconds. */
export function MovieControls({ playing, now, end, finished, onPlay, onJumpBy, onJumpTo, onWatch, onUse }: MovieControlsProps) {
  return (
    <div
      role="group"
      aria-label="Movie player"
      onPointerDown={onUse}
      onPointerMove={onUse}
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
      <div className="flex items-center gap-3 text-sm font-semibold tabular-nums">
        <span>{clockOf(now)}</span>
        <div className="flex-1">
          <Timeline
            length={end}
            finished={finished}
            keepCursor
            handles={[{ label: "Place in the movie", at: now, onLetGo: onJumpTo }]}
          />
        </div>
        <span>{clockOf(end)}</span>
      </div>
    </div>
  );
}

const clockOf = (ms: number) => movieClock(Math.floor(ms / 1000));

export function PlayerButton({
  label,
  pressed,
  className,
  onPress,
  children,
}: {
  label: string;
  pressed?: boolean;
  className?: string;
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
        "inline-flex h-11 min-w-14 items-center justify-center whitespace-nowrap rounded-lg bg-ink-high px-3 text-sm font-semibold tabular-nums text-paper active:bg-line",
        className,
      )}
    >
      {children}
    </button>
  );
}
