import { AM_IS_ARE } from "./AmIsAre";
import { Canvas, type Drawing } from "./parts";

/** The drawings by the name in “learn”. */
export const DRAWINGS: ReadonlyMap<string, Drawing> = new Map([["am-is-are", AM_IS_ARE]]);

/** Draws nothing when it does not know the name. With an answer, it marks the parts that explain it. */
export function GrammarPicture({ name, answer }: { name: string | undefined; answer: string | null }) {
  const drawing = DRAWINGS.get(name ?? "");
  if (!drawing) return null;
  const { about, Picture, partsOf } = drawing;
  return (
    <Canvas about={about} marks={answer === null ? null : partsOf(answer)}>
      <Picture />
    </Canvas>
  );
}
