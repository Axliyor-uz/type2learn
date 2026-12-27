import { Blocks, House, Panel, Part, type Drawing } from "./parts";

/** A short word gets -er and -est. A long one has "more" and "the most" before it, and never both. */
export const THREE_HOUSES: Drawing = {
  about: "Three houses: big, bigger, the biggest. With a longer word: modern, more modern, the most modern.",
  partsOf: (right) => {
    const name = /^the\b/.test(right) ? "biggest" : "bigger";
    if (right === "than") return [name, `${name}-short`, `${name}-long`];
    return [name, `${name}-${/\bmore|most\b/.test(right) ? "long" : "short"}`];
  },
  Picture: () => (
    <>
      <path d="M4 126H356" />
      <Part name="big">
        <Panel x={44} y={142} width={80} height={92} />
        <House x={44} y={126} />
        <Blocks x={44} y={153} size={14} blocks={[{ text: "big" }]} />
        <Blocks x={44} y={196} size={12} blocks={[{ text: "modern" }]} />
      </Part>
      <Part name="bigger" ring={{ x: 92, y: 142, width: 118, height: 92 }}>
        <Panel x={151} y={142} width={118} height={92} />
        <House x={151} y={126} size={1.6} />
        <Part name="bigger-short">
          <Blocks x={151} y={153} size={14} gap={2} blocks={[{ text: "bigg" }, { text: "er", fill: "form" }]} />
        </Part>
        <Part name="bigger-long">
          <Blocks x={151} y={196} size={12} gap={3} blocks={[{ text: "more", fill: "form" }, { text: "modern" }]} />
        </Part>
      </Part>
      <Part name="biggest" ring={{ x: 218, y: 142, width: 138, height: 92 }}>
        <Panel x={287} y={142} width={138} height={92} />
        <House x={287} y={126} size={2.5} />
        <Part name="biggest-short">
          <Blocks x={287} y={153} size={14} gap={2} blocks={[{ text: "the", fill: "form" }, { text: "bigg" }, { text: "est", fill: "form" }]} />
        </Part>
        <Part name="biggest-long">
          <Blocks x={287} y={196} size={12} gap={3} blocks={[{ text: "the", fill: "form" }, { text: "most", fill: "form" }, { text: "modern" }]} />
        </Part>
      </Part>
    </>
  ),
};
