import { Blocks, FILL, House, Panel, Part, Person, type Drawing } from "./parts";

/** The ring says which one. The words for a thing, a place and "his" are under it, and then the commas. */
export const RING_AROUND_ONE: Drawing = {
  about: "Five people. One of them holds a phone and has a ring around him: the man who called. Under them a shoe with which, a house with where, and a bag with whose. At the bottom: students who study, without commas, and Lola, who sings, with commas.",
  partsOf: (right) => {
    if (right === "who called") return ["one"];
    if (right === "who study hard") return ["needed"];
    return [right.startsWith(",") ? "extra" : right];
  },
  Picture: () => (
    <>
      <Part name="one" ring={{ x: 4, y: 6, width: 352, height: 110 }}>
        <Panel x={180} width={352} height={110} />
        {[40, 96, 256, 316].map((x, i) => (
          <Person key={x} x={x} y={72} size={1.15} fill="grey" hair={i % 2 ? "short" : "long"} />
        ))}
        <Person x={170} y={72} size={1.15} fill="form" />
        <rect x={184} y={33} width={8} height={17} rx={2} className={FILL.dark} />
        <path d="M199 34q5 7 0 14M205 30q8 11 0 22" strokeWidth={2} />
        <ellipse cx={178} cy={43} rx={44} ry={33} className="stroke-[#c0392b]" strokeWidth={4} />
        <Blocks x={180} y={82} size={16} gap={3} blocks={[{ text: "the man", fill: "who" }, { text: "who called", fill: "form" }]} />
      </Part>
      {(["which", "where", "whose"] as const).map((name, i) => {
        const x = 60 + i * 120;
        return (
          <Part key={name} name={name} ring={{ x: x - 56, y: 122, width: 112, height: 54 }}>
            <Panel x={x} y={122} width={112} height={54} />
            {ICONS[name]}
            <Blocks x={x + 22} y={135} size={15} blocks={[{ text: name, fill: "form" }]} />
          </Part>
        );
      })}
      <Part name="needed" ring={{ x: 4, y: 182, width: 172, height: 52 }}>
        <Panel x={90} y={182} width={172} height={52} />
        <Blocks x={90} y={195} size={14.5} gap={3} blocks={[{ text: "students", fill: "who" }, { text: "who study", fill: "form" }]} />
      </Part>
      <Part name="extra" ring={{ x: 184, y: 182, width: 172, height: 52 }}>
        <Panel x={270} y={182} width={172} height={52} />
        <Blocks x={270} y={195} size={14.5} gap={3} blocks={[{ text: "Lola", fill: "who" }, { text: ", who sings,", fill: "form" }]} />
      </Part>
    </>
  ),
};

const ICONS = {
  which: <path d="M12 162v-22l13 0q1 9 10 12 10 2 11 10ZM12 156h33" className={FILL.right} />,
  where: <House x={146} y={163} size={0.6} />,
  whose: (
    <>
      <rect x={252} y={142} width={30} height={22} rx={4} className={FILL.wrong} />
      <path d="M260 142v-4q0-4 4-4h6q4 0 4 4v4M252 151h30" />
    </>
  ),
};
