import { Blocks, FILL, House, Panel, Part, Person, Span, TimeLine, type Drawing } from "./parts";

const SNOW = [[204, 162], [226, 186], [246, 158], [262, 200], [282, 170], [304, 192], [322, 160], [340, 182], [214, 212], [334, 214], [298, 216]] as const;

/** The village is only in the past. The snow is normal now, so the person smiles. */
export const VILLAGE_AND_SNOW: Drawing = {
  about: "A line of time. A village ends before now: I used to live there, but I live there no longer. Under it a person smiles in the snow: I am used to snow.",
  partsOf: (right) => {
    if (/^(no longer|anymore)$/.test(right)) return ["over"];
    return [right === "getting" ? "normal" : "past"];
  },
  Picture: () => (
    <>
      <Panel x={180} width={352} height={126} />
      <TimeLine y={96} now={318} />
      <Part name="past">
        <House x={62} y={64} size={0.95} />
        <House x={112} y={64} size={0.95} fill="right" />
        <House x={162} y={64} size={0.95} fill="form" />
        <Span from={34} to={196} y={79} done />
        <Blocks x={115} y={103} size={14} gap={3} blocks={[{ text: "used to", fill: "form" }, { text: "live" }]} />
      </Part>
      <Part name="over">
        <Blocks x={268} y={24} size={15.5} blocks={[{ text: "no longer", fill: "form" }]} />
        <path d="M206 79H306" strokeDasharray="1 7" />
        <path d="M250 65l28 28M278 65l-28 28" className="stroke-[#c0392b]" strokeWidth={5} />
      </Part>
      <Part name="normal" ring={{ x: 4, y: 140, width: 352, height: 94 }}>
        <Panel x={180} y={140} width={352} height={94} />
        <Blocks x={102} y={174} size={17} gap={3} blocks={[{ text: "am", fill: "form" }, { text: "used to", fill: "form" }, { text: "snow" }]} />
        <path d="M198 226q40-10 74-4t74 0" />
        {SNOW.map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r={3.5} className={FILL.white} strokeWidth={2} />
        ))}
        <Person x={272} y={222} size={1.45} />
      </Part>
    </>
  ),
};
