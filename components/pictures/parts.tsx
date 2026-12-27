/**
 * The parts of the grammar drawings. Every drawing is 360 wide and 240 high and lies on paper.
 * It has the lines of the word pictures, flat colours and only a few words.
 */
import { createContext, use } from "react";
import { cx } from "@/lib/cx";

/** The names of the parts that an answer is about. null: nothing is marked. */
export type Marks = readonly string[] | null;

export interface Drawing {
  /** What the drawing shows, for a screen reader. */
  about: string;
  Picture: () => React.ReactNode;
  /** The parts of the drawing that explain a right answer. `sentence` has the answer in it. */
  partsOf: (right: string, sentence: string) => readonly string[];
}

/** The same colour has the same meaning in every drawing. Orange is always the grammar. */
export const FILL = {
  form: "fill-crest",
  who: "fill-nib",
  right: "fill-good",
  wrong: "fill-bad",
  white: "fill-[#fffdf8]",
  grey: "fill-[#d9d3c4]",
  dark: "fill-[#14233f]",
} as const;
export type Fill = keyof typeof FILL;

const MarksContext = createContext<Marks>(null);

/** The paper of a drawing. The lines have 2.5 px, however large the drawing is. */
export function Canvas({ about, marks, children }: { about: string; marks: Marks; children: React.ReactNode }) {
  return (
    <MarksContext value={marks}>
      <svg
        role="img"
        aria-label={about}
        viewBox="0 0 360 240"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="block h-auto w-full fill-none stroke-[#14233f] **:[vector-effect:non-scaling-stroke]"
      >
        {children}
      </svg>
    </MarksContext>
  );
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A part with a name. When other parts are marked, it is pale. When it is marked itself, it gets
 * a ring, if it has a box for one.
 */
export function Part({ name, ring, children }: { name: string; ring?: Box; children: React.ReactNode }) {
  const marks = use(MarksContext);
  const marked = marks?.includes(name) ?? false;
  const pale = marks !== null && !marked;
  return (
    <g data-part={name} data-marked={marked || undefined} className={cx("transition-opacity duration-300", pale && "opacity-25")}>
      {/* The parts inside a pale part must not get pale two times. */}
      <MarksContext value={pale ? null : marks}>{children}</MarksContext>
      {marked && ring && <rect {...ring} rx={14} strokeWidth={6} className="animate-open stroke-crest-deep" />}
    </g>
  );
}

/** A few words. `lesson` is for English that the learner learns, with the letters of the lessons. */
export function Label({
  x,
  y,
  size = 14,
  lesson = false,
  anchor = "middle",
  children,
}: {
  x: number;
  y: number;
  size?: number;
  lesson?: boolean;
  anchor?: "start" | "middle" | "end";
  children: string;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      className={cx("fill-[#14233f] stroke-none", lesson ? "font-lesson font-bold" : "font-sans font-semibold")}
    >
      {children}
    </text>
  );
}

/** A white card for one of two or three things to compare. Its middle is at x. */
export function Panel({ x, y = 6, width, height = 228 }: { x: number; y?: number; width: number; height?: number }) {
  return <rect x={x - width / 2} y={y} width={width} height={height} rx={14} className={FILL.white} />;
}

export interface Block {
  text: string;
  fill?: Fill;
  /** A line through it: this word is not here. */
  out?: boolean;
}

const BLOCK_SIZE = 16;
/** SVG cannot measure a text before it is drawn, and this is near enough for short words. */
const blockWidth = (text: string, size: number) => text.length * size * 0.5 + size * 1.15;

/** How wide the blocks are together. */
export function blocksWidth(blocks: readonly Block[], size = BLOCK_SIZE, gap = 4): number {
  return blocks.reduce((sum, { text }) => sum + blockWidth(text, size), 0) + gap * (blocks.length - 1);
}

/** A sentence in coloured blocks. Its middle is at x, and its top is at y. */
export function Blocks({
  x,
  y,
  blocks,
  size = BLOCK_SIZE,
  gap = 4,
}: {
  x: number;
  y: number;
  blocks: readonly Block[];
  size?: number;
  gap?: number;
}) {
  const height = size * 1.75;
  let left = x - blocksWidth(blocks, size, gap) / 2;
  return blocks.map(({ text, fill = "white", out }, i) => {
    const width = blockWidth(text, size);
    const start = left;
    left += width + gap;
    return (
      <g key={i}>
        <rect x={start} y={y} width={width} height={height} rx={7} className={FILL[fill]} />
        <Label x={start + width / 2} y={y + height / 2 + size * 0.33} size={size} lesson>
          {text}
        </Label>
        {out && <path d={`M${start + 5} ${y + height - 5}L${start + width - 5} ${y + 5}`} className="stroke-[#c0392b]" strokeWidth={4} />}
      </g>
    );
  });
}

/** A person down to the shoulders. The middle of the bottom is at (x, y). */
export function Person({ x, y, size = 1, fill = "who", hair = "short" }: { x: number; y: number; size?: number; fill?: Fill; hair?: "short" | "long" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {hair === "long" && <path d="M-14-14C-20-52 20-52 14-14Z" className="fill-[#8a5a3a]" />}
      <path d="M-20 0v-5a13 13 0 0 1 13-13H7A13 13 0 0 1 20-5v5Z" className={FILL[fill]} />
      <circle cy={-28} r={11} className="fill-[#ffdfb5]" />
      {hair === "short" ? (
        <path d="M-11-29c-1-13 23-13 22 0-5-5-17-5-22 0Z" className="fill-[#8a5a3a]" />
      ) : (
        <path d="M-11-28C-9-36-4-37 1-37c5 0 9 3 10 9" />
      )}
      <path d="M-4-27v.500M4-27v.500" />
      <path d="M-3.500-22.500q3.500 3 7 0" strokeWidth={2} />
    </g>
  );
}

/** A cat, for "it". The middle of the bottom is at (x, y). */
export function Cat({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-13 0c-1-11 5-15 13-15s14 4 13 15Z" className={FILL.grey} />
      <path d="M-13-32l3 7a13 12 0 1 0 20 0l3-7-8 4a15 15 0 0 0-10 0Z" className={FILL.grey} />
      <path d="M-5-19v.500M5-19v.500M-2-14q2 2 4 0" />
    </g>
  );
}

/** The thing that is somewhere, or happens at some time. */
export function Dot({ x, y, r = 10 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} className={FILL.form} />;
}

/** A dot in a box, on it, or at one point of a map. The middle of the bottom is at (x, y). */
export function DotBox({ x, y, place }: { x: number; y: number; place: "in" | "on" | "at" }) {
  if (place === "at") {
    return (
      <>
        <ellipse cx={x} cy={y} rx={20} ry={5} className={FILL.grey} />
        <path d={`M${x} ${y}c-5-13-19-19-19-35a19 19 0 0 1 38 0c0 16-14 22-19 35Z`} className={FILL.form} />
        <circle cx={x} cy={y - 35} r={7} className={FILL.white} />
      </>
    );
  }
  return place === "in" ? (
    <>
      <path d={`M${x - 34} ${y - 46}v46h68v-46`} className={FILL.grey} />
      <Dot x={x} y={y - 14} />
    </>
  ) : (
    <>
      <rect x={x - 34} y={y - 34} width={68} height={34} rx={2} className={FILL.grey} />
      <Dot x={x} y={y - 45} />
    </>
  );
}

/** One decimal is enough for a place. */
const round = (value: number) => Math.round(value * 10) / 10;

export function Clock({ x, y, r = 28, hours, minutes = 0 }: { x: number; y: number; r?: number; hours: number; minutes?: number }) {
  /** From the middle, or from `from`, to the edge. `turn` is a part of the whole circle. */
  const line = (turn: number, to: number, from = 0) => {
    const at = (length: number) =>
      `${round(x + Math.sin(turn * 2 * Math.PI) * length * r)} ${round(y - Math.cos(turn * 2 * Math.PI) * length * r)}`;
    return `M${at(from)}L${at(to)}`;
  };
  return (
    <>
      <circle cx={x} cy={y} r={r} className={FILL.white} />
      <path d={[0, 0.25, 0.5, 0.75].map((turn) => line(turn, 0.86, 0.76)).join("")} strokeWidth={2} />
      <path d={line((hours + minutes / 60) / 12, 0.46) + line(minutes / 60, 0.66)} strokeWidth={3.5} />
    </>
  );
}

/** A page of a calendar with a year or a day. Its middle is at (x, y). */
export function CalendarPage({
  x,
  y,
  width = 68,
  height = 54,
  size = 17,
  fill = "white",
  children,
}: Omit<Box, "width" | "height"> & { width?: number; height?: number; size?: number; fill?: Fill; children?: string }) {
  const [left, top] = [x - width / 2, y - height / 2];
  const head = height * 0.27;
  return (
    <>
      <rect x={left} y={top} width={width} height={height} rx={6} className={FILL[fill]} />
      <path d={`M${left} ${top + head}v${6 - head}q0-6 6-6h${width - 12}q6 0 6 6v${head - 6}Z`} className={FILL.who} />
      <path d={`M${x - width * 0.25} ${top - 4}v8M${x + width * 0.25} ${top - 4}v8`} />
      {children && (
        <Label x={x} y={top + head + (height - head) / 2 + size * 0.35} size={size} lesson>
          {children}
        </Label>
      )}
    </>
  );
}

/** Its middle is at (x, y). */
export function Apple({ x, y, size = 1, fill = "right" }: { x: number; y: number; size?: number; fill?: Fill }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M0-5C-4-9-12-8-12 1c0 7 6 14 12 10 6 4 12-3 12-10C12-8 4-9 0-5Z" className={FILL[fill]} />
      <path d="M0-5q0-5 3-8" />
    </g>
  );
}

