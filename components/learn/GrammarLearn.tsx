"use client";

import { useState } from "react";
import { DRAWINGS, GrammarPicture } from "@/components/pictures";
import { useKeys } from "@/hooks/useKeys";
import { useSpeaker } from "@/hooks/useSpeaker";
import { plural } from "@/lib/format";
import { GAP, type Learn, type Question } from "@/lib/lesson-file";
import { playSuccess, playWrong } from "@/lib/sounds";
import type { Lesson } from "@/lib/types";
import { useSettings } from "@/store/settings";
import { LearnFrame } from "./LearnFrame";
import { withoutMarks } from "./Marked";
import { QuestionCard } from "./QuestionCard";
import { Rule } from "./Rule";

const complete = ({ sentence, right }: Question) => sentence.replace(GAP, right);

/** The first page of a grammar unit: the rule in a picture, and then a few questions about it. */
export function GrammarLearn({
  lesson,
  learn,
  onDone,
  onNext,
}: {
  lesson: Lesson;
  learn: Learn;
  /** The last question has its answer. */
  onDone: () => void;
  onNext: () => void;
}) {
  const speaker = useSpeaker();
  const sounds = useSettings((settings) => settings.sounds);
  /** The number of the question. null while the learner looks at the rule. */
  const [index, setIndex] = useState<number | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  /** Right answers in a row. They make the sound higher. */
  const [combo, setCombo] = useState(0);
  /** The example that was played last. */
  const [example, setExample] = useState<number | null>(null);

  const { choose, examples } = learn;
  const question = index === null ? null : choose[index];
  const isLast = index === choose.length - 1;
  const speaking = speaker.reading?.speaking ?? false;

  function decide(option: string) {
    if (!question || answer !== null) return;
    const isRight = option === question.right;
    setAnswer(option);
    setCombo(isRight ? combo + 1 : 0);
    if (sounds) (isRight ? () => playSuccess(combo + 1) : playWrong)();
    speaker.play(complete(question));
    if (isLast) onDone();
    // The next Enter is for the main button, and not for the answer that was pressed.
    (document.activeElement as HTMLElement | null)?.blur();
  }

  function next() {
    speaker.stop();
    if (isLast) return onNext();
    setIndex(index === null ? 0 : index + 1);
    setAnswer(null);
    window.scrollTo(0, 0);
  }

  function listen(i: number) {
    setExample(i);
    speaker.play(withoutMarks(examples[i].english));
  }

  const main =
    question && answer === null
      ? null
      : { label: !question ? `Try it: ${plural(choose.length, "question")}` : isLast ? "Next: Level 1" : "Next", onPress: next };
  const actions = question ? question.options.map((option) => () => decide(option)) : examples.map((_, i) => () => listen(i));
  useKeys({ Enter: main?.onPress, ...Object.fromEntries(actions.map((action, i) => [String(i + 1), action])) });

  return (
    <LearnFrame
      title={lesson.title}
      speaker={speaker}
      hint={
        !question
          ? `Click a sentence, or press 1 to ${examples.length}, to hear it.`
          : answer === null
            ? `Choose with the keys 1 to ${question.options.length}.`
            : ""
      }
      main={main}
    >
      <div className="grid flex-1 animate-open content-start gap-x-12 gap-y-6 phone:gap-y-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:pt-4">
        {/* The picture stays in its place while the questions change. */}
        <figure className="self-start rounded-2xl bg-paper p-5 text-ink phone:p-3.5">
          <figcaption className="mb-4 text-balance text-2xl font-semibold leading-tight phone:mb-2.5 phone:text-xl">
            {learn.question}
          </figcaption>
          <GrammarPicture name={learn.picture} answer={question && answer !== null && answer !== question.right ? question.right : null} />
        </figure>
        {question ? (
          <QuestionCard
            key={index}
            question={question}
            number={index! + 1}
            count={choose.length}
            answer={answer}
            hasPicture={DRAWINGS.has(learn.picture ?? "")}
            speaking={speaking}
            onChoose={decide}
            onListen={() => speaker.play(complete(question))}
          />
        ) : (
          <Rule learn={learn} speaking={speaking ? example : null} onListen={listen} />
        )}
      </div>
    </LearnFrame>
  );
}
