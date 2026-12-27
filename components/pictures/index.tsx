import { complete, type Question } from "@/lib/lesson-file";
import { AM_IS_ARE } from "./AmIsAre";
import { EVERY_DAY_NOW } from "./EveryDayNow";
import { FINISHED_TIME } from "./FinishedTime";
import { IN_ON_AT } from "./InOnAt";
import { ONE_OF_MANY } from "./OneOfMany";
import { Canvas, type Drawing } from "./parts";
import { SHE_WORKS } from "./SheWorks";

/** The drawings by the name in “learn”. */
export const DRAWINGS: ReadonlyMap<string, Drawing> = new Map([
  ["am-is-are", AM_IS_ARE],
  ["she-works", SHE_WORKS],
  ["one-of-many", ONE_OF_MANY],
  ["in-on-at", IN_ON_AT],
  ["finished-time", FINISHED_TIME],
  ["every-day-now", EVERY_DAY_NOW],
]);

/** Draws nothing when it does not know the name. With a question, it marks the parts that explain the answer. */
export function GrammarPicture({ name, question }: { name: string | undefined; question: Question | null }) {
  const drawing = DRAWINGS.get(name ?? "");
  if (!drawing) return null;
  const { about, Picture, partsOf } = drawing;
  return (
    <Canvas about={about} marks={question && partsOf(question.right, complete(question))}>
      <Picture />
    </Canvas>
  );
}
