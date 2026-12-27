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
  /** The parts of the drawing that explain a right answer. */
  partsOf: (right: string) => readonly string[];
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
