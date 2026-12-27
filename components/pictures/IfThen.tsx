import { Blocks, FILL, House, Panel, Part, Person, type Drawing } from "./parts";

/** The rain is in the future, but its part has no "will". Only the other part has it. */
export const IF_THEN: Drawing = {
  about: "Rain from a cloud: if it rains, without “will”. A person at home: I will stay, with “will”.",
  partsOf: (right, sentence) => {
    const ifPart = /\bif\b[^,]*/i.exec(sentence)?.[0] ?? "";
    return [ifPart.includes(right) ? "if" : "will"];
  },
  Picture: () => (
    <>
      <Part name="if" ring={{ x: 4, y: 6, width: 172, height: 228 }}>
        <Panel x={90} width={172} />
        <path d="M54 92h72a21 21 0 0 0 5-41.500a29 29 0 0 0-56-8a23 23 0 0 0-27 21a14.500 14.500 0 0 0 6 28.500Z" className={FILL.grey} />
        <path d="M58 107l-7 18M82 107l-7 18M106 107l-7 18M130 107l-7 18M66 134l-6 15M90 134l-6 15M114 134l-6 15" className="stroke-nib" />
        <Blocks x={90} y={180} size={14.5} gap={3} blocks={[{ text: "If it" }, { text: "will", out: true }, { text: "rains", fill: "form" }]} />
      </Part>
      <Part name="will" ring={{ x: 184, y: 6, width: 172, height: 228 }}>
        <Panel x={270} width={172} />
        <House x={270} y={152} size={2.7} />
        <Person x={248} y={152} size={0.62} />
        <Blocks x={270} y={180} size={14.5} gap={3} blocks={[{ text: "I" }, { text: "will", fill: "form" }, { text: "stay" }]} />
      </Part>
    </>
  ),
};