/** From one place to another. */
export function Arrow({ from, to, bend = 0 }: { from: readonly [number, number]; to: readonly [number, number]; bend?: number }) {
  const [[x1, y1], [x2, y2]] = [from, to];
  // The middle goes to one side, so the arrow is not straight.
  const [mx, my] = [(x1 + x2) / 2 - (y2 - y1) * bend, (y1 + y2) / 2 + (x2 - x1) * bend];
  const turn = Math.atan2(y2 - my, x2 - mx);
  const side = (angle: number) => `L${round(x2 - 9 * Math.cos(turn + angle))} ${round(y2 - 9 * Math.sin(turn + angle))}`;
  return <path d={`M${x1} ${y1}Q${round(mx)} ${round(my)} ${x2} ${y2}${side(0.55)}M${x2} ${y2}${side(-0.55)}`} />;
}

/** A line of time that goes to the right. Years or words are under it. `now` is the place of today. */
export function TimeLine({ y, now, marks = [] }: { y: number; now: number; marks?: readonly { x: number; text: string }[] }) {
  return (
    <>
      <path d={`M14 ${y}H346M338 ${y - 7}l8 7-8 7`} />
      {marks.map(({ x, text: mark }) => (
        <g key={mark}>
          <path d={`M${x} ${y - 6}v12`} />
          <Label x={x} y={y + 24}>
            {mark}
          </Label>
        </g>
      ))}
      <circle cx={now} cy={y} r={5} className={FILL.dark} />
      <Label x={now} y={y + 24}>
        now
      </Label>
    </>
  );
}

