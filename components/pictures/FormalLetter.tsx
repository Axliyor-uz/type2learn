import { Blocks, blocksWidth, FILL, Label, Part, type Drawing } from "./parts";

const SIZE = 15;
/** Letters are a little narrower than the blocks think, so the text after a block is near it. */
const textWidth = (text: string) => text.length * SIZE * 0.47;

const LINES: readonly { name: string; before?: string; phrase: string; after: string }[] = [
  { name: "regard", before: "I am writing", phrase: "with regard to", after: "your plan." },
  { name: "behalf", phrase: "On behalf of", after: "my class, thank you." },
  { name: "according", phrase: "According to", after: "the news, it is good." },
  { name: "opinion", phrase: "In my opinion", after: ", it is good too." },
  { name: "favour", before: "We are", phrase: "in favour of", after: "it." },
  { name: "aim", before: "We write", phrase: "with the aim of", after: "helping." },
];

/** A short letter. Its formal phrases have the colour. */
export const FORMAL_LETTER: Drawing = {
  about: "A short formal letter. Dear Sir, I am writing with regard to your plan. On behalf of my class, thank you. According to the news, it is good. In my opinion, it is good too. We are in favour of it. We write with the aim of helping.",
  partsOf: (right) => [{ "In my opinion": "opinion", "According to": "according", "of learning": "aim", to: "regard" }[right] ?? "favour"],
  Picture: () => (
    <>
      <path d="M8 6h318l26 26v202H8Z" className={FILL.white} />
      <path d="M326 6v26h26Z" className={FILL.grey} />
      <Label x={24} y={31} size={SIZE} lesson anchor="start">
        Dear Sir,
      </Label>
      {LINES.map(({ name, before = "", phrase, after }, i) => {
        const y = 41 + i * 32;
        const blocks = [{ text: phrase, fill: "form" as const }];
        const start = 20 + (before ? textWidth(before) + 11 : 0);
        const width = blocksWidth(blocks, SIZE);
        return (
          <Part key={name} name={name}>
            {before && (
              <Label x={24} y={y + 18} size={SIZE} lesson anchor="start">
                {before}
              </Label>
            )}
            <Blocks x={start + width / 2} y={y} size={SIZE} blocks={blocks} />
            <Label x={start + width + (after.startsWith(",") ? 3 : 6)} y={y + 18} size={SIZE} lesson anchor="start">
              {after}
            </Label>
          </Part>
        );
      })}
    </>
  ),
};
