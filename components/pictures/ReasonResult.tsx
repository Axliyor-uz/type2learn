import { Arrow, Blocks, FILL, House, Panel, Part, type Drawing } from "./parts";

/** From the reason to the result, or back. "Although" turns the arrow to the other side. */
export const REASON_RESULT: Drawing = {
  about: "Rain is the reason, and a house is the result. An arrow with “so” goes to the result, and an arrow with “because” goes back to the reason. With “although” the arrow turns to a football: a surprise. “So that” has a flag: this is what you want.",
  partsOf: (right) => {
    if (right === "so") return ["so"];
    return [right === "so that" ? "goal" : right === "because" ? "because" : "surprise"];
  },
  Picture: () => (
    <>
      <Panel x={180} width={352} height={110} />
      <Rain x={52} y={28} />
      <House x={308} y={92} size={1.55} />
      <Part name="so">
        <Blocks x={180} y={16} size={17} blocks={[{ text: "so", fill: "form" }]} />
        <Arrow from={[102, 54]} to={[262, 54]} />
      </Part>
      <Part name="because">
        <Arrow from={[262, 72]} to={[102, 72]} />
        <Blocks x={180} y={80} size={17} blocks={[{ text: "because", fill: "form" }]} />
      </Part>
      <Part name="surprise" ring={{ x: 4, y: 124, width: 236, height: 110 }}>
        <Panel x={122} y={124} width={236} height={110} />
        <Rain x={48} y={140} />
        <path d="M86 160H134q14 0 14 12v4q0 12 14 12h12M165 180l9 8-9 8" />
        <circle cx={204} cy={184} r={22} className={FILL.white} />
        <path d="M204 174l10 7-4 12h-12l-4-12Z" className={FILL.dark} />
        <path d="M204 174v-12M214 181l11-4M210 193l7 10M198 193l-7 10M194 181l-11-4" />
        <Blocks x={102} y={200} size={17} blocks={[{ text: "although", fill: "form" }]} />
      </Part>
      <Part name="goal" ring={{ x: 248, y: 124, width: 108, height: 110 }}>
        <Panel x={302} y={124} width={108} height={110} />
        <path d="M300 190V136l26 11-26 11" className={FILL.right} />
        <path d="M278 190h44" />
        <Blocks x={302} y={200} size={16} blocks={[{ text: "so that", fill: "form" }]} />
      </Part>
    </>
  ),
};

function Rain({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-22 28h44a13 13 0 0 0 3-25a18 18 0 0 0-34-5a14 14 0 0 0-17 13a9 9 0 0 0 4 17Z" className={FILL.grey} />
      <path d="M-18 36l-4 10M-4 36l-4 10M10 36l-4 10M24 36l-4 10" className="stroke-nib" />
    </g>
  );
}
