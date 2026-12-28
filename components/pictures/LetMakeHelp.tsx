import { Arrow, Blocks, FILL, Panel, Part, Person, type Drawing } from "./parts";

/** One person opens the door, pushes, or carries the other side. Only "want" and "ask" have "to". */
export const LET_MAKE_HELP: Drawing = {
  about: "Two people, three times. Let: one opens a door for the other. Make: one pushes the other. Help: both carry one box. Under it: let me go, without “to”, and want me to go, with “to”.",
  partsOf: (right) => {
    if (/\bto\b/.test(right)) return ["want"];
    if (right === "open") return ["help"];
    return right === "cry" ? ["make", "base"] : right === "drive" ? ["let", "base"] : ["let"];
  },
  Picture: () => (
    <>
      <Part name="let" ring={{ x: 4, y: 6, width: 112, height: 158 }}>
        <Panel x={60} width={112} height={158} />
        <rect x={62} y={24} width={42} height={88} className={FILL.right} />
        <path d="M62 24L44 34v88l18-10Z" className={FILL.grey} />
        <path d="M50 78v6" />
        <Person x={83} y={112} size={0.95} fill="form" />
        <Person x={27} y={120} size={0.95} hair="long" />
        <Blocks x={60} y={130} size={15} gap={3} blocks={[{ text: "let", fill: "form" }, { text: "me" }]} />
      </Part>
      <Part name="make" ring={{ x: 124, y: 6, width: 112, height: 158 }}>
        <Panel x={180} width={112} height={158} />
        <Person x={152} y={116} size={1.15} hair="long" />
        <Person x={209} y={116} size={1.15} fill="form" />
        <Arrow from={[146, 44]} to={[218, 44]} />
        <Blocks x={180} y={130} size={15} gap={3} blocks={[{ text: "make", fill: "form" }, { text: "me" }]} />
      </Part>
      <Part name="help" ring={{ x: 244, y: 6, width: 112, height: 158 }}>
        <Panel x={300} width={112} height={158} />
        <Person x={268} y={76} size={0.95} hair="long" />
        <Person x={332} y={76} size={0.95} fill="form" />
        <rect x={262} y={74} width={76} height={42} rx={3} className={FILL.grey} />
        <path d="M262 88h76M294 74v24h12V74" />
        <Blocks x={300} y={130} size={15} gap={3} blocks={[{ text: "help", fill: "form" }, { text: "me" }]} />
      </Part>
      <Part name="base" ring={{ x: 4, y: 172, width: 172, height: 62 }}>
        <Panel x={90} y={172} width={172} height={62} />
        <Blocks x={90} y={189} size={16} gap={3} blocks={[{ text: "let" }, { text: "me" }, { text: "to", out: true }, { text: "go", fill: "form" }]} />
      </Part>
      <Part name="want" ring={{ x: 184, y: 172, width: 172, height: 62 }}>
        <Panel x={270} y={172} width={172} height={62} />
        <Blocks x={270} y={189} size={16} gap={3} blocks={[{ text: "want" }, { text: "me" }, { text: "to", fill: "form" }, { text: "go", fill: "form" }]} />
      </Part>
    </>
  ),
};
