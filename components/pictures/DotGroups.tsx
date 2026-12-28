import { Blocks, Dot, FILL, Panel, Part, type Drawing } from "./parts";

const SIX = [-24, 24].flatMap((y) => [-30, 0, 30].map((x) => [x, y / 2] as const));
const grey = (x: number, y: number) => <circle key={`${x} ${y}`} cx={x} cy={y} r={9} className={FILL.grey} />;

const GROUPS: readonly { name: string; text: string; dots: React.ReactNode }[] = [
  {
    name: "each",
    text: "each, every",
    dots: [-36, -12, 12, 36].map((x) => (
      <g key={x}>
        <circle cx={x} r={11.5} />
        <Dot x={x} y={0} r={6.5} />
      </g>
    )),
  },
  {
    name: "all",
    text: "all",
    dots: (
      <>
        <rect x={-46} y={-28} width={92} height={56} rx={26} />
        {SIX.map(([x, y]) => (
          <Dot key={`${x} ${y}`} x={x} y={y} r={8} />
        ))}
      </>
    ),
  },
  {
    name: "one-of",
    text: "one of",
    dots: (
      <>
        {SIX.map(([x, y], i) => i !== 4 && grey(x, y))}
        <Dot x={0} y={12} r={9} />
        <circle cx={0} cy={12} r={14.5} strokeWidth={3} />
      </>
    ),
  },
  {
    name: "both",
    text: "both … and",
    dots: (
      <>
        <Dot x={-20} y={0} r={15} />
        <Dot x={20} y={0} r={15} />
      </>
    ),
  },
  {
    name: "either",
    text: "either … or",
    dots: (
      <>
        <Dot x={-20} y={0} r={15} />
        <circle cx={20} r={15} strokeDasharray="3 6" />
      </>
    ),
  },
  {
    name: "neither",
    text: "neither … nor",
    dots: [-20, 20].map((x) => (
      <g key={x}>
        <circle cx={x} r={15} className={FILL.white} />
        <path d={`M${x - 9}-9l18 18M${x + 9}-9l-18 18`} className="stroke-[#c0392b]" strokeWidth={4} />
      </g>
    )),
  },
];

/** From one by one to nobody. Orange dots are the ones that you talk about. */
export const DOT_GROUPS: Drawing = {
  about: "Groups of dots. Each, every: one by one. All: a ring around the whole group. One of: one dot of many. Both … and: two of two. Either … or: one of two. Neither … nor: none of two.",
  partsOf: (right) =>
    ({ lives: ["one-of"], street: ["each"], either: ["either"], nor: ["neither"], are: ["all"], have: ["neither"] })[right] ?? [],
  Picture: () =>
    GROUPS.map(({ name, text, dots }, i) => {
      const [x, y] = [60 + (i % 3) * 120, i < 3 ? 6 : 124];
      return (
        <Part key={name} name={name} ring={{ x: x - 57, y, width: 114, height: 110 }}>
          <Panel x={x} y={y} width={114} height={110} />
          <g transform={`translate(${x} ${y + 41})`}>{dots}</g>
          <Blocks x={x} y={y + 77} size={14} blocks={[{ text, fill: "form" }]} />
        </Part>
      );
    }),
};
