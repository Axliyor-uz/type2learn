import { Arrow, Blocks, FILL, Panel, Part, type Drawing } from "./parts";

const BASKETS = [
  { name: "ing", x: 90, tag: "-ing", verbs: [["enjoy", "avoid"], ["finish"]] },
  { name: "to", x: 270, tag: "to", verbs: [["want", "hope"], ["decide"]] },
];

/** Every verb is in one basket. Only "stop" and "remember" go to both, and then the meaning changes. */
export const TWO_BASKETS: Drawing = {
  about: "Two baskets of verbs. Enjoy, avoid and finish are in the basket “-ing”. Want, hope and decide are in the basket “to”. Stop and remember are between them, with an arrow to each basket.",
  partsOf: (right, sentence) => {
    const basket = right.startsWith("to ") ? "to" : "ing";
    return /\b(stop|remember)\b/i.test(sentence) ? [basket, "both"] : [basket];
  },
  Picture: () => (
    <>
      {BASKETS.map(({ name, x, tag, verbs }) => (
        <Part key={name} name={name} ring={{ x: x - 86, y: 6, width: 172, height: 152 }}>
          <Panel x={x} width={172} height={152} />
          <Blocks x={x} y={18} size={16} gap={8} blocks={verbs[0].map((text) => ({ text }))} />
          <Blocks x={x} y={52} size={16} blocks={verbs[1].map((text) => ({ text }))} />
          <path d={`M${x - 62} 88h124l-12 58h-100Z`} className={FILL.grey} />
          <path d={`M${x - 68} 88h136`} strokeWidth={5} />
          <Blocks x={x} y={101} size={19} blocks={[{ text: tag, fill: "form" }]} />
        </Part>
      ))}
      <Part name="both" ring={{ x: 4, y: 166, width: 352, height: 68 }}>
        <Panel x={180} y={166} width={352} height={68} />
        <Arrow from={[92, 200]} to={[40, 184]} />
        <Blocks x={180} y={185} size={17} gap={8} blocks={[{ text: "stop" }, { text: "remember" }]} />
        <Arrow from={[268, 200]} to={[320, 184]} />
      </Part>
    </>
  ),
};
