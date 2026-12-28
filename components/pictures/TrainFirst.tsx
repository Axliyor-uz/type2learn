import { Blocks, FILL, Label, Panel, Part, Person, type Drawing } from "./parts";

/** Two moments in the past. The train was first, so it has "had". */
export const TRAIN_FIRST: Drawing = {
  about: "A line of time in the past. First the train had left, and then I arrived. Under it a bar with a clock goes on until this second moment: I had been waiting.",
  partsOf: (right, sentence) => {
    if (/been/.test(right)) return ["long"];
    return [/^by the time/i.test(sentence) ? "second" : "first"];
  },
  Picture: () => (
    <>
      <Panel x={180} width={352} height={144} />
      <path d="M14 104H346M338 97l8 7-8 7" />
      <Part name="first">
        <path d="M44 34h72q26 2 34 40H44Z" className={FILL.form} />
        <path d="M56 45h17v14H56ZM82 45h17v14H82ZM109 45h9q10 3 14 14h-23Z" className={FILL.white} />
        <path d="M30 78H160" />
        <circle cx={70} cy={78} r={6} className={FILL.dark} />
        <circle cx={126} cy={78} r={6} className={FILL.dark} />
        <path d="M34 42H20M34 54H14M34 66H20" />
        <circle cx={96} cy={104} r={6} className={FILL.dark} />
        <Blocks x={96} y={115} size={15} gap={3} blocks={[{ text: "had", fill: "form" }, { text: "left", fill: "form" }]} />
        <Label x={172} y={28} size={18}>
          1
        </Label>
      </Part>
      <Part name="second">
        <Person x={264} y={86} size={1.4} />
        <circle cx={264} cy={104} r={6} className={FILL.dark} />
        <Blocks x={264} y={115} size={15} gap={3} blocks={[{ text: "I" }, { text: "arrived" }]} />
        <Label x={312} y={28} size={18}>
          2
        </Label>
      </Part>
      <Part name="long" ring={{ x: 4, y: 158, width: 352, height: 76 }}>
        <Panel x={180} y={158} width={352} height={76} />
        <path d="M14 218H346M338 211l8 7-8 7" />
        <rect x={34} y={172} width={230} height={30} rx={9} className={FILL.form} />
        <Label x={149} y={193} size={17} lesson>
          had been waiting
        </Label>
        <path d="M264 164v54" strokeDasharray="1 6" />
        <circle cx={264} cy={218} r={6} className={FILL.dark} />
        <Label x={300} y={196} size={18}>
          2
        </Label>
      </Part>
    </>
  ),
};
