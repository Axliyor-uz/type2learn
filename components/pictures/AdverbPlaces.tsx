import { Blocks, FILL, Panel, Part, type Block, type Drawing } from "./parts";

const word = (text: string): Block => ({ text });
const adverb = (text: string): Block => ({ text, fill: "form" });

const ROWS: readonly { name: string; blocks: readonly Block[]; icon: React.ReactNode }[] = [
  {
    name: "verb",
    blocks: [word("He"), adverb("always"), { text: "reads.", fill: "who" }],
    icon: (
      <path d="M0-9c-5-4-11-5-17-4v21c6-1 12 0 17 4 5-4 11-5 17-4v-21c-6-1-12 0-17 4Zm0 0v21" className={FILL.right} />
    ),
  },
  {
    name: "be",
    blocks: [word("He"), { text: "is", fill: "who" }, adverb("always"), word("happy.")],
    icon: (
      <>
        <circle r={15} className="fill-[#ffe08a]" />
        <path d="M-5-4v1M5-4v1M-7 4q7 7 14 0" />
      </>
    ),
  },
  {
    name: "how",
    blocks: [word("He"), { text: "sings", fill: "who" }, adverb("well.")],
    icon: (
      <>
        <path d="M-6 9V-13l16-4V5" />
        <ellipse cx={-11} cy={9} rx={5.5} ry={4.5} className={FILL.dark} />
        <ellipse cx={5} cy={5} rx={5.5} ry={4.5} className={FILL.dark} />
      </>
    ),
  },
  {
    name: "have",
    blocks: [word("He"), { text: "has", fill: "who" }, adverb("already"), word("gone.")],
    icon: (
      <>
        <rect x={-17} y={-15} width={18} height={30} rx={2} className={FILL.grey} />
        <path d="M-6 0H16M10-6l6 6-6 6" />
      </>
    ),
  },
];

/** "Always" stands before "reads", but after "is". The words about how it is done stand after the verb. */
export const ADVERB_PLACES: Drawing = {
  about: "Four sentences in blocks. “He always reads”: before the verb. “He is always happy”: after “is”. “He sings well”: after the verb. “He has already gone”: after “has”.",
  partsOf: (right) => {
    if (/^is\b/.test(right)) return ["be"];
    return [/^(well|fast)$/.test(right) ? "how" : right === "already" ? "have" : "verb"];
  },
  Picture: () =>
    ROWS.map(({ name, blocks, icon }, i) => {
      const y = 6 + i * 58.5;
      return (
        <Part key={name} name={name} ring={{ x: 4, y, width: 352, height: 52 }}>
          <Panel x={180} y={y} width={352} height={52} />
          <g transform={`translate(38 ${y + 26})`}>{icon}</g>
          <Blocks x={204} y={y + 10} size={18} blocks={blocks} />
        </Part>
      );
    }),
};
