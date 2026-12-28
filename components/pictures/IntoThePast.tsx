import { Arrow, Blocks, Bubble, Label, Panel, Part, Person, type Drawing } from "./parts";

const STEPS = [
  ["am", "was"],
  ["will", "would"],
] as const;

/** The words in the bubble move into the past, and every verb goes one step back. */
export const INTO_THE_PAST: Drawing = {
  about: "A person says “I am tired” in a speech bubble. An arrow goes to: he said he was tired. Under it: am is was, will is would. Then: asked where I lived, asked if. And told me, but said without “me”.",
  partsOf: (right) => {
    if (right === "told") return ["told"];
    if (right === "I lived" || right === "if") return ["question"];
    if (right === "would") return ["step"];
    return [right === "was" ? "past" : "direct"];
  },
  Picture: () => (
    <>
      <Part name="direct" ring={{ x: 4, y: 6, width: 172, height: 112 }}>
        <Panel x={90} width={172} height={112} />
        <Bubble x={98} y={33} width={134} height={36} />
        <Label x={98} y={39} size={17} lesson>
          “I am tired.”
        </Label>
        <Person x={42} y={116} size={1.15} />
        <Arrow from={[96, 92]} to={[166, 92]} />
      </Part>
      <Part name="past" ring={{ x: 184, y: 6, width: 172, height: 112 }}>
        <Panel x={270} width={172} height={112} />
        <Blocks x={270} y={24} size={16} blocks={[{ text: "he said", fill: "form" }]} />
        <Blocks x={270} y={66} size={16} gap={3} blocks={[{ text: "he", fill: "who" }, { text: "was", fill: "form" }, { text: "tired" }]} />
      </Part>
      <Part name="step" ring={{ x: 4, y: 126, width: 112, height: 108 }}>
        <Panel x={60} y={126} width={112} height={108} />
        {STEPS.map(([now, then], i) => (
          <g key={now}>
            <Label x={27} y={160 + i * 48} size={15} lesson>
              {now}
            </Label>
            <Arrow from={[43, 155 + i * 48]} to={[54, 155 + i * 48]} />
            <Blocks x={85} y={142 + i * 48} size={14.500} blocks={[{ text: then, fill: "form" }]} />
          </g>
        ))}
      </Part>
      <Part name="question" ring={{ x: 124, y: 126, width: 112, height: 108 }}>
        <Panel x={180} y={126} width={112} height={108} />
        <Blocks x={180} y={135} size={15} blocks={[{ text: "asked if" }]} />
        <Blocks x={180} y={167} size={15} blocks={[{ text: "asked where" }]} />
        <Blocks x={180} y={199} size={15} gap={3} blocks={[{ text: "I", fill: "who" }, { text: "lived", fill: "form" }]} />
      </Part>
      <Part name="told" ring={{ x: 244, y: 126, width: 112, height: 108 }}>
        <Panel x={300} y={126} width={112} height={108} />
        <Blocks x={300} y={142} size={16} gap={3} blocks={[{ text: "told", fill: "form" }, { text: "me", fill: "who" }]} />
        <Blocks x={300} y={190} size={16} gap={3} blocks={[{ text: "said", fill: "form" }, { text: "me", out: true }]} />
      </Part>
    </>
  ),
};
