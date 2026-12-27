"use client";

import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import Image from "next/image";
import { useState } from "react";
import { Highlighted } from "@/components/Highlighted";
import { Keys } from "@/components/Keys";
import { Pronunciation } from "@/components/practice/AnswerCard";
import { SoundWave } from "@/components/practice/SoundWave";
import { useKeys } from "@/hooks/useKeys";
import { useSpeaker } from "@/hooks/useSpeaker";
import type { LessonItem } from "@/lib/lesson-file";
import type { Lesson } from "@/lib/types";
import { markForm } from "@/lib/writing";
import { LearnFrame } from "./LearnFrame";

/** Only so many words have a key. */
const MOST_KEYS = 9;

/** The first page of a unit with words: every word with its picture. A click plays it. */
export function WordLearn({ lesson, onFinish }: { lesson: Lesson; onFinish: () => void }) {
  const speaker = useSpeaker();
  const [last, setLast] = useState<number | null>(null);
  const { items } = lesson;

  function play(index: number) {
    setLast(index);
    speaker.play(items[index].word);
  }
  const numbers = items.slice(0, MOST_KEYS).map((_, i) => [String(i + 1), () => play(i)] as const);
  useKeys({ Enter: onFinish, ...Object.fromEntries(numbers) });

  return (
    <LearnFrame
      title={lesson.title}
      speaker={speaker}
      hint={`Click a card, or press 1 to ${numbers.length}, to hear the word.`}
      main={{ label: "Next: Level 1", onPress: onFinish }}
    >
      <ul className="grid animate-open gap-4 phone:gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => (
          <li key={i}>
            <WordCard
              item={item}
              number={i < MOST_KEYS ? i + 1 : null}
              speaking={last === i && (speaker.reading?.speaking ?? false)}
              onPress={() => play(i)}
            />
          </li>
        ))}
      </ul>
    </LearnFrame>
  );
}

/** On a computer the picture is above the word. On a phone it is on the left. */
function WordCard({
  item,
  number,
  speaking,
  onPress,
}: {
  item: LessonItem;
  number: number | null;
  speaking: boolean;
  onPress: () => void;
}) {
  // An imported exercise can have the name of a picture that is not here.
  const [missing, setMissing] = useState(false);
  const { word, uzbek, picture } = item;
  return (
    <ClickableCard
      label={`Listen: ${word}`}
      aria-keyshortcuts={number === null ? undefined : String(number)}
      onClick={onPress}
      height="100%"
      padding={0}
      className="relative flex flex-col overflow-hidden phone:flex-row"
    >
      {picture && !missing ? (
        <div className="grid h-40 shrink-0 place-items-center bg-paper phone:h-auto phone:w-28">
          <Image
            src={`/pictures/${picture}.svg`}
            alt=""
            width={128}
            height={128}
            // Every card is on the first screen, or near to it.
            loading="eager"
            className="size-32 phone:size-24"
            onError={() => setMissing(true)}
          />
        </div>
      ) : (
        // No picture shows this word clearly, so its sentence does it.
        <p className="grid h-40 shrink-0 place-items-center overflow-hidden bg-ink-high px-6 phone:hidden">
          <Sentence item={item} />
        </p>
      )}
      <div className="flex-1 px-4 pb-4 pt-3">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 break-words font-lesson text-2xl leading-snug">{word}</p>
          <SoundWave active={speaking} className={speaking ? "h-4 w-5 shrink-0 text-crest" : "h-4 w-5 shrink-0 text-paper-faint"} />
        </div>
        <p>
          <Pronunciation {...item} />
        </p>
        <p lang="uz" className="mt-1 break-words">
          {uzbek}
        </p>
        {(!picture || missing) && (
          <p className="mt-2 hidden phone:block">
            <Sentence item={item} />
          </p>
        )}
      </div>
      {number !== null && <Keys keys={[String(number)]} className="absolute left-2.5 top-2.5 phone:hidden" />}
    </ClickableCard>
  );
}

function Sentence({ item: { sentence, formInSentence } }: { item: LessonItem }) {
  return (
    <span className="text-balance text-center font-lesson text-lg leading-snug text-paper-soft phone:text-left">
      <Highlighted pieces={markForm(sentence, formInSentence)} />
    </span>
  );
}
