import { Blocks, FILL, Panel, Part, type Drawing } from "./parts";

/** "Turn … off" opens for the light, and it must open for "it". "Look after" always stays together. */
export const LAMP_BLOCKS: Drawing = {
  about: "A lamp and three rows of blocks: turn off the light, turn the light off, turn it off. Under them a baby and one block that stays together: look after the baby.",
  partsOf: (right) => [/\b(it|them)\b/.test(right) ? "it" : "together"],
  Picture: () => (
    <>
      <Panel x={180} width={352} height={146} />
      <path d="M36 56L48 22h26l12 34Z" className="fill-[#ffe08a]" />
      <path d="M61 56v66M42 124h38" strokeWidth={4} />
      <path d="M75 56v16" />
      <circle cx={75} cy={75} r={3} className={FILL.dark} />
      <Part name="noun">
        <Blocks x={222} y={18} size={17} blocks={[{ text: "turn", fill: "form" }, { text: "off", fill: "form" }, { text: "the light", fill: "who" }]} />
        <Blocks x={222} y={62} size={17} blocks={[{ text: "turn", fill: "form" }, { text: "the light", fill: "who" }, { text: "off", fill: "form" }]} />
      </Part>
      <Part name="it">
        <Blocks x={222} y={106} size={17} blocks={[{ text: "turn", fill: "form" }, { text: "it", fill: "who" }, { text: "off", fill: "form" }]} />
      </Part>
      <Part name="together" ring={{ x: 4, y: 160, width: 352, height: 74 }}>
        <Panel x={180} y={160} width={352} height={74} />
        <circle cx={62} cy={193} r={18} className="fill-[#ffdfb5]" />
        <path d="M55 191v.500M69 191v.500M58 201q4 3 8 0M62 175q-6-6 1-9" />
        <path d="M38 224q0-12 14-14h20q14 2 14 14Z" className={FILL.right} />
        <Blocks x={222} y={182} size={17} blocks={[{ text: "look after", fill: "form" }, { text: "the baby", fill: "who" }]} />
      </Part>
    </>
  ),
};
