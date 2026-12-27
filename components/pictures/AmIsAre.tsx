import { Blocks, Cat, Label, Panel, Part, Person, type Drawing } from "./parts";

/** "I", one other person or thing, and many. Uzbek has one "u" for the three in the middle. */
export const AM_IS_ARE: Drawing = {
  about: "“I” goes with “am”. “He”, “she” and “it” go with “is”. “We”, “you” and “they” go with “are”.",
  partsOf: (right) => {
    if (/^(he|she|it)$/i.test(right)) return ["is", right.toLowerCase()];
    return /^is\b/.test(right) ? ["is", "he", "she", "it"] : [/^am\b/.test(right) ? "am" : "are"];
  },
  Picture: () => (
    <>
      <Part name="am" ring={{ x: 4, y: 6, width: 84, height: 228 }}>
        <Panel x={46} width={84} />
        <Person x={46} y={118} size={1.7} />
        <Label x={46} y={146} size={18} lesson>
          I
        </Label>
        <path d="M46 156v16" />
        <Blocks x={46} y={176} size={21} blocks={[{ text: "am", fill: "form" }]} />
      </Part>
      <Part name="is" ring={{ x: 96, y: 6, width: 156, height: 228 }}>
        <Panel x={174} width={156} />
        <Part name="he">
          <Person x={124} y={118} size={1.15} />
          <Label x={124} y={146} size={18} lesson>
            he
          </Label>
        </Part>
        <Part name="she">
          <Person x={174} y={118} size={1.15} hair="long" fill="form" />
          <Label x={174} y={146} size={18} lesson>
            she
          </Label>
        </Part>
        <Part name="it">
          <Cat x={224} y={118} size={1.35} />
          <Label x={224} y={146} size={18} lesson>
            it
          </Label>
        </Part>
        <path d="M124 156v3q0 5 5 5h90q5 0 5-5v-3M174 156v16" />
        <Blocks x={174} y={176} size={21} blocks={[{ text: "is", fill: "form" }]} />
      </Part>
      <Part name="are" ring={{ x: 260, y: 6, width: 96, height: 228 }}>
        <Panel x={308} width={96} />
        <Person x={308} y={76} hair="long" fill="form" />
        <Person x={286} y={118} hair="long" fill="right" />
        <Person x={330} y={118} />
        <Label x={308} y={146} size={14.5} lesson>
          we, you, they
        </Label>
        <path d="M308 156v16" />
        <Blocks x={308} y={176} size={21} blocks={[{ text: "are", fill: "form" }]} />
      </Part>
    </>
  ),
};
