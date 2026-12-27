import { Arrow, Blocks, Label, Panel, Part, Span, TimeLine, type Drawing } from "./parts";

/** Yesterday is finished, so the verb changes. After "did" it does not change again. */
export const FINISHED_TIME: Drawing = {
  about: "A line of time. Yesterday is finished. “Work” changes to “worked”, and “go” has its own form, “went”. After “did not” comes the first form, “go”.",
  partsOf: (right, sentence) => ["time", /\bdid\b/i.test(sentence) ? "did" : right.endsWith("ed") ? "ed" : "own"],
  Picture: () => (
    <>
      <Part name="time">
        <Span from={92} to={212} y={36} done />
        <Label x={145} y={41}>
          yesterday
        </Label>
        <TimeLine y={64} now={290} />
        <path d="M92 47v17M212 47v17" strokeDasharray="1 5" />
      </Part>
      <Part name="ed" ring={{ x: 4, y: 104, width: 112, height: 130 }}>
        <Panel x={60} y={104} width={112} height={130} />
        <Label x={60} y={130} size={17} lesson>
          work
        </Label>
        <Arrow from={[60, 140]} to={[60, 160]} />
        <Blocks x={60} y={174} size={19} gap={2} blocks={[{ text: "work" }, { text: "ed", fill: "form" }]} />
      </Part>
      <Part name="own" ring={{ x: 124, y: 104, width: 112, height: 130 }}>
        <Panel x={180} y={104} width={112} height={130} />
        <Label x={180} y={130} size={17} lesson>
          go
        </Label>
        <Arrow from={[180, 140]} to={[180, 160]} />
        <Blocks x={180} y={174} size={19} blocks={[{ text: "went", fill: "form" }]} />
      </Part>
      <Part name="did" ring={{ x: 244, y: 104, width: 112, height: 130 }}>
        <Panel x={300} y={104} width={112} height={130} />
        <Blocks x={300} y={124} size={19} gap={3} blocks={[{ text: "did", fill: "form" }, { text: "not" }]} />
        <Blocks x={300} y={174} size={19} blocks={[{ text: "go" }]} />
      </Part>
    </>
  ),
};
