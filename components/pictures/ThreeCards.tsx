import { Blocks, Clock, FILL, Label, Panel, Part, type Drawing } from "./parts";

/** Advice, a wish and the next moment. Under them: after which words there is "to". */
export const THREE_CARDS: Drawing = {
  about: "Three cards. A cloud and an umbrella: had better. Tea and coffee, with a heart on the tea: would rather. A clock one minute before nine: about to. Under them: had better go, without “to”, and able to go, with “to”.",
  partsOf: (right) => {
    if (right === "see") return ["better", "bare"];
    if (right === "drink") return ["rather", "bare"];
    if (/^is about/.test(right)) return ["about"];
    return [right === "better not" ? "better" : "to"];
  },
  Picture: () => (
    <>
      <Part name="better" ring={{ x: 4, y: 6, width: 112, height: 150 }}>
        <Panel x={60} width={112} height={150} />
        <path d="M40 52h40a11 11 0 0 0 2-22a16 16 0 0 0-30-5a13 13 0 0 0-15 12a8 8 0 0 0 3 15Z" className={FILL.grey} />
        <path d="M28 96q4-32 32-34 28 2 32 34-8-7-16 0-8-7-16 0-8-7-16 0-8-7-16 0Z" className={FILL.who} />
        <path d="M60 62v-5M60 96v12q0 7 7 7t7-7" />
        <Blocks x={60} y={122} size={15} blocks={[{ text: "had better", fill: "form" }]} />
      </Part>
      <Part name="rather" ring={{ x: 124, y: 6, width: 112, height: 150 }}>
        <Panel x={180} width={112} height={150} />
        <path d="M138 66h34v18q0 14-17 14t-17-14Z" className={FILL.right} />
        <path d="M172 71q11-1 10 8t-12 8M133 104h44" />
        <path d="M155 50c-6-9-17-10-17-19 0-8 12-10 17-1 5-9 17-7 17 1 0 9-11 10-17 19Z" className="fill-[#e8697d]" />
        <path d="M192 72h28l-3 26h-22Z" className="fill-[#8a5a3a]" />
        <path d="M188 104h36M200 64q-4-5 0-10M211 64q-4-5 0-10" />
        <Blocks x={180} y={122} size={14} blocks={[{ text: "would rather", fill: "form" }]} />
      </Part>
      <Part name="about" ring={{ x: 244, y: 6, width: 112, height: 150 }}>
        <Panel x={300} width={112} height={150} />
        <Clock x={300} y={62} r={42} hours={8} minutes={59} />
        <Blocks x={300} y={122} size={15} blocks={[{ text: "about to", fill: "form" }]} />
      </Part>
      <Part name="bare" ring={{ x: 4, y: 164, width: 172, height: 70 }}>
        <Panel x={90} y={164} width={172} height={70} />
        <Label x={90} y={186}>
          better, rather
        </Label>
        <Blocks x={90} y={196} size={16} gap={3} blocks={[{ text: "to", out: true }, { text: "go", fill: "form" }]} />
      </Part>
      <Part name="to" ring={{ x: 184, y: 164, width: 172, height: 70 }}>
        <Panel x={270} y={164} width={172} height={70} />
        <Label x={270} y={186}>
          prefer, able, about
        </Label>
        <Blocks x={270} y={196} size={16} gap={3} blocks={[{ text: "to", fill: "form" }, { text: "go", fill: "form" }]} />
      </Part>
    </>
  ),
};
