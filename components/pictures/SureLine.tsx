import { Blocks, Bubble, FILL, Label, Panel, Part, type Drawing } from "./parts";

const SURE = [
  { word: "might", x: 66, share: 0.3 },
  { word: "may", x: 180, share: 0.5 },
  { word: "will", x: 294, share: 1 },
];
const RADIUS = 21;

/** From a little sure to sure. Under it is a polite question, a rule and the right thing to do. */
export const SURE_LINE: Drawing = {
  about: "A line from “might” to “may” to “will”: a little sure, more sure, sure. Under it are a polite question with “could you”, a road sign with “have to”, and a light bulb with “ought to”.",
  partsOf: (right) => {
    if (right === "be") return ["may"];
    if (right === "might") return ["might"];
    return [/could/i.test(right) ? "could" : right === "to listen" ? "ought" : "have"];
  },
  Picture: () => (
    <>
      <Panel x={180} width={352} height={118} />
      <path d="M18 54H342M334 47l8 7-8 7" />
      {SURE.map(({ word, x, share }) => (
        <Part key={word} name={word}>
          <circle cx={x} cy={54} r={RADIUS} className={FILL.white} />
          {share === 1 ? <circle cx={x} cy={54} r={RADIUS} className={FILL.form} /> : <path d={slice(x, 54, share)} className={FILL.form} />}
          <Blocks x={x} y={86} size={17} blocks={[{ text: word, fill: "form" }]} />
        </Part>
      ))}
      <Part name="could" ring={{ x: 4, y: 132, width: 122, height: 102 }}>
        <Panel x={65} y={132} width={122} height={102} />
        <Bubble x={65} y={165} width={104} height={42} />
        <Label x={65} y={170} size={15} lesson>
          Could you?
        </Label>
        <Blocks x={65} y={203} size={14.5} blocks={[{ text: "could", fill: "form" }]} />
      </Part>
      <Part name="have" ring={{ x: 134, y: 132, width: 107, height: 102 }}>
        <Panel x={187.5} y={132} width={107} height={102} />
        <circle cx={187.5} cy={166} r={24} className={FILL.who} />
        <path d="M183.500 183v-18h-9l13-15 13 15h-9v18Z" className={FILL.white} />
        <Blocks x={187.5} y={203} size={14.5} gap={3} blocks={[{ text: "have", fill: "form" }, { text: "to", fill: "form" }]} />
      </Part>
      <Part name="ought" ring={{ x: 249, y: 132, width: 107, height: 102 }}>
        <Panel x={302.5} y={132} width={107} height={102} />
        <path d="M295 178c0-6-9-9-9-20a16.500 16.500 0 0 1 33 0c0 11-9 14-9 20Z" className="fill-[#ffe08a]" />
        <path d="M295 178h15v6a5 5 0 0 1-5 5h-5a5 5 0 0 1-5-5Z" className={FILL.grey} />
        <Blocks x={302.5} y={203} size={14.5} gap={3} blocks={[{ text: "ought", fill: "form" }, { text: "to", fill: "form" }]} />
      </Part>
    </>
  ),
};

/** A part of a circle, from the top to the right. */
function slice(x: number, y: number, share: number): string {
  const turn = share * 2 * Math.PI;
  const [endX, endY] = [x + Math.sin(turn) * RADIUS, y - Math.cos(turn) * RADIUS].map((value) => Math.round(value * 10) / 10);
  return `M${x} ${y}V${y - RADIUS}A${RADIUS} ${RADIUS} 0 ${share > 0.5 ? 1 : 0} 1 ${endX} ${endY}Z`;
}
