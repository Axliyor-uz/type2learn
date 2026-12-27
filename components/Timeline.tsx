"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { movieClock } from "@/lib/format";
import { ownSwipes } from "@/lib/swipes";

export interface TimelineHandle {
  /** For screen readers, for example "Start at". */
  label: string;
  /** All times are milliseconds. */
  at: number;
  /** A finger or the mouse took it. */
  onTake?: () => void;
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
  /**
   * For fingers, because one pixel can be 20 seconds. A tap on the bar moves this handle. A
   * finger on a handle takes that one, and it does not jump. The page shows the time itself.
   */
  active?: number;
}

const KEY_STEP_MS = 10_000;
/** A finger that is not further away than this is on the handle. So it is 44 px wide. */
const REACH = 22;
/** A finger is never quite still. In a tap it moves less than this. */
const STILL = 4;

interface Drag {
  handle: number;
  ms: number;
  /** Where the finger came down, and how far the handle is from it. */
  from: number;
  away: number;
  moved: boolean;
}

/** A bar for the whole movie. A click or a drag moves the nearest handle. */
export function Timeline({ length, finished, handles, keepCursor = false, active }: TimelineProps) {
  const bar = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const share = (ms: number) => `${(Math.min(length, Math.max(0, ms)) / Math.max(1, length)) * 100}%`;
  /** With onMove, the page moves the handle itself, and it can say no. */
  const placeOf = (handle: number) =>
    drag?.handle === handle && !handles[handle].onMove ? drag.ms : handles[handle].at;

  useEffect(() => ownSwipes(bar.current!, "all"), []);

  function timeAt(x: number): number {
    const { left, width } = bar.current!.getBoundingClientRect();
    return Math.round(Math.min(1, Math.max(0, (x - left) / width)) * length);
  }

  function nearest(ms: number): number {
    // Two handles at one place: the last one goes to the right, the first one to the left.
    const distance = (i: number) => Math.abs(handles[i].at - ms) - (i > 0 && ms > handles[i].at ? 1 : 0);
    return handles.reduce((best, _, i) => (distance(i) < distance(best) ? i : best), 0);
  }

  /** The handle under the finger, and how far away it is. The active one comes first. */
  function underFinger(x: number, active: number): { handle: number; away: number } {
    const { left, width } = bar.current!.getBoundingClientRect();
    const away = (i: number) => left + (handles[i].at / Math.max(1, length)) * width - x;
    const handle = [active, ...handles.keys()].find((i) => Math.abs(away(i)) <= REACH);
    return handle === undefined ? { handle: active, away: 0 } : { handle, away: away(handle) };
  }

  function take(event: React.PointerEvent) {
    if (event.button !== 0) return;
    const from = event.clientX;
    const { handle, away } = active === undefined ? { handle: nearest(timeAt(from)), away: 0 } : underFinger(from, active);
    const ms = timeAt(from + away);
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ handle, ms, from, away, moved: active === undefined });
    handles[handle].onTake?.();
    handles[handle].onMove?.(ms);
  }

  function move(event: React.PointerEvent) {
    if (!drag || (!drag.moved && Math.abs(event.clientX - drag.from) < STILL)) return;
    const ms = timeAt(event.clientX + drag.away);
    setDrag({ ...drag, ms, moved: true });
    handles[drag.handle].onMove?.(ms);
  }

  function letGo(event: React.PointerEvent) {
    if (!drag) return;
    setDrag(null);
    handles[drag.handle].onLetGo(drag.moved ? timeAt(event.clientX + drag.away) : drag.ms);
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
          className={cx(
            "absolute rounded-full border-2 border-ink",
            i === active
              ? "top-2 z-10 -ml-3.5 size-7 bg-crest"
              : "top-1 -ml-2 h-4 w-4 bg-paper pointer-coarse:top-3 pointer-coarse:-ml-2.5 pointer-coarse:size-5",
          )}
          style={{ left: share(placeOf(i)) }}
        >
          {drag?.handle === i && active === undefined && (
            <span
              className={cx(
                // On a touch screen it is higher, because the finger lies on the handle.
                "pointer-events-none absolute bottom-5 rounded bg-ink-high px-2 py-0.5 text-sm font-semibold tabular-nums text-paper pointer-coarse:bottom-8",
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
