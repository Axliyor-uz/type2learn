"use client";

import { useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { movieClock } from "@/lib/format";

export interface TimelineHandle {
  /** For screen readers, for example "Start at". */
  label: string;
  /** All times are milliseconds. */
  at: number;
  /** While the handle moves. */
  onMove?: (ms: number) => void;
  /** After a click, a drag or a key. */
  onLetGo: (ms: number) => void;
}

export interface TimelineProps {
  /** The length of the movie. */
  length: number;
  /** Finished lines, in the colour of the points. */
  finished: readonly { start: number; end: number }[];
  /** One place in the movie, or a start and a stop. */
  handles: readonly TimelineHandle[];
  /** A click must not take the cursor out of the text, and Tab does not stop here. */
  keepCursor?: boolean;
}

const KEY_STEP_MS = 10_000;

/** A bar for the whole movie. A click or a drag moves the nearest handle. */
export function Timeline({ length, finished, handles, keepCursor = false }: TimelineProps) {
  const bar = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ handle: number; ms: number } | null>(null);
  const share = (ms: number) => `${(Math.min(length, Math.max(0, ms)) / Math.max(1, length)) * 100}%`;
  /** With onMove, the page moves the handle itself, and it can say no. */
  const placeOf = (handle: number) =>
    drag?.handle === handle && !handles[handle].onMove ? drag.ms : handles[handle].at;

  function timeAt(event: React.PointerEvent): number {
    const { left, width } = bar.current!.getBoundingClientRect();
    return Math.round(Math.min(1, Math.max(0, (event.clientX - left) / width)) * length);
  }

  function take(event: React.PointerEvent) {
    if (event.button !== 0) return;
    const ms = timeAt(event);
    // Two handles at one place: the last one goes to the right, the first one to the left.
    const distance = (i: number) => Math.abs(handles[i].at - ms) - (i > 0 && ms > handles[i].at ? 1 : 0);
    const handle = handles.reduce((best, _, i) => (distance(i) < distance(best) ? i : best), 0);
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ handle, ms });
    handles[handle].onMove?.(ms);
  }

  function move(event: React.PointerEvent) {
    if (!drag) return;
    const ms = timeAt(event);
    setDrag({ ...drag, ms });
    handles[drag.handle].onMove?.(ms);
  }

  function letGo(event: React.PointerEvent) {
    if (!drag) return;
    setDrag(null);
    handles[drag.handle].onLetGo(timeAt(event));
  }

  return (
    <div
      ref={bar}
      onPointerDown={take}
      onPointerMove={move}
      onPointerUp={letGo}
      onPointerCancel={() => setDrag(null)}
      onMouseDown={keepCursor ? (event) => event.preventDefault() : undefined}
      data-touch-area
      className="relative h-6 w-full cursor-pointer touch-none select-none pointer-coarse:h-11"
    >
      <div className="absolute inset-x-0 top-2.5 h-1 overflow-hidden rounded-full bg-ink-high pointer-coarse:top-5 pointer-coarse:bg-line">
        {handles.length === 2 && (
          <span
            className="absolute inset-y-0 bg-nib/55"
            style={{ left: share(placeOf(0)), width: `calc(${share(placeOf(1))} - ${share(placeOf(0))})` }}
          />
        )}
        {finished.map(({ start, end }) => (
          <span
            key={start}
            className="absolute inset-y-0 min-w-0.5 bg-crest"
            style={{ left: share(start), width: `calc(${share(end)} - ${share(start)})` }}
          />
        ))}
      </div>
      {handles.map(({ label, at, onMove, onLetGo }, i) => (
        <div
          key={label}
          role="slider"
          tabIndex={keepCursor ? -1 : 0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={Math.floor(length / 1000)}
          aria-valuenow={Math.floor(placeOf(i) / 1000)}
          aria-valuetext={movieClock(Math.floor(placeOf(i) / 1000))}
          onKeyDown={(event) => {
            const way = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
            if (way === 0 || event.ctrlKey || event.altKey || event.metaKey) return;
            event.preventDefault();
            const ms = Math.min(length, Math.max(0, at + way * KEY_STEP_MS));
            onMove?.(ms);
            onLetGo(ms);
          }}
          className="absolute top-1 -ml-2 h-4 w-4 rounded-full border-2 border-ink bg-paper pointer-coarse:top-3 pointer-coarse:-ml-2.5 pointer-coarse:size-5"
          style={{ left: share(placeOf(i)) }}
        >
          {drag?.handle === i && (
            <span
              className={cx(
                "pointer-events-none absolute bottom-5 rounded bg-ink-high px-2 py-0.5 text-sm font-semibold tabular-nums text-paper",
                // At the ends of the bar it must stay on the screen.
                placeOf(i) > length / 2 ? "right-0" : "left-0",
              )}
            >
              {movieClock(Math.floor(placeOf(i) / 1000))}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
