import { Blocks, FILL, Panel, Part, Person, type Fill, type Drawing } from "./parts";

/** The same picture two times. The colour is on the one that the sentence is about. */
export const BUILDER_BUILDING: Drawing = {
  about: "The same builder and the same old building two times. First the builder has the colour: he built it. Then the building has the colour: it was built. Under them somebody cuts a person’s hair: I had my hair cut.",
  partsOf: (right) => {
    if (right === "cut") return ["for-me"];
    return [right === "built" ? "builder" : "building"];
  },
  Picture: () => (
    <>
      <Part name="builder" ring={{ x: 4, y: 6, width: 172, height: 146 }}>
        <Panel x={90} width={172} height={146} />
        <Builder x={36} fill="who" />
        <Building x={116} fill="grey" />
        <Blocks x={90} y={117} size={16} gap={3} blocks={[{ text: "he", fill: "who" }, { text: "built", fill: "form" }, { text: "it" }]} />
      </Part>
      <Part name="building" ring={{ x: 184, y: 6, width: 172, height: 146 }}>
        <Panel x={270} width={172} height={146} />
        <Builder x={216} fill="grey" />
        <Building x={296} fill="who" />
        <Blocks x={270} y={117} size={16} gap={3} blocks={[{ text: "it", fill: "who" }, { text: "was built", fill: "form" }]} />
      </Part>
      <Part name="for-me" ring={{ x: 4, y: 160, width: 352, height: 74 }}>
        <Panel x={180} y={160} width={352} height={74} />
        <Person x={46} y={230} size={1.35} />
        <g transform="translate(88 184) rotate(-20)">
          <path d="M-22-5L10 6M-22 5L10-6" strokeWidth={3.5} />
          <circle cx={15} cy={9} r={5.5} className={FILL.form} />
          <circle cx={15} cy={-9} r={5.500} className={FILL.form} />
        </g>
        <Blocks x={234} y={183} size={17} gap={3} blocks={[{ text: "I" }, { text: "had", fill: "form" }, { text: "my hair", fill: "who" }, { text: "cut", fill: "form" }]} />
      </Part>
    </>
  ),
};

function Builder({ x, fill }: { x: number; fill: Fill }) {
  return (
    <>
      <Person x={x} y={106} size={1.15} fill={fill} />
      <path d={`M${x - 17} 70h34M${x - 13} 70q0-15 13-15t13 15Z`} className={fill === "grey" ? FILL.grey : "fill-[#ffe08a]"} />
    </>
  );
}

/** A madrasa: a high gate with an arch between two towers. */
function Building({ x, fill }: { x: number; fill: Fill }) {
  return (
    <>
      <path d={`M${x - 26} 106V32h52v74Z`} className={FILL[fill]} />
      <path d={`M${x - 15} 106V66q0-14 15-22 15 8 15 22v40Z`} className={FILL.white} />
      {[x - 38, x + 38].map((tower) => (
        <g key={tower}>
          <path d={`M${tower - 8} 106l2-72h12l2 72Z`} className={FILL[fill]} />
          <path d={`M${tower - 8} 34q0-12 8-16 8 4 8 16Z`} className={FILL[fill]} />
        </g>
      ))}
    </>
  );
}
