import { Blocks, CalendarPage, Clock, Label, Panel, Part, type Drawing } from "./parts";

const DAYS = [0, 1].flatMap((row) => [0, 1, 2, 3, 4].map((day) => [58 + day * 16, 47 + row * 15] as const));

/** Every day: "work". Now: "am working". A few verbs like "know" have no -ing, also now. */
export const EVERY_DAY_NOW: Drawing = {
  about: "Every day: I work. Now: I am working. “Know”, “want” and “like” have no -ing.",
  partsOf: (right) => [/ing\b/.test(right) ? "now" : /^(know|want|like)/.test(right) ? "no-ing" : "every-day"],
  Picture: () => (
    <>
      <Part name="every-day" ring={{ x: 4, y: 6, width: 172, height: 170 }}>
        <Panel x={90} width={172} height={170} />
        <CalendarPage x={90} y={46} width={98} height={56} />
        {DAYS.map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r={3.5} className="fill-good" />
        ))}
        <Label x={90} y={100}>
          every day
        </Label>
        <Blocks x={90} y={122} size={19} blocks={[{ text: "work" }]} />
      </Part>
      <Part name="now" ring={{ x: 184, y: 6, width: 172, height: 170 }}>
        <Panel x={270} width={172} height={170} />
        <Clock x={270} y={48} r={30} hours={10} minutes={10} />
        <Label x={270} y={100}>
          now
        </Label>
        <Blocks x={270} y={122} size={19} gap={3} blocks={[{ text: "am", fill: "form" }, { text: "work" }, { text: "ing", fill: "form" }]} />
      </Part>
      <Part name="no-ing" ring={{ x: 4, y: 184, width: 352, height: 50 }}>
        <Panel x={180} y={184} width={352} height={50} />
        <Label x={118} y={215} size={17} lesson>
          know, want, like
        </Label>
        <Blocks x={270} y={194} size={17} blocks={[{ text: "ing", fill: "white", out: true }]} />
      </Part>
    </>
  ),
};
