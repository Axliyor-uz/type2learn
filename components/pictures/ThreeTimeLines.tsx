import { FILL, Label, Panel, Part, type Drawing } from "./parts";

const ROWS = [
  { name: "until", y: 6, now: 304, from: 92, to: 304, text: "has been raining" },
  { name: "during", y: 84, now: 100, from: 136, to: 338, text: "will be flying", moment: { x: 292, text: "at 9:00" } },
  { name: "before", y: 162, now: 100, from: 122, to: 292, text: "will have finished", moment: { x: 316, text: "Friday" } },
] as const;

/** A bar goes on until now, around a moment in the future, or it ends before that moment. */
export const THREE_TIME_LINES: Drawing = {
  about: "Three lines of time. Rain goes on until now: has been raining. A plane is in the air at nine: will be flying. A letter is ready before Friday: will have finished.",
  partsOf: (right) => {
    if (/^will be/.test(right)) return ["during"];
    return [/^will have/.test(right) ? "before" : "until"];
  },
  Picture: () =>
    ROWS.map(({ name, y, now, from, to, text, ...row }) => (
      <Part key={name} name={name} ring={{ x: 4, y, width: 352, height: 72 }}>
        <Panel x={180} y={y} width={352} height={72} />
        <g transform={`translate(40 ${y + 34})`}>{ICONS[name]}</g>
        <path d={`M78 ${y + 46}H346M338 ${y + 39}l8 7-8 7`} />
        <rect x={from} y={y + 10} width={to - from} height={25} rx={7} className={FILL.form} />
        <Label x={name === "until" ? (from + to) / 2 : from + 74} y={y + 28} size={15} lesson>
          {text}
        </Label>
        {name === "before" && <path d={`M${to - 17} ${y + 23}l4 4 8-9`} strokeWidth={3} />}
        <circle cx={now} cy={y + 46} r={5} className={FILL.dark} />
        <Label x={now} y={y + 65}>
          now
        </Label>
        {"moment" in row && (
          <>
            <path d={`M${row.moment.x} ${y + 7}v39`} strokeDasharray="1 5" />
            <circle cx={row.moment.x} cy={y + 46} r={5} className={FILL.right} />
            <Label x={row.moment.x} y={y + 65}>
              {row.moment.text}
            </Label>
          </>
        )}
      </Part>
    )),
};

const ICONS = {
  until: (
    <>
      <path d="M-16 4h31a9 9 0 0 0 1-18a13 13 0 0 0-25-4a11 11 0 0 0-12 10a7 7 0 0 0 5 12Z" className={FILL.grey} />
      <path d="M-12 13l-3 9M0 13l-3 9M12 13l-3 9" className="stroke-[#3f6fd8]" />
    </>
  ),
  during: <path d="M-26 6l8-3 12 3-10-22 7-2 17 18 12-4q9-2 9 2t-7 6L-14 16Z" className={FILL.who} />,
  before: (
    <>
      <path d="M-15-22h22l9 9v35h-31Z" className={FILL.white} />
      <path d="M-8-9h9M-8-1h16M-8 7h7" />
      <path d="M0 13l5 5 11-12" className="stroke-[#2e8b57]" strokeWidth={4} />
    </>
  ),
};
