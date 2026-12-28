import { Blocks, FILL, Panel, Part, type Drawing } from "./parts";

const BRIDGES = [
  { name: "also", text: "moreover", x: 90, y: 6 },
  { name: "so", text: "therefore", x: 270, y: 6 },
  { name: "but", text: "however", x: 90, y: 124 },
  { name: "goal", text: "in order to", x: 270, y: 124 },
] as const;

/** Two sentences and a bridge. The sign on the bridge says how you go from one to the other. */
export const FOUR_BRIDGES: Drawing = {
  about: "Four bridges between two sentences. A plus: moreover. An arrow: therefore. A turn: however. A flag: in order to.",
  partsOf: (right) => {
    if (right === "However") return ["but"];
    if (right === "Therefore") return ["so"];
    return [right.startsWith("in order") ? "goal" : "also"];
  },
  Picture: () =>
    BRIDGES.map(({ name, text, x, y }) => (
      <Part key={name} name={name} ring={{ x: x - 86, y, width: 172, height: 110 }}>
        <Panel x={x} y={y} width={172} height={110} />
        <g transform={`translate(${x} ${y})`}>
          <path d="M-46 60q46-22 92 0v10q-46-22-92 0Z" className={FILL.form} />
          {[-80, 36].map((left) => (
            <g key={left}>
              <rect x={left} y={44} width={44} height={28} rx={5} className={FILL.grey} />
              <path d={`M${left + 8} 53h28M${left + 8} 63h18`} />
            </g>
          ))}
          {SIGNS[name]}
        </g>
        <Blocks x={x} y={y + 78} size={15} blocks={[{ text, fill: "form" }]} />
      </Part>
    )),
};

const SIGNS = {
  also: <path d="M0 14v26M-13 27h26" strokeWidth={6} className="stroke-[#2e8b57]" />,
  so: <path d="M-18 28h34M5 17l12 11-12 11" strokeWidth={5} />,
  but: <path d="M-14 42V28q0-13 13-13t13 13v10M3 29l9 11 9-11" strokeWidth={5} className="stroke-[#c0392b]" />,
  goal: (
    <>
      <path d="M-8 48V10" strokeWidth={3.5} />
      <path d="M-8 11h26l-7 9 7 9H-8Z" className={FILL.right} />
    </>
  ),
};
