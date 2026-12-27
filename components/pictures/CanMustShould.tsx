import { Blocks, FILL, Label, Panel, Part, type Drawing } from "./parts";

/** Three words with one rule: the next verb has no "to". */
export const CAN_MUST_SHOULD: Drawing = {
  about: "Can: it is possible, a green light. Must: a rule, a round road sign. Should: a good idea, a light bulb. No “to” comes after them.",
  partsOf: (right, sentence) => {
    const word = /\b(can|must|should)\b/i.exec(sentence)?.[0].toLowerCase() ?? "can";
    return right.toLowerCase() === word ? [word] : [word, "to"];
  },
  Picture: () => (
    <>
      <Part name="can" ring={{ x: 4, y: 6, width: 112, height: 152 }}>
        <Panel x={60} width={112} height={152} />
        <rect x={45} y={18} width={30} height={72} rx={9} className={FILL.dark} />
        <circle cx={60} cy={31} r={8} className="fill-[#8a3b32]" />
        <circle cx={60} cy={54} r={8} className="fill-[#8a6a2c]" />
        <circle cx={60} cy={77} r={8} className={FILL.right} />
        <Label x={60} y={110}>
          possible
        </Label>
        <Blocks x={60} y={121} size={15} gap={3} blocks={[{ text: "can", fill: "form" }, { text: "go" }]} />
      </Part>
      <Part name="must" ring={{ x: 124, y: 6, width: 112, height: 152 }}>
        <Panel x={180} width={112} height={152} />
        <circle cx={180} cy={54} r={33} className={FILL.who} />
        <path d="M174 78V52h-13l19-23 19 23h-13v26Z" className={FILL.white} />
        <Label x={180} y={110}>
          a rule
        </Label>
        <Blocks x={180} y={121} size={15} gap={3} blocks={[{ text: "must", fill: "form" }, { text: "go" }]} />
      </Part>
      <Part name="should" ring={{ x: 244, y: 6, width: 112, height: 152 }}>
        <Panel x={300} width={112} height={152} />
        <path d="M290 72c0-9-12-12-12-27a22 22 0 0 1 44 0c0 15-12 18-12 27Z" className="fill-[#ffe08a]" />
        <path d="M290 72h20v9a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7Z" className={FILL.grey} />
        <path d="M266 24l-6-5M262 46h-8M334 24l6-5M338 46h8" />
        <Label x={300} y={110}>
          a good idea
        </Label>
        <Blocks x={300} y={121} size={15} gap={3} blocks={[{ text: "should", fill: "form" }, { text: "go" }]} />
      </Part>
      <Part name="to" ring={{ x: 4, y: 166, width: 352, height: 68 }}>
        <Panel x={180} y={166} width={352} height={68} />
        <Blocks x={180} y={183} size={19} blocks={[{ text: "can, must, should", fill: "form" }, { text: "to", out: true }, { text: "go" }]} />
      </Part>
    </>
  ),
};
