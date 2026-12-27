import { Blocks, Label, Panel, Part, Person, type Drawing } from "./parts";

/** One person has an -s, and many people have none. With "not", the -s goes from the verb to "do". */
export const SHE_WORKS: Drawing = {
  about: "One person: she works, she does not work. Many people: they work, they do not work.",
  partsOf: (right, sentence) => {
    const who = /\bdoes\b/i.test(sentence) || (right.endsWith("s") && !/\bdo\b/i.test(sentence)) ? "one" : "many";
    return [who, /\bdo(es)?\b/i.test(sentence) ? `${who}-not` : `${who}-yes`];
  },
  Picture: () => (
    <>
      <Part name="one" ring={{ x: 4, y: 6, width: 172, height: 228 }}>
        <Panel x={90} width={172} />
        <Person x={90} y={92} size={1.55} hair="long" />
        <Label x={90} y={115} size={16} lesson>
          he, she, it
        </Label>
        <Part name="one-yes">
          <Blocks x={90} y={129} size={23} gap={3} blocks={[{ text: "work" }, { text: "s", fill: "form" }]} />
        </Part>
        <Part name="one-not">
          <Blocks x={90} y={190} size={15} gap={3} blocks={[{ text: "doe" }, { text: "s", fill: "form" }, { text: "not" }, { text: "work" }]} />
        </Part>
      </Part>
      <Part name="many" ring={{ x: 184, y: 6, width: 172, height: 228 }}>
        <Panel x={270} width={172} />
        <Person x={249} y={72} fill="white" />
        <Person x={291} y={72} fill="white" hair="long" />
        <Person x={228} y={92} size={1.2} fill="right" hair="long" />
        <Person x={312} y={92} size={1.2} fill="right" />
        <Person x={270} y={92} size={1.2} hair="long" />
        <Label x={270} y={115} size={16} lesson>
          I, you, we, they
        </Label>
        <Part name="many-yes">
          <Blocks x={270} y={129} size={23} blocks={[{ text: "work" }]} />
        </Part>
        <Part name="many-not">
          <Blocks x={270} y={190} size={15} gap={3} blocks={[{ text: "do" }, { text: "not" }, { text: "work" }]} />
        </Part>
      </Part>
    </>
  ),
};
