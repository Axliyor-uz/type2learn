import { Arrow, Blocks, Panel, Part, type Drawing } from "./parts";

/** The same words four times. "Do" comes to the front, "do not" stands before the verb, and a tag is at the end. */
export const QUESTION_BLOCKS: Drawing = {
  about: "“You like tea” has the person first. “Do you like tea?” has “do” first. “You do not like tea” has “do not” before the verb. “You like tea, don’t you?” has the question at the end. “Sit down” has no “you”.",
  partsOf: (right) => {
    if (/^do(es)?n’t|^isn’t/.test(right)) return ["tag"];
    if (/\bnot\b/.test(right)) return ["not"];
    if (/^do\b/i.test(right)) return ["question"];
    return [right === "Open" ? "order" : "sentence"];
  },
  Picture: () => (
    <>
      <Part name="sentence" ring={{ x: 4, y: 6, width: 204, height: 48 }}>
        <Panel x={106} width={204} height={48} />
        <Blocks x={106} y={15} size={17} blocks={[{ text: "You", fill: "who" }, { text: "like", fill: "form" }, { text: "tea." }]} />
      </Part>
      <Part name="order" ring={{ x: 216, y: 6, width: 140, height: 48 }}>
        <Panel x={286} width={140} height={48} />
        <Blocks x={286} y={15} size={17} blocks={[{ text: "You", out: true }, { text: "Sit", fill: "form" }]} />
      </Part>
      <Part name="question" ring={{ x: 4, y: 62, width: 352, height: 60 }}>
        <Panel x={180} y={62} width={352} height={60} />
        <Arrow from={[66, 92]} to={[92, 92]} />
        <Blocks x={196} y={77} size={17} blocks={[{ text: "Do", fill: "form" }, { text: "you", fill: "who" }, { text: "like" }, { text: "tea?" }]} />
      </Part>
      <Part name="not" ring={{ x: 4, y: 130, width: 352, height: 48 }}>
        <Panel x={180} y={130} width={352} height={48} />
        <Blocks x={180} y={139} size={17} blocks={[{ text: "You", fill: "who" }, { text: "do", fill: "form" }, { text: "not", fill: "form" }, { text: "like" }, { text: "tea." }]} />
      </Part>
      <Part name="tag" ring={{ x: 4, y: 186, width: 352, height: 48 }}>
        <Panel x={180} y={186} width={352} height={48} />
        <Blocks x={180} y={195} size={17} blocks={[{ text: "You", fill: "who" }, { text: "like" }, { text: "tea," }, { text: "don’t", fill: "form" }, { text: "you?", fill: "form" }]} />
      </Part>
    </>
  ),
};
