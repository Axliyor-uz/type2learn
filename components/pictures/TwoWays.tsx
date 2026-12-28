import { Arrow, Blocks, FILL, Panel, Part, Person, type Drawing } from "./parts";

/** One way has a sentence with a verb, and the other has only a noun. Both go to the same result. */
export const TWO_WAYS: Drawing = {
  about: "Two ways from a reason to a result, a person in the rain. One way is because and a sentence: it rained. The other way is because of and a noun: the rain. Under them a sun with thanks to, and instead of with a verb in -ing.",
  partsOf: (right) => {
    if (right === "Thanks to") return ["good"];
    if (right === "going") return ["instead"];
    return [right === "because" || right === "the fact that" ? "sentence" : "noun"];
  },
  Picture: () => (
    <>
      <Panel x={180} width={352} height={146} />
      <Part name="sentence">
        <Blocks x={108} y={24} size={16} blocks={[{ text: "because", fill: "form" }, { text: "it rained", fill: "who" }]} />
        <Arrow from={[210, 40]} to={[262, 62]} />
      </Part>
      <Part name="noun">
        <Blocks x={108} y={106} size={16} blocks={[{ text: "because of", fill: "form" }, { text: "the rain", fill: "right" }]} />
        <Arrow from={[210, 118]} to={[262, 96]} />
      </Part>
      <Part name="result">
        <path d="M288 50h42a10 10 0 0 0 1-20a15 15 0 0 0-29-4a12 12 0 0 0-13 11a7 7 0 0 0-1 13Z" className={FILL.grey} />
        <path d="M288 60l-5 14M340 58l-5 14M346 82l-4 12M280 88l-4 12" className="stroke-[#3f6fd8]" />
        <Person x={311} y={142} size={1.55} />
      </Part>
      <Part name="good" ring={{ x: 4, y: 160, width: 172, height: 74 }}>
        <Panel x={90} y={160} width={172} height={74} />
        <circle cx={38} cy={197} r={12} className="fill-[#ffe08a]" />
        <path d="M38 177v-5M38 217v5M18 197h-5M58 197h5M24 183l-4-4M52 183l4-4M24 211l-4 4M52 211l4 4" />
        <path d="M34 195v.500M42 195v.500M33 201q5 4 10 0" strokeWidth={2} />
        <Blocks x={118} y={183} size={16} blocks={[{ text: "thanks to", fill: "form" }]} />
      </Part>
      <Part name="instead" ring={{ x: 184, y: 160, width: 172, height: 74 }}>
        <Panel x={270} y={160} width={172} height={74} />
        <Blocks x={270} y={183} size={16} blocks={[{ text: "instead of", fill: "form" }, { text: "-ing" }]} />
      </Part>
    </>
  ),
};
