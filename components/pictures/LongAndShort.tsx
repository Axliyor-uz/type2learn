import { Blocks, FILL, Label, Panel, Part, type Drawing } from "./parts";

/** The long action is a bar, and the short one is a flash on it. Two long actions are two bars. */
export const LONG_AND_SHORT: Drawing = {
  about: "A line of time with a long bar: I was sleeping. A flash and a phone on the bar: you called. Under it are two bars, one above the other: while she was cooking, we were reading.",
  partsOf: (right) => [right === "While" ? "while" : /\b(was|were)\b/.test(right) ? "long" : "short"],
  Picture: () => (
    <>
      <Panel x={180} width={352} height={136} />
      <path d="M14 124H346M338 117l8 7-8 7" />
      <Part name="long">
        <rect x={34} y={74} width={284} height={34} rx={9} className={FILL.form} />
        <Label x={128} y={97} size={18} lesson>
          I was sleeping
        </Label>
        <Label x={54} y={66} size={17} lesson>
          z
        </Label>
        <Label x={69} y={54} size={21} lesson>
          z
        </Label>
        <Label x={87} y={40} size={26} lesson>
          z
        </Label>
      </Part>
      <Part name="short">
        <path d="M248 20l-22 42h16l-12 50 36-60h-17l15-32Z" className="fill-[#ffe08a]" />
        <Blocks x={306} y={22} size={16} blocks={[{ text: "called" }]} />
      </Part>
      <Part name="while" ring={{ x: 4, y: 150, width: 352, height: 84 }}>
        <Panel x={180} y={150} width={352} height={84} />
        <Blocks x={52} y={177} size={18} blocks={[{ text: "while", fill: "form" }]} />
        <rect x={100} y={161} width={242} height={29} rx={8} className={FILL.who} />
        <Label x={221} y={181} size={16} lesson>
          she was cooking
        </Label>
        <rect x={100} y={196} width={242} height={29} rx={8} className={FILL.right} />
        <Label x={221} y={216} size={16} lesson>
          we were reading
        </Label>
      </Part>
    </>
  ),
};
