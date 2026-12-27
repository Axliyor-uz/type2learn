import { Blocks, Bubble, CalendarPage, Label, Panel, Part, Person, type Drawing } from "./parts";

const DAYS = [0, 1, 2].flatMap((row) => [0, 1, 2, 3, 4].map((day) => [234 + day * 18, 55 + row * 17] as const));
/** The day of the plan. */
const PLANNED = 8;

/** Somebody has the idea at this moment, or it is in the calendar already. */
export const NOW_OR_PLANNED: Drawing = {
  about: "A person has an idea now: I will help. A day in a calendar is chosen already: I am going to help.",
  partsOf: (_, sentence) => [/\bgoing\b/.test(sentence) ? "plan" : "now"],
  Picture: () => (
    <>
      <Part name="now" ring={{ x: 4, y: 6, width: 172, height: 228 }}>
        <Panel x={90} width={172} />
        <Person x={62} y={112} size={1.45} />
        <Bubble x={128} y={36} width={56} height={38} />
        <Label x={128} y={45} size={26} lesson>
          !
        </Label>
        <Label x={90} y={136}>
          a decision now
        </Label>
        <Blocks x={90} y={152} size={17} blocks={[{ text: "will", fill: "form" }]} />
        <Blocks x={90} y={192} size={17} blocks={[{ text: "help" }]} />
      </Part>
      <Part name="plan" ring={{ x: 184, y: 6, width: 172, height: 228 }}>
        <Panel x={270} width={172} />
        <CalendarPage x={270} y={65} width={116} height={92} />
        {DAYS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === PLANNED ? 9 : 4} className={i === PLANNED ? "fill-crest" : "fill-[#d9d3c4]"} />
        ))}
        <Label x={270} y={136}>
          a plan
        </Label>
        <Blocks x={270} y={152} size={17} gap={3} blocks={[{ text: "am", fill: "form" }, { text: "going", fill: "form" }, { text: "to", fill: "form" }]} />
        <Blocks x={270} y={192} size={17} blocks={[{ text: "help" }]} />
      </Part>
    </>
  ),
};
