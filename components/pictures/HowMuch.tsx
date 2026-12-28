import { Blocks, FILL, Panel, Part, type Drawing, type Fill } from "./parts";

const COLOURS: readonly Fill[] = ["who", "right", "wrong", "form"];
const AMOUNTS = [
  { books: "few", count: 1, water: "little", share: 0.12 },
  { books: "a few", count: 3, water: "a little", share: 0.34 },
  { books: "some", count: 5, water: "any?", share: 0.6 },
  { books: "many", count: 8, water: "much", share: 0.94 },
];

/** Books, that you can count, and water, that you cannot count. From the left to the right there is more. */
export const HOW_MUCH: Drawing = {
  about: "Books in a row: few, a few, some, many. Water in a glass: little, a little, any, much. From almost nothing to a lot.",
  partsOf: (right) => [right === "any" ? "any?" : right],
  Picture: () =>
    AMOUNTS.map(({ books, count, water, share }, i) => {
      const x = 45 + i * 90;
      const top = 192 - 42 * share;
      /** The sides of the glass come nearer to the bottom. */
      const side = (y: number) => 16 + ((192 - y) / 46) * 5;
      return (
        <g key={books}>
          <Part name={books} ring={{ x: x - 41, y: 6, width: 82, height: 110 }}>
            <Panel x={x} width={82} height={110} />
            {Array.from({ length: count }, (_, book) => {
              const height = 38 + ((book * 7) % 4) * 4;
              return (
                <rect key={book} x={x + (book - count / 2) * 9} y={72 - height} width={9} height={height} rx={1.5} className={FILL[COLOURS[book % 4]]} />
              );
            })}
            <path d={`M${x - 37} 72h74`} />
            <Blocks x={x} y={81} size={15} blocks={[{ text: books, fill: "form" }]} />
          </Part>
          <Part name={water} ring={{ x: x - 41, y: 124, width: 82, height: 110 }}>
            <Panel x={x} y={124} width={82} height={110} />
            <path d={`M${x - 21} 146L${x - 16} 192h32l5-46Z`} className={FILL.white} />
            <path d={`M${x - side(top)} ${top}L${x - 16} 192h32L${x + side(top)} ${top}Z`} className={FILL.who} />
            <Blocks x={x} y={199} size={15} blocks={[{ text: water, fill: "form" }]} />
          </Part>
        </g>
      );
    }),
};
