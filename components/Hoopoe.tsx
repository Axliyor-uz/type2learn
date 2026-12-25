import { useId } from "react";
import { MASCOT_NAME } from "@/lib/app";
import { cx } from "@/lib/cx";

export const FEATHERS = 7;

/** Degrees from "straight up", from the front feather to the back one. */
const OPEN = [42, 21, 0, -21, -42, -63, -84];
const FOLDED = [-66, -71, -76, -81, -86, -91, -96];
const LENGTH = [0.8, 0.93, 1.02, 1.06, 1.02, 0.92, 0.78];
const HEAD = { x: 126, y: 68 };

export interface HoopoeProps {
  /** 0 is folded, 1 is fully open. */
  crest: number;
  /** Which feathers have ink on the tip, from front to back. */
  ink: number | readonly boolean[];
  className?: string;
  /** Leave it out when the bird is only decoration. */
  label?: string;
  /** Drawn on top of the bird, in its coordinates (200 × 190). */
  children?: React.ReactNode;
}

/** Where the tip of an open feather is, moved out by `gap`. */
export function featherTip(index: number, gap = 0): { x: number; y: number } {
  const angle = (OPEN[index] * Math.PI) / 180;
  const reach = 64 * LENGTH[index] + gap;
  return { x: HEAD.x + Math.sin(angle) * reach, y: HEAD.y - Math.cos(angle) * reach };
}

/** Safar, a hoopoe with pen nibs for a crest. */
export function Hoopoe({ crest, ink, className, label, children }: HoopoeProps) {
  const id = useId();
  const open = Math.min(1, Math.max(0, crest));
  const hasInk = (i: number) => (typeof ink === "number" ? i < ink : (ink[i] ?? false));

  return (
    <svg
      viewBox="0 0 200 190"
      className={cx("overflow-visible", className)}
      role={label ? "img" : undefined}
      aria-label={label ? `${MASCOT_NAME} the hoopoe. ${label}` : undefined}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <clipPath id={`${id}wing`}>
          <path d="M118 90C97 90 62 114 40 159C70 164 110 152 122 119C126 106 124 95 118 90Z" />
        </clipPath>
        <clipPath id={`${id}tail`}>
          <path d="M62 132L16 168C10 174 15 182 23 180L78 156Z" />
        </clipPath>
      </defs>

      <g fill="none" stroke="#93a1b8" strokeWidth="3.2" strokeLinecap="round">
        <path d="M88 158V180M80 180H99" />
        <path d="M103 155V180M95 180H114" />
      </g>

      <path d="M62 132L16 168C10 174 15 182 23 180L78 156Z" fill="#2b3954" />
      <path clipPath={`url(#${id}tail)`} d="M34 140L56 180" stroke="#f1ebdd" strokeWidth="9" />

      {/* The front feather is drawn last, on top of the others. */}
      {OPEN.map((_, i) => FEATHERS - 1 - i).map((i) => (
        <g
          key={i}
          className="transition-transform duration-500 ease-out"
          style={{
            transform: `rotate(${FOLDED[i] + (OPEN[i] - FOLDED[i]) * open}deg)`,
            transformOrigin: `${HEAD.x}px ${HEAD.y}px`,
          }}
        >
          <g transform={`translate(${HEAD.x} ${HEAD.y}) scale(${LENGTH[i]})`}>
            <path
              d="M0 -10C-6 -22 -9.500 -36 -6.500 -47L0 -64L6.500 -47C9.500 -36 6 -22 0 -10Z"
              fill={i % 2 ? "#d98c55" : "#efa771"}
            />
            <path
              d="M-6.500 -47L0 -64L6.500 -47C3 -44.500 -3 -44.500 -6.500 -47Z"
              fill="#7ea2f5"
              className={cx("transition-opacity duration-500", !hasInk(i) && "opacity-0")}
            />
            <g opacity="0.7" fill="#121a26" stroke="#121a26" strokeWidth="1.300">
              <path d="M0 -62V-40" />
              <circle cy="-38" r="1.500" />
            </g>
          </g>
        </g>
      ))}

      <path
        d="M112 54C94 76 60 108 48 146C62 166 98 168 118 150C140 131 150 104 147 78C146 58 126 46 112 54Z"
        fill="#efa771"
      />
      <path d="M118 90C97 90 62 114 40 159C70 164 110 152 122 119C126 106 124 95 118 90Z" fill="#2b3954" />
      <g clipPath={`url(#${id}wing)`} fill="none" stroke="#f1ebdd" strokeWidth="6.500">
        <path d="M84 88Q104 112 116 146M66 98Q88 124 98 160M48 112Q70 136 78 168" />
      </g>
      <path d="M145 60C166 60 187 70 200 89C183 78 164 72 146 71Z" fill="#93a1b8" />
      <circle cx="132" cy="64" r="4.200" fill="#121a26" />
      <circle cx="133.500" cy="62.500" r="1.400" fill="#f1ebdd" />
      {children}
    </svg>
  );
}
