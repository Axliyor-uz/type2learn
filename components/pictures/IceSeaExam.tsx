import { Arrow, Blocks, FILL, Panel, Part, Person, type Drawing } from "./parts";

/** Always true, a dream about now, and too late. Under them two other kinds of "if". */
export const ICE_SEA_EXAM: Drawing = {
  about: "Three rows. Ice gets warm and is water: if you heat. A person dreams of the sea: if I had. An exam paper has a cross: if I had studied. Under them an umbrella: in case. And a car: as long as.",
  partsOf: (right) => {
    if (right === "heat") return ["always"];
    if (right === "were") return ["dream"];
    if (right === "in case") return ["case"];
    return [right === "as long as" ? "long" : "late"];
  },
  Picture: () => (
    <>
      <Part name="always" ring={{ x: 4, y: 6, width: 352, height: 56 }}>
        <Panel x={180} y={6} width={352} height={56} />
        <path d="M24 28l12-9h22l-10 9ZM48 28l10-9v21l-10 11ZM24 28h24v23H24Z" className="fill-[#cfe6ff]" />
        <Arrow from={[68, 35]} to={[96, 35]} />
        <path d="M122 14q15 18 15 27a15 12 0 0 1-30 0q0-9 15-27Z" className={FILL.who} />
        <Blocks x={250} y={19} size={17} blocks={[{ text: "if", fill: "form" }, { text: "you heat", fill: "form" }]} />
      </Part>
      <Part name="dream" ring={{ x: 4, y: 68, width: 352, height: 56 }}>
        <Panel x={180} y={68} width={352} height={56} />
        <Person x={38} y={122} size={1.15} />
        <circle cx={62} cy={101} r={3} className={FILL.white} />
        <circle cx={71} cy={95} r={4} className={FILL.white} />
        <rect x={80} y={73} width={70} height={45} rx={20} className={FILL.white} />
        <circle cx={130} cy={87} r={6} className="fill-[#ffe08a]" />
        <path d="M88 103q7-7 13 0t13 0 13 0 13 0M97 111q6-5 11 0t11 0 11 0" className="stroke-[#3f6fd8]" />
        <path d="M94 95h22l-5 6H99ZM105 95V80l10 11h-10" className={FILL.form} />
        <Blocks x={250} y={81} size={17} blocks={[{ text: "if", fill: "form" }, { text: "I had", fill: "form" }]} />
      </Part>
      <Part name="late" ring={{ x: 4, y: 130, width: 352, height: 56 }}>
        <Panel x={180} y={130} width={352} height={56} />
        <path d="M62 136h36v44H62Z" className={FILL.white} />
        <path d="M69 146h22M69 154h22M69 162h12" />
        <path d="M86 155l20 20M106 155l-20 20" className="stroke-[#c0392b]" strokeWidth={5} />
        <Blocks x={250} y={143} size={17} blocks={[{ text: "if", fill: "form" }, { text: "I had studied", fill: "form" }]} />
      </Part>
      <Part name="case" ring={{ x: 4, y: 192, width: 172, height: 42 }}>
        <Panel x={90} y={192} width={172} height={42} />
        <path d="M22 212q2-15 18-15t18 15q-5-4-9 0-5-4-9 0-4-4-9 0-4-4-9 0ZM40 212v12q0 4 4 4t4-4" className={FILL.who} />
        <Blocks x={114} y={199} size={16} blocks={[{ text: "in case", fill: "form" }]} />
      </Part>
      <Part name="long" ring={{ x: 184, y: 192, width: 172, height: 42 }}>
        <Panel x={270} y={192} width={172} height={42} />
        <path d="M194 221v-9l7-2 5-9h18l6 9 8 2v9Z" className={FILL.right} />
        <circle cx={204} cy={222} r={5} className={FILL.dark} />
        <circle cx={228} cy={222} r={5} className={FILL.dark} />
        <Blocks x={296} y={199} size={16} blocks={[{ text: "as long as", fill: "form" }]} />
      </Part>
    </>
  ),
};
