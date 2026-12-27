import { Blocks, CalendarPage, Clock, DotBox, Panel, Part, type Drawing } from "./parts";

const COLUMNS = [
  { word: "in", x: 60 },
  { word: "on", x: 180 },
  { word: "at", x: 300 },
] as const;

/** Uzbek has one ending, -da. English looks at the place and the time: inside, on it, or one point. */
export const IN_ON_AT: Drawing = {
  about: "“In” is for the inside of a box and for a year. “On” is for the top of a box and for a day. “At” is for one point and for a clock time.",
  partsOf: (right, sentence) => {
    const word = right.toLowerCase();
    const isTime = /\d|o'clock|day\b|night|morning|summer/i.test(sentence);
    return [word, `${word}-${isTime ? "time" : "place"}`];
  },
  Picture: () =>
    COLUMNS.map(({ word, x }) => (
      <Part key={word} name={word} ring={{ x: x - 56, y: 6, width: 112, height: 228 }}>
        <Panel x={x} width={112} />
        <Part name={`${word}-place`}>
          <DotBox x={x} y={84} place={word} />
        </Part>
        <Blocks x={x} y={101} size={22} blocks={[{ text: word, fill: "form" }]} />
        <Part name={`${word}-time`}>
          {word === "in" && (
            <CalendarPage x={x} y={192} width={84} height={58} size={21}>
              2026
            </CalendarPage>
          )}
          {word === "on" && (
            <CalendarPage x={x} y={192} width={70} height={58}>
              Friday
            </CalendarPage>
          )}
          {word === "at" && <Clock x={x} y={191} r={31} hours={7} />}
        </Part>
      </Part>
    )),
};
