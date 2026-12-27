import { Apple, Arrow, Blocks, Label, Panel, Part, type Drawing } from "./parts";

const PLACES = [-32, 0, 32].flatMap((y) => [-32, 0, 32].map((x) => [x, y + 74] as const));

/** "An apple" is one of many. "The apple" is the one that both people know. "Apples" are all of them. */
export const ONE_OF_MANY: Drawing = {
  about: "An apple is one of many apples. The apple is this one. Apples are all apples.",
  partsOf: (right) => [/^an?\b/i.test(right) ? "one" : /^the\b/i.test(right) ? "this" : "all"],
  Picture: () => (
    <>
      <Part name="one" ring={{ x: 4, y: 6, width: 112, height: 228 }}>
        <Panel x={60} width={112} />
        {PLACES.map(([x, y], i) => (
          <Apple key={i} x={60 + x} y={y} fill={i === 5 ? "right" : "white"} />
        ))}
        <Blocks x={60} y={146} size={16} gap={3} blocks={[{ text: "an", fill: "form" }, { text: "apple" }]} />
        <Label x={60} y={206}>
          one of many
        </Label>
      </Part>
      <Part name="this" ring={{ x: 124, y: 6, width: 112, height: 228 }}>
        <Panel x={180} width={112} />
        <Apple x={188} y={84} size={2.3} />
        <Arrow from={[138, 34]} to={[160, 58]} bend={-0.2} />
        <Blocks x={180} y={146} size={16} gap={3} blocks={[{ text: "the", fill: "form" }, { text: "apple" }]} />
        <Label x={180} y={206}>
          this one
        </Label>
      </Part>
      <Part name="all" ring={{ x: 244, y: 6, width: 112, height: 228 }}>
        <Panel x={300} width={112} />
        {PLACES.map(([x, y], i) => (
          <Apple key={i} x={300 + x} y={y} />
        ))}
        <Blocks x={300} y={146} size={16} blocks={[{ text: "apples" }]} />
        <Label x={300} y={206}>
          all of them
        </Label>
      </Part>
    </>
  ),
};
