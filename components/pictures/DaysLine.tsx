import { Arrow, Blocks, Dot, FILL, Label, Panel, Part, type Drawing } from "./parts";

const DAYS = ["Thu", "Fri", "Sat", "Sun", "Mon"].map((day, i) => ({ day, x: 118 + i * 50 }));
const GROUP = [[-22, -10], [0, -18], [22, -10], [-20, 13], [2, 19], [23, 12]] as const;

/** The days up to Monday. "By" is one moment, and "until" is all the time. */
export const DAYS_LINE: Drawing = {
  about: "A line of days. “By Monday” is one dot before Monday. “Until Monday” is a bar that goes up to Monday. Under it: ago goes back in time, between two boxes, among many, and besides is one more.",
  partsOf: (right) => [right === "bought" ? "ago" : right.toLowerCase()],
  Picture: () => (
    <>
      <Part name="by" ring={{ x: 4, y: 6, width: 352, height: 62 }}>
        <Panel x={180} width={352} height={62} />
        <Blocks x={48} y={21} size={18} blocks={[{ text: "by", fill: "form" }]} />
        <Days y={30} />
        <Dot x={243} y={30} r={9} />
      </Part>
      <Part name="until" ring={{ x: 4, y: 76, width: 352, height: 62 }}>
        <Panel x={180} y={76} width={352} height={62} />
        <Blocks x={48} y={91} size={18} blocks={[{ text: "until", fill: "form" }]} />
        <Days y={100} />
        <rect x={118} y={92} width={200} height={16} rx={5} className={FILL.form} />
      </Part>
      <Part name="ago" ring={{ x: 4, y: 146, width: 82, height: 88 }}>
        <Panel x={45} y={146} width={82} height={88} />
        <path d="M16 186H74" />
        <circle cx={66} cy={186} r={4} className={FILL.dark} />
        <Arrow from={[64, 175]} to={[26, 176]} bend={0.35} />
        <Blocks x={45} y={201} size={15} blocks={[{ text: "ago", fill: "form" }]} />
      </Part>
      <Part name="between" ring={{ x: 94, y: 146, width: 82, height: 88 }}>
        <Panel x={135} y={146} width={82} height={88} />
        <rect x={102} y={162} width={20} height={28} rx={2} className={FILL.grey} />
        <rect x={148} y={162} width={20} height={28} rx={2} className={FILL.grey} />
        <Dot x={135} y={180} r={9} />
        <Blocks x={135} y={201} size={15} blocks={[{ text: "between", fill: "form" }]} />
      </Part>
      <Part name="among" ring={{ x: 184, y: 146, width: 82, height: 88 }}>
        <Panel x={225} y={146} width={82} height={88} />
        {GROUP.map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={225 + x} cy={174 + y} r={7} className={FILL.grey} />
        ))}
        <Dot x={225} y={174} r={8} />
        <Blocks x={225} y={201} size={15} blocks={[{ text: "among", fill: "form" }]} />
      </Part>
      <Part name="besides" ring={{ x: 274, y: 146, width: 82, height: 88 }}>
        <Panel x={315} y={146} width={82} height={88} />
        <circle cx={292} cy={176} r={11} className={FILL.who} />
        <path d="M315 169v14M308 176h14" strokeWidth={3.5} />
        <Dot x={338} y={176} r={11} />
        <Blocks x={315} y={201} size={15} blocks={[{ text: "besides", fill: "form" }]} />
      </Part>
    </>
  ),
};

function Days({ y }: { y: number }) {
  return (
    <>
      <path d={`M88 ${y}H346`} />
      {DAYS.map(({ day, x }) => (
        <g key={day}>
          <path d={`M${x} ${y - 6}v12`} />
          <Label x={x} y={y + 25}>
            {day}
          </Label>
        </g>
      ))}
    </>
  );
}