/** Something that goes on for a time. With `done` it has an end, and without it it goes on now. */
export function Span({ from, to, y, done, fill = "who" }: { from: number; to: number; y: number; done?: boolean; fill?: Fill }) {
  const [top, end] = [y - 11, to - 6];
  return done ? (
    <>
      <rect x={from} y={top} width={to - from} height={22} rx={7} className={FILL[fill]} />
      <path d={`M${to - 19} ${y}l4 4 8-9`} strokeWidth={3} />
    </>
  ) : (
    <path d={`M${from + 7} ${top}H${end}l12 11-12 11H${from + 7}q-7 0-7-7v-8q0-7 7-7Z`} className={FILL[fill]} />
  );
}

/** For things that are not possible. The middle is at (x, y). */
export function Cross({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <path d={`M${x - 6 * size} ${y - 6 * size}l${12 * size} ${12 * size}m0-${12 * size}l-${12 * size} ${12 * size}`} strokeWidth={4} className="stroke-[#c0392b]" />;
}

/** The middle of its bottom is at (x, y). */
export function House({ x, y, size = 1, fill = "who" }: { x: number; y: number; size?: number; fill?: Fill }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-20 0v-24h40V0Z" className={FILL.grey} />
      <path d="M-26-22L0-44 26-22Z" className={FILL[fill]} />
      <path d="M-13 0v-14h10V0" className={FILL.white} />
      <rect x={4} y={-16} width={10} height={8} className={FILL.white} />
    </g>
  );
}

/** What somebody says. The middle of the bubble is at (x, y), and its tail goes down, to the left or to the right. */
export function Bubble({
  x,
  y,
  width,
  height = 40,
  tail = "left",
  fill = "white",
}: Box & { tail?: "left" | "right"; fill?: Fill }) {
  const [w, h] = [width / 2 - 10, height / 2];
  return (
    <path
      transform={`translate(${x} ${y})${tail === "right" ? " scale(-1 1)" : ""}`}
      d={`M${-w} ${-h}H${w}q10 0 10 10V${h - 10}q0 10-10 10H${-w + 24}L${-w + 4} ${h + 13}l4-13h-8q-10 0-10-10V${-h + 10}q0-10 10-10Z`}
      className={FILL[fill]}
    />
  );
}
