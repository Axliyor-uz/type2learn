import { Button } from "@/components/Button";
import { SoundWave } from "@/components/practice/SoundWave";
import { cx } from "@/lib/cx";
import { GAP, type Question } from "@/lib/lesson-file";

/** A sentence with a gap, and the answers to choose from. */
export function QuestionCard({
  question: { sentence, options, right },
  number,
  count,
  answer,
  hasPicture,
  speaking,
  onChoose,
  onListen,
}: {
  question: Question;
  number: number;
  count: number;
  /** What the learner chose. */
  answer: string | null;
  hasPicture: boolean;
  speaking: boolean;
  onChoose: (option: string) => void;
  onListen: () => void;
}) {
  const [before, after] = sentence.split(GAP);
  const isRight = answer === right;
  return (
    <div className="min-w-0 animate-open">
      <p className="text-sm text-paper-soft">
        Question {number} of {count}
      </p>
      <div aria-hidden className="mt-2 flex max-w-60 gap-1">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={cx("h-[3px] flex-1 rounded-full", i < number - (answer === null ? 1 : 0) ? "bg-crest" : "bg-ink-high")} />
        ))}
      </div>
      <p className="mt-6 text-pretty font-lesson text-3xl leading-snug phone:mt-4 phone:text-2xl">
        {before}
        {answer === null ? (
          <span className="mx-0.5 inline-block w-24 border-b-2 border-crest align-baseline phone:w-20">
            <span className="sr-only">the missing word</span>
          </span>
        ) : (
          <b className={isRight ? "text-good" : "text-crest"}>{right}</b>
        )}
        {after}
      </p>
      <ul className="mt-6 grid gap-2.5 phone:mt-4 phone:gap-2">
        {options.map((option, i) => {
          const isAnswer = answer !== null && option === right;
          const isMistake = option === answer && !isRight;
          return (
            <li key={option}>
              <Button
                label={option}
                content={
                  <span className={cx("font-lesson text-xl font-bold", isMistake && "line-through decoration-2")}>{option}</span>
                }
                shortcut={answer === null ? String(i + 1) : undefined}
                size="lg"
                onClick={() => onChoose(option)}
                className={cx(
                  "h-13 w-full justify-between px-4",
                  isAnswer && "bg-good-deep text-good",
                  isMistake && "text-bad",
                  answer !== null && !isAnswer && !isMistake && "opacity-45",
                )}
              >
                {option}
              </Button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex min-h-11 items-center justify-between gap-4">
        <p role="status" className={cx("text-pretty font-medium", isRight && "text-good")}>
          {answer !== null && (isRight ? "Correct." : `The right answer is “${right}”.${hasPicture ? " Look at the picture." : ""}`)}
        </p>
        {answer !== null && (
          <button
            type="button"
            aria-label="Listen to the sentence"
            onClick={onListen}
            className="grid h-11 w-14 shrink-0 place-items-center rounded-lg text-crest transition-colors hover:bg-ink-raised"
          >
            <SoundWave active={speaking} className="h-4 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
