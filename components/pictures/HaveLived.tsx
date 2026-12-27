import { Blocks, Label, Panel, Part, Span, TimeLine, type Drawing } from "./parts";

/** Two lines of years. The first time is finished, and the second one goes on until now. */
export const HAVE_LIVED: Drawing = {
  about: "Two lines of years. “I lived”: from 2015 to 2020, finished. “I have lived”: from 2023 until now, still true.",
  partsOf: (_, sentence) => [/\b(have|has)\b/i.test(sentence) ? "still" : "finished"],
  Picture: () => (
    <>
      <Part name="finished" ring={{ x: 4, y: 6, width: 352, height: 110 }}>
        <Panel x={180} width={352} height={110} />
        <Blocks x={92} y={15} size={17} gap={3} blocks={[{ text: "I" }, { text: "lived", fill: "form" }]} />
        <Label x={286} y={35}>
          finished
        </Label>
        <Span from={62} to={152} y={66} done />
        <TimeLine y={86} now={286} marks={[{ x: 62, text: "2015" }, { x: 152, text: "2020" }]} />
      </Part>
      <Part name="still" ring={{ x: 4, y: 124, width: 352, height: 110 }}>
        <Panel x={180} y={124} width={352} height={110} />
        <Blocks x={118} y={133} size={17} gap={3} blocks={[{ text: "I" }, { text: "have", fill: "form" }, { text: "lived" }]} />
        <Label x={286} y={153}>
          still true
        </Label>
        <Span from={204} to={304} y={184} fill="right" />
        <TimeLine y={204} now={286} marks={[{ x: 204, text: "2023" }]} />
      </Part>
    </>
  ),
};
