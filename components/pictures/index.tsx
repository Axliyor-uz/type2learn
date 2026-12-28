import { complete, type Question } from "@/lib/lesson-file";
import { ADVERB_PLACES } from "./AdverbPlaces";
import { AM_IS_ARE } from "./AmIsAre";
import { BALL_AND_BOX } from "./BallAndBox";
import { BORROW_LEND } from "./BorrowLend";
import { BUILDER_BUILDING } from "./BuilderBuilding";
import { CAN_MUST_SHOULD } from "./CanMustShould";
import { DAYS_LINE } from "./DaysLine";
import { DOT_GROUPS } from "./DotGroups";
import { EIGHT_KINDS } from "./EightKinds";
import { EVERY_DAY_NOW } from "./EveryDayNow";
import { FINISHED_TIME } from "./FinishedTime";
import { FORMAL_LETTER } from "./FormalLetter";
import { FOUR_BRIDGES } from "./FourBridges";
import { HAVE_LIVED } from "./HaveLived";
import { HERE_THERE } from "./HereThere";
import { HOW_MUCH } from "./HowMuch";
import { ICE_SEA_EXAM } from "./IceSeaExam";
import { IF_THEN } from "./IfThen";
import { IN_ON_AT } from "./InOnAt";
import { INTO_THE_PAST } from "./IntoThePast";
import { LAMP_BLOCKS } from "./LampBlocks";
import { LET_MAKE_HELP } from "./LetMakeHelp";
import { LONG_AND_SHORT } from "./LongAndShort";
import { NOW_OR_PLANNED } from "./NowOrPlanned";
import { ONE_CHILD } from "./OneChild";
import { ONE_OF_MANY } from "./OneOfMany";
import { Canvas, type Drawing } from "./parts";
import { QUESTION_BLOCKS } from "./QuestionBlocks";
import { REASON_RESULT } from "./ReasonResult";
import { RING_AROUND_ONE } from "./RingAroundOne";
import { SHE_WORKS } from "./SheWorks";
import { SURE_LINE } from "./SureLine";
import { THREE_CARDS } from "./ThreeCards";
import { THREE_HOUSES } from "./ThreeHouses";
import { THREE_TIME_LINES } from "./ThreeTimeLines";
import { TRAIN_FIRST } from "./TrainFirst";
import { TWO_BASKETS } from "./TwoBaskets";
import { TWO_WAYS } from "./TwoWays";
import { VILLAGE_AND_SNOW } from "./VillageAndSnow";
import { WRONG_WORDS } from "./WrongWords";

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
  ["how-much", HOW_MUCH],
  ["have-lived", HAVE_LIVED],
  ["adverb-places", ADVERB_PLACES],
  ["three-houses", THREE_HOUSES],
  ["ball-and-box", BALL_AND_BOX],
  ["days-line", DAYS_LINE],
  ["now-or-planned", NOW_OR_PLANNED],
  ["long-and-short", LONG_AND_SHORT],
  ["reason-result", REASON_RESULT],
  ["can-must-should", CAN_MUST_SHOULD],
  ["sure-line", SURE_LINE],
  ["let-make-help", LET_MAKE_HELP],
  ["two-baskets", TWO_BASKETS],
  ["dot-groups", DOT_GROUPS],
  ["borrow-lend", BORROW_LEND],
  ["if-then", IF_THEN],
  ["village-and-snow", VILLAGE_AND_SNOW],
  ["lamp-blocks", LAMP_BLOCKS],
  ["wrong-words", WRONG_WORDS],
  ["train-first", TRAIN_FIRST],
  ["three-cards", THREE_CARDS],
  ["three-time-lines", THREE_TIME_LINES],
  ["builder-building", BUILDER_BUILDING],
  ["ice-sea-exam", ICE_SEA_EXAM],
  ["ring-around-one", RING_AROUND_ONE],
  ["into-the-past", INTO_THE_PAST],
  ["two-ways", TWO_WAYS],
  ["four-bridges", FOUR_BRIDGES],
  ["formal-letter", FORMAL_LETTER],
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
