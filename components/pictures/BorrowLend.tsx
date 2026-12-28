import { Arrow, Blocks, FILL, Panel, Part, Person, type Block, type Drawing } from "./parts";

const PAIRS: readonly { x: number; rows: readonly (readonly [string, readonly Block[]])[] }[] = [
  { x: 60, rows: [["do", [{ text: "do", fill: "form" }, { text: "a task" }]], ["make", [{ text: "make", fill: "form" }, { text: "tea" }]]] },
  { x: 180, rows: [["say", [{ text: "say", fill: "form" }, { text: "hello" }]], ["tell", [{ text: "tell", fill: "form" }, { text: "me" }]]] },
  { x: 300, rows: [["affect", [{ text: "affect", fill: "form" }, { text: "me" }]], ["effect", [{ text: "an" }, { text: "effect", fill: "form" }]]] },
];

/** The book comes to me, or it goes from me. Under it, the other pairs with a word that goes with them. */
export const BORROW_LEND: Drawing = {
  about: "Two people and a book. Borrow: the book comes to me. Lend: the book goes from me. Under it: do a task, make tea, say hello, tell me, affect me, an effect.",
  partsOf: (right) => [{ made: "make", told: "tell", said: "say", affects: "affect" }[right] ?? right],
  Picture: () => (
    <>
      <Part name="borrow" ring={{ x: 4, y: 6, width: 172, height: 134 }}>
        <Panel x={90} width={172} height={134} />
        <Hand x={90} to="me" />
        <Blocks x={90} y={105} size={16} gap={3} blocks={[{ text: "I" }, { text: "borrow", fill: "form" }]} />
      </Part>
      <Part name="lend" ring={{ x: 184, y: 6, width: 172, height: 134 }}>
        <Panel x={270} width={172} height={134} />
        <Hand x={270} to="you" />
        <Blocks x={270} y={105} size={16} gap={3} blocks={[{ text: "I" }, { text: "lend", fill: "form" }]} />
      </Part>
      {PAIRS.map(({ x, rows }) => (
        <g key={x}>
          <Panel x={x} y={148} width={112} height={86} />
          {rows.map(([name, blocks], i) => (
            <Part key={name} name={name}>
              <Blocks x={x} y={158 + i * 38} size={15.5} gap={3} blocks={blocks} />
            </Part>
          ))}
        </g>
      ))}
    </>
  ),
};

/** I am on the left. The book is in the middle, and the arrow shows its way. */
function Hand({ x, to }: { x: number; to: "me" | "you" }) {
  return (
    <>
      <Person x={x - 56} y={96} size={1.25} fill="form" />
      <Person x={x + 56} y={96} size={1.25} hair="long" />
      <path d={`M${x} 60c-6-4-13-5-20-4v26c7-1 14 0 20 4 6-4 13-5 20-4v-26c-7-1-14 0-20 4Zm0 0v26`} className={FILL.right} />
      <Arrow from={to === "me" ? [x + 28, 36] : [x - 28, 36]} to={to === "me" ? [x - 28, 36] : [x + 28, 36]} />
    </>
  );
}
