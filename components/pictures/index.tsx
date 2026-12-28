import { complete, type Question } from "@/lib/lesson-file";
import { AM_IS_ARE } from "./AmIsAre";
import { CAN_MUST_SHOULD } from "./CanMustShould";
import { EIGHT_KINDS } from "./EightKinds";
import { EVERY_DAY_NOW } from "./EveryDayNow";
import { FINISHED_TIME } from "./FinishedTime";
import { HAVE_LIVED } from "./HaveLived";
import { HERE_THERE } from "./HereThere";
import { IF_THEN } from "./IfThen";
import { IN_ON_AT } from "./InOnAt";
import { NOW_OR_PLANNED } from "./NowOrPlanned";
import { ONE_CHILD } from "./OneChild";
import { ONE_OF_MANY } from "./OneOfMany";
import { Canvas, type Drawing } from "./parts";
import { QUESTION_BLOCKS } from "./QuestionBlocks";
import { SHE_WORKS } from "./SheWorks";
import { THREE_HOUSES } from "./ThreeHouses";

/** The drawings by the name in “learn”. */
export const DRAWINGS: ReadonlyMap<string, Drawing> = new Map([
  ["eight-kinds", EIGHT_KINDS],
  ["am-is-are", AM_IS_ARE],
  ["one-child", ONE_CHILD],
  ["she-works", SHE_WORKS],
  ["here-there", HERE_THERE],
  ["one-of-many", ONE_OF_MANY],
  ["in-on-at", IN_ON_AT],
  ["question-blocks", QUESTION_BLOCKS],
  ["finished-time", FINISHED_TIME],
  ["every-day-now", EVERY_DAY_NOW],
  ["have-lived", HAVE_LIVED],
  ["three-houses", THREE_HOUSES],
  ["now-or-planned", NOW_OR_PLANNED],
  ["can-must-should", CAN_MUST_SHOULD],
  ["if-then", IF_THEN],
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
