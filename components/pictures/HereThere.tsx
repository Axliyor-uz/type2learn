import { Apple, Blocks, Label, Panel, Part, Person, type Drawing } from "./parts";

/** The person and the hand are here. Near things are large, and far things are small. */
export const HERE_THERE: Drawing = {
  about: "A person with a hand. Near: this is one apple, these are many. Far: that is one apple, those are many.",
  partsOf: (right) => {
    const word = right.toLowerCase();
    if (word === "myself") return ["me"];
    if (word === "there is") return ["this", "that"];
    if (word === "there are") return ["these", "those"];
    return word === "it is" ? ["that", "those"] : [word];
  },
  Picture: () => (
    <>
      <Part name="me" ring={{ x: 4, y: 6, width: 84, height: 228 }}>
        <Panel x={46} width={84} />
        <Person x={46} y={176} size={1.5} />
        <path d="M20 66h12v-9q0-8 8-8h32q6 0 6 6t-6 6H54h6q6 0 6 6t-6 6h-2q5 1 5 6t-6 6H40q-5 0-8-5H20Z" className="fill-[#ffdfb5]" />
        <Blocks x={46} y={191} size={16} blocks={[{ text: "myself", fill: "form" }]} />
      </Part>
      <Label x={157} y={22} size={15}>
        near
      </Label>
      <Label x={291} y={22} size={15}>
        far
      </Label>
      <Part name="this" ring={{ x: 96, y: 32, width: 122, height: 97 }}>
        <Panel x={157} y={32} width={122} height={97} />
        <Apple x={157} y={66} size={1.8} />
        <Blocks x={157} y={95} size={16} gap={3} blocks={[{ text: "this", fill: "form" }, { text: "is" }]} />
      </Part>
      <Part name="these" ring={{ x: 96, y: 137, width: 122, height: 97 }}>
        <Panel x={157} y={137} width={122} height={97} />
        <Apple x={121} y={170} size={1.45} />
        <Apple x={157} y={170} size={1.45} />
        <Apple x={193} y={170} size={1.45} />
        <Blocks x={157} y={200} size={16} gap={3} blocks={[{ text: "these", fill: "form" }, { text: "are" }]} />
      </Part>
      <Part name="that" ring={{ x: 226, y: 32, width: 130, height: 97 }}>
        <Panel x={291} y={32} width={130} height={97} />
        <Apple x={291} y={64} size={0.8} />
        <Blocks x={291} y={95} size={16} gap={3} blocks={[{ text: "that", fill: "form" }, { text: "is" }]} />
      </Part>
      <Part name="those" ring={{ x: 226, y: 137, width: 130, height: 97 }}>
        <Panel x={291} y={137} width={130} height={97} />
        <Apple x={267} y={170} size={0.8} />
        <Apple x={291} y={170} size={0.8} />
        <Apple x={315} y={170} size={0.8} />
        <Blocks x={291} y={200} size={16} gap={3} blocks={[{ text: "those", fill: "form" }, { text: "are" }]} />
      </Part>
    </>
  ),
};
