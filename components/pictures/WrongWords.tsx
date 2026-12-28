import { Blocks, Panel, Part, type Block, type Drawing } from "./parts";

const out = (text: string): Block => ({ text, out: true });
const right = (text: string): Block => ({ text, fill: "form" });

const ROWS: readonly { name: string; blocks: readonly Block[] }[] = [
  { name: "agree", blocks: [{ text: "I" }, out("am"), right("agree")] },
  { name: "discuss", blocks: [right("discuss"), out("about")] },
  { name: "return", blocks: [right("return"), out("back")] },
  { name: "best", blocks: [{ text: "the" }, out("most"), right("best")] },
  { name: "news", blocks: [{ text: "news" }, right("is"), out("are")] },
  { name: "advice", blocks: [out("an"), right("advice"), out("s")] },
];

/** In every row there is one word that is too much, or a wrong one. It has a line through it. */
export const WRONG_WORDS: Drawing = {
  about: "Six rows of blocks with a line through the wrong word. I agree, without “am”. Discuss, without “about”. Return, without “back”. The best, without “most”. News is, and not “are”. Advice, without “an” and “s”.",
  partsOf: (answer) => [{ "some advice": "advice", "the best": "best", is: "news" }[answer] ?? answer],
  Picture: () =>
    ROWS.map(({ name, blocks }, i) => {
      const [x, y] = [90 + (i % 2) * 180, 6 + Math.floor(i / 2) * 78];
      return (
        <Part key={name} name={name} ring={{ x: x - 86, y, width: 172, height: 72 }}>
          <Panel x={x} y={y} width={172} height={72} />
          <Blocks x={x} y={y + 21} size={17} gap={3} blocks={blocks} />
        </Part>
      );
    }),
};
