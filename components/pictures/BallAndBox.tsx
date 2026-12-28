import { Apple, Blocks, FILL, Label, Panel, Part, type Drawing } from "./parts";

const ORDER = [
  { text: "nice", x: 218 },
  { text: "old", x: 263 },
  { text: "Uzbek", x: 314 },
];

/** One ball is too big for the box, and the other one is small enough. */
export const BALL_AND_BOX: Drawing = {
  about: "A ball is too big for its box, and another ball is small enough. Less water in a glass, and fewer apples. Three adjectives in their order: nice, old, Uzbek.",
  partsOf: (right) => {
    if (/enough/.test(right)) return ["enough"];
    return [/^nice/.test(right) ? "order" : right];
  },
  Picture: () => (
    <>
      <Part name="too" ring={{ x: 4, y: 6, width: 172, height: 132 }}>
        <Panel x={90} width={172} height={132} />
        <circle cx={90} cy={47} r={33} className={FILL.form} />
        <path d="M66 24q24 20 48 1M58 54q30 22 64 1" />
        <path d="M64 60v36h52v-36Z" className={FILL.grey} />
        <Blocks x={90} y={103} size={16} blocks={[{ text: "too", fill: "form" }, { text: "big" }]} />
      </Part>
      <Part name="enough" ring={{ x: 184, y: 6, width: 172, height: 132 }}>
        <Panel x={270} width={172} height={132} />
        <path d="M244 44v52h52v-52" className={FILL.grey} />
        <circle cx={270} cy={76} r={19} className={FILL.form} />
        <path d="M256 63q14 12 28 0M252 80q18 13 36 0" />
        <Blocks x={270} y={103} size={16} blocks={[{ text: "small" }, { text: "enough", fill: "form" }]} />
      </Part>
      <Part name="less" ring={{ x: 4, y: 146, width: 82, height: 88 }}>
        <Panel x={45} y={146} width={82} height={88} />
        <path d="M27 153l4 38h28l4-38Z" className={FILL.white} />
        <path d="M30 181l1 10h28l1-10Z" className={FILL.who} />
        <Blocks x={45} y={200} size={15} blocks={[{ text: "less", fill: "form" }]} />
      </Part>
      <Part name="fewer" ring={{ x: 94, y: 146, width: 82, height: 88 }}>
        <Panel x={135} y={146} width={82} height={88} />
        <Apple x={120} y={175} />
        <Apple x={150} y={175} />
        <Blocks x={135} y={200} size={15} blocks={[{ text: "fewer", fill: "form" }]} />
      </Part>
      <Part name="order" ring={{ x: 184, y: 146, width: 172, height: 88 }}>
        <Panel x={270} y={146} width={172} height={88} />
        {ORDER.map(({ text, x }, i) => (
          <g key={text}>
            <Label x={x} y={175} size={17}>
              {String(i + 1)}
            </Label>
            <Blocks x={x} y={190} size={15} blocks={[{ text, fill: "form" }]} />
          </g>
        ))}
      </Part>
    </>
  ),
};
