import { Blocks, FILL, Panel, Part, Person, type Drawing } from "./parts";

/** Things that you can count, and water, that you cannot count. */
export const ONE_CHILD: Drawing = {
  about: "Ali is a child. Two children, with “ren”. Three pens, with “s”. A jug of water: no “a” and no “s”, because nobody can count it.",
  partsOf: (right) => {
    if (/^(water|honesty)$/i.test(right)) return ["water"];
    return [/^(tashkent|a child)$/i.test(right) ? "one" : right === "children" ? "two" : "three"];
  },
  Picture: () => (
    <>
      <Part name="one" ring={{ x: 4, y: 6, width: 172, height: 110 }}>
        <Panel x={90} width={172} height={110} />
        <Person x={58} y={74} size={1.35} />
        <Blocks x={122} y={34} size={17} gap={1} blocks={[{ text: "A", fill: "form" }, { text: "li" }]} />
        <Blocks x={90} y={81} size={15} gap={3} blocks={[{ text: "a", fill: "form" }, { text: "child" }]} />
      </Part>
      <Part name="two" ring={{ x: 184, y: 6, width: 172, height: 110 }}>
        <Panel x={270} width={172} height={110} />
        <Person x={244} y={74} size={1.35} />
        <Person x={298} y={74} size={1.35} hair="long" fill="right" />
        <Blocks x={270} y={81} size={15} gap={3} blocks={[{ text: "two" }, { text: "child" }, { text: "ren", fill: "form" }]} />
      </Part>
      <Part name="three" ring={{ x: 4, y: 124, width: 172, height: 110 }}>
        <Panel x={90} y={124} width={172} height={110} />
        {[60, 90, 120].map((x, i) => (
          <g key={x} transform={`translate(${x} 160) rotate(18)`}>
            <path d="M-6-24h12v38l-6 12-6-12Z" className={[FILL.who, FILL.right, FILL.wrong][i]} />
            <path d="M-6-14H6M-6 14H6" />
          </g>
        ))}
        <Blocks x={90} y={199} size={15} gap={3} blocks={[{ text: "three" }, { text: "pen" }, { text: "s", fill: "form" }]} />
      </Part>
      <Part name="water" ring={{ x: 184, y: 124, width: 172, height: 110 }}>
        <Panel x={270} y={124} width={172} height={110} />
        <path d="M285 142c16-2 17 32-2 34" />
        <path d="M239 134l8 8-4 47h42l1-55-6 5h-28Z" className={FILL.white} />
        <path d="M246 155h39l-1 34h-41Z" className={FILL.who} />
        <path d="M312 159h20l-3 30h-14Z" className={FILL.white} />
        <path d="M313 170h18l-2 19h-14Z" className={FILL.who} />
        <Blocks x={270} y={199} size={15} gap={3} blocks={[{ text: "a", out: true }, { text: "water", fill: "form" }, { text: "s", out: true }]} />
      </Part>
    </>
  ),
};
