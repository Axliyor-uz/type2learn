import { FILL, Label, Panel, Part, type Drawing } from "./parts";

const KINDS = {
  noun: FILL.who,
  pronoun: "fill-[#d5e6f7]",
  verb: FILL.form,
  adverb: "fill-[#ffe08a]",
  adjective: FILL.right,
  preposition: FILL.grey,
  conjunction: FILL.white,
  interjection: "fill-[#f6c9d2]",
} as const;
type Kind = keyof typeof KINDS;

const FIRST: readonly [string, Kind, number][] = [
  ["Wow,", "interjection", 82],
  ["big", "adjective", 68],
  ["dogs", "noun", 58],
  ["eat", "verb", 50],
  ["slowly,", "adverb", 68],
];
const SECOND: readonly [string, Kind, number][] = [
  ["but", "conjunction", 80],
  ["they", "pronoun", 62],
  ["sleep", "verb", 52],
  ["under", "preposition", 80],
  ["beds.", "noun", 54],
];

/** One sentence with all eight kinds of words. Every kind has its own colour. */
export const EIGHT_KINDS: Drawing = {
  about: "“Wow, big dogs eat slowly, but they sleep under beds.” Under every word is its kind: noun, pronoun, adjective, verb, adverb, preposition, conjunction or interjection.",
  partsOf: (right) => {
    if (/ly$/.test(right)) return ["adverb"];
    if (/^under/.test(right)) return ["preposition", "noun"];
    if (/^cook/.test(right)) return ["verb"];
    return [right === "them" ? "pronoun" : right === "but" ? "conjunction" : "adjective"];
  },
  Picture: () => (
    <>
      <Panel x={180} width={356} height={110} />
      <Words y={31} words={FIRST} />
      <Panel x={180} y={124} width={356} height={110} />
      <Words y={149} words={SECOND} />
    </>
  ),
};

function Words({ y, words }: { y: number; words: typeof FIRST }) {
  const gap = 4;
  let left = 180 - (words.reduce((sum, [, , width]) => sum + width, 0) + gap * (words.length - 1)) / 2;
  return words.map(([word, kind, width]) => {
    const x = left;
    left += width + gap;
    return (
      <Part key={word} name={kind}>
        <rect x={x} y={y} width={width} height={38} rx={8} className={KINDS[kind]} />
        <Label x={x + width / 2} y={y + 25} size={18} lesson>
          {word}
        </Label>
        <Label x={x + width / 2} y={y + 58}>
          {kind}
        </Label>
      </Part>
    );
  });
}
