"use client";

import { useCallback, useState } from "react";
import { useTouch } from "@/hooks/useTouch";
import { daysBetween } from "@/lib/day";
import { longDay, shortDay } from "@/lib/format";
import { dayTicks } from "@/lib/stats";
import { ownSwipes } from "@/lib/swipes";
import type { DayKey } from "@/lib/types";

export interface LineChartProps {
  /** What the line shows, for screen readers. */
  label: string;
  points: readonly { day: DayKey; value: number }[];
  /** The first and the last day of the chart, also when nothing happened then. */
  from: DayKey;
  to: DayKey;
  /** Numbers on the left. The first and the last one are the ends of the chart. */
  ticks: readonly number[];
  format: (value: number) => string;
  color: string;
}

const HEIGHT = 230;
const EDGE = { top: 16, right: 46, bottom: 30, left: 44 };
const FLOOR = HEIGHT - EDGE.bottom;

/** Every day gets a dot only when no two dots are closer than this. */
const ROOM_FOR_DOTS = 18;

/** The width of the chart. A finger that goes sideways reads the days. */
function useChartBox() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    const endSwipes = ownSwipes(node, "sideways");
    return () => {
      observer.disconnect();
      endSwipes();
    };
  }, []);
  return [ref, width] as const;
}

/** One value for each day. Read it with the mouse or with the arrow keys. */
export function LineChart({ label, points, from, to, ticks, format, color }: LineChartProps) {
  const [box, width] = useChartBox();
  const [active, setActive] = useState<number | null>(null);
  const touch = useTouch();

  const span = daysBetween(from, to);
  const room = Math.max(0, width - EDGE.left - EDGE.right);
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const x = (day: DayKey) => EDGE.left + (span === 0 ? 0.5 : daysBetween(from, day) / span) * room;
  const y = (value: number) => FLOOR - ((value - low) / (high - low)) * (FLOOR - EDGE.top);

  const places = points.map((point) => ({ ...point, x: x(point.day), y: y(point.value) }));
  const last = places[places.length - 1];
  const shown = active === null ? undefined : places[Math.min(active, places.length - 1)];
  const dots = places.every((place, i) => i === 0 || place.x - places[i - 1].x >= ROOM_FOR_DOTS);

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const at = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const distances = places.map((place) => Math.abs(place.x - at));
    setActive(distances.indexOf(Math.min(...distances)));
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const now = active ?? places.length - 1;
    const to = {
      ArrowLeft: Math.max(0, now - 1),
      ArrowRight: Math.min(places.length - 1, now + 1),
      Home: 0,
      End: places.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setActive(to);
  }

  return (
    <div
      ref={box}
      role="group"
      aria-label={`${label}. A line chart. ${touch ? "Touch it to read the days." : "Read the days with the left and right arrow keys."}`}
      tabIndex={0}
      className="relative touch-pan-y rounded-lg"
      style={{ height: HEIGHT }}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive((now) => now ?? places.length - 1)}
      onBlur={() => setActive(null)}
      onKeyDown={onKeyDown}
    >
      {width > 0 && last && (
        <svg aria-hidden width={width} height={HEIGHT} className="block text-xs">
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={EDGE.left} x2={width - EDGE.right} y1={y(tick)} y2={y(tick)} className="stroke-ink-high" />
              <text x={EDGE.left - 10} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-paper-faint tabular-nums">
                {format(tick)}
              </text>
            </g>
          ))}
          {dayTicks(from, to, room < 420 ? 3 : 5).map((day) => (
            <text key={day} x={x(day)} y={HEIGHT - 8} textAnchor="middle" className="fill-paper-faint">
              {shortDay(day)}
            </text>
          ))}
          {shown && <line x1={shown.x} x2={shown.x} y1={EDGE.top} y2={FLOOR} className="stroke-paper-faint" />}
          <polyline
            points={places.map((place) => `${place.x},${place.y}`).join(" ")}
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {places.map(
            (place) =>
              (dots || place === last || place === shown) && (
                <circle
                  key={place.day}
                  cx={place.x}
                  cy={place.y}
                  r={place === shown ? 6 : 4}
                  fill={color}
                  strokeWidth="2"
                  className="stroke-ink"
                />
              ),
          )}
          <text
            x={last.x + 11}
            y={last.y}
            dy="0.35em"
            strokeWidth="5"
            className="fill-paper stroke-ink text-sm font-semibold [paint-order:stroke]"
          >
            {format(last.value)}
          </text>
        </svg>
      )}
      {shown && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-paper px-3 py-1.5 text-center text-ink"
          style={{
            left: Math.min(Math.max(shown.x, 60), width - 60),
            top: shown.y,
            transform: shown.y < 80 ? "translate(-50%, 14px)" : "translate(-50%, calc(-100% - 14px))",
          }}
        >
          <p className="font-semibold leading-tight">{format(shown.value)}</p>
          <p className="text-xs">{longDay(shown.day, to)}</p>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {shown && `${longDay(shown.day, to)}: ${format(shown.value)}`}
      </p>
    </div>
  );
}
