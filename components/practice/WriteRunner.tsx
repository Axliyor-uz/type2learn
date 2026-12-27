"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Highlighted } from "@/components/Highlighted";
import { RatingButtons } from "@/components/RatingButtons";
import { useActiveTime } from "@/hooks/useActiveTime";
import { useSpeaker } from "@/hooks/useSpeaker";
import { isTouch } from "@/hooks/useTouch";
import { dayKey } from "@/lib/day";
import { MODE_INFO } from "@/lib/modes";
import { addWriting, editWriting, finishWriting, type Rating } from "@/lib/progress";
import { shortcutOf } from "@/lib/shortcuts";
import { playKey, playSuccess, playWrong } from "@/lib/sounds";
import type { LessonItem } from "@/lib/lesson-file";
import type { Lesson } from "@/lib/types";
import { checkSentence, markExpression, markForm, taskOf, type SentenceProblem } from "@/lib/writing";
import { useProgress } from "@/store/progress";
import { useSettings } from "@/store/settings";
import { PhoneButtons } from "./phone/PhoneButtons";
import { PhoneFrame } from "./phone/PhoneFrame";
import { PhoneLine, type PhoneField } from "./phone/PhoneLine";
import { PauseFacts, PhonePanel } from "./phone/PhonePanel";
import { PhoneMessage } from "./phone/PhoneStage";
import { Note, PracticeFrame } from "./PracticeFrame";
import { ShortcutBar } from "./ShortcutBar";
import { allRight, TextBox } from "./TextBox";
import type { FieldHandle } from "./WordSlots";

const MESSAGES: Record<Exclude<SentenceProblem, "no-expression">, string> = {
  empty: "Write a sentence first.",
  "too-short": "Make your sentence longer. Add a few more words.",
  copied: "You know this sentence from the lesson. Write a new one.",
};

/** Write mode: a sentence of your own with each word. */
export function WriteRunner({
  lesson,
  words,
  back,
  onFinish,
}: {
  lesson: Lesson;
  words: readonly LessonItem[];
  back: { href: string; label: string };
  onFinish: () => void;
}) {
  /** Fingers get another screen, and only that one has a pause. */
  const [phone] = useState(isTouch);
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<SentenceProblem | null>(null);
  const [tries, setTries] = useState(0);
  const [example, setExample] = useState(false);
  /** The id of the saved sentence. Then the learner compares and rates. */
  const [savedId, setSavedId] = useState<string | null>(null);

  const sounds = useSettings((settings) => settings.sounds);
  const speaker = useSpeaker();
  const time = useActiveTime(0, !paused);
  const countedMs = useRef(0);
  const field = useRef<FieldHandle>(null);
  const line = useRef<PhoneField>(null);

  const item = words[index];
  const model = <Highlighted pieces={markForm(item.sentence, item.formInSentence)} />;
  const saved = useProgress((progress) => progress.writings.find((entry) => entry.id === savedId));
  const isSaved = savedId !== null;

  function save() {
    const now = Date.now();
    const id = `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const totalMs = time.read();
    const today = dayKey();
    useProgress.setState((progress) => {
      const next = addWriting(
        progress,
        {
          id,
          at: now,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          expression: item.word,
          sentence: text.trim(),
          model: item.sentence,
          rating: null,
        },
        { today, ms: totalMs - countedMs.current },
      );
      return index + 1 === words.length ? finishWriting(next, lesson.id, today) : next;
    });
    countedMs.current = totalMs;
    if (sounds) playSuccess(index + 1);
    setSavedId(id);
    setProblem(null);
  }

  function check() {
    if (isSaved) return;
    const known = lesson.steps.filter((step) => step.kind === "sentence").map((step) => step.english);
    const found = checkSentence(text, taskOf(item, lesson.topic), known);
    if (!found) return save();
    if (sounds) playWrong();
    setProblem(found);
    setTries(tries + 1);
  }

  function next() {
    speaker.stop();
    if (index + 1 === words.length) return onFinish();
    setIndex(index + 1);
    setText("");
    setExample(false);
    setSavedId(null);
  }

  const rate = (rating: Rating) =>
    useProgress.setState((progress) => editWriting(progress, savedId!, { rating }));
  const replay = () => speaker.play(isSaved || example ? item.sentence : item.word);
  const showExample = () => {
    setExample(true);
    // A phone has no room for both.
    if (phone) setProblem(null);
    field.current?.focus();
  };
  const pause = () => {
    line.current?.blur();
    speaker.stop();
    setPaused(true);
  };
  const goOn = () => {
    // An iPhone opens the keyboard only here, in the tap, and not a moment later.
    line.current?.focus();
    setPaused(false);
  };
  useEffect(() => line.current?.focus(), []);

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    const shortcut = shortcutOf(event);
    if (shortcut) {
      event.preventDefault();
      if (event.repeat) return;
      if (shortcut === "replay") replay();
      else if (shortcut === "answer" && !isSaved) showExample();
      return;
    }
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    if (phone && event.key === "Escape") return (paused ? goOn : pause)();
    if (paused) return;
    const target = event.target as HTMLElement;
    if (!isSaved) {
      if (event.key.length === 1 && event.key !== " " && !target.closest("textarea")) (phone ? line : field).current?.focus();
    } else if (event.key === "Enter" && !target.closest("a, button")) {
      event.preventDefault();
      next();
    } else if (["1", "2", "3"].includes(event.key)) {
      rate(Number(event.key) as Rating);
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const message =
    problem === "no-expression"
      ? `Use “${item.word}” in your sentence. ${lesson.topic === "grammar" ? "Do not change its form." : "You can change its form."}`
      : problem
        ? MESSAGES[problem]
        : "Enter: check.";
  const rating = <RatingButtons value={saved?.rating ?? null} onChange={rate} showKeys />;
  const status = (
    <p role="status" className="sr-only">
      {isSaved
        ? `Your sentence is saved. ${phone ? "How good is it?" : "Rate it with the keys 1, 2 or 3."}`
        : problem
          ? message
          : ""}
    </p>
  );

  if (phone) {
    const name = `${lesson.title}, ${MODE_INFO.write.name}`;
    return (
      <>
        <PhoneFrame
          title={name}
          back={back}
          count={words.length}
          index={index}
          outcomes={Array(isSaved ? index + 1 : index).fill("first-try")}
          combo={isSaved ? index + 1 : index}
          onPause={paused ? null : pause}
          panel={
            paused ? (
              <PhonePanel title="Paused" main={{ label: "Continue", onPress: goOn }}>
                <PauseFacts name={name} seconds={time.seconds} />
              </PhonePanel>
            ) : null
          }
          card={isSaved}
          stage={
            isSaved ? (
              // The sentence itself is under the card, in the line where it was written.
              <div className="flex h-full items-center px-2 pb-1">
                <article className="max-h-full w-full animate-open overflow-y-auto overscroll-contain rounded-2xl bg-good-deep px-4 py-3">
                  <p className="text-sm font-medium text-paper-soft">
                    <span className="text-good">Your sentence is saved.</span> Compare it:
                  </p>
                  <p className="mb-3 mt-0.5 text-pretty font-lesson text-xl leading-snug">{model}</p>
                  {rating}
                </article>
              </div>
            ) : (
              <div key={index} className="flex min-h-full animate-open flex-col items-center justify-center px-4 py-2 text-center">
                <p className="text-sm text-paper-soft group-data-tight/stage:hidden">Write your own sentence with</p>
                <p className="font-lesson text-3xl text-crest">{item.word}</p>
                <p lang="uz" className="text-lg text-paper-soft">
                  {item.uzbek}
                </p>
                {example && <p className="mt-2 font-lesson text-xl leading-snug text-paper-soft">For example: {model}</p>}
              </div>
            )
          }
          message={
            problem && (
              <PhoneMessage key={tries} problem>
                {problem === "no-expression" ? (
                  <span className="flex items-center gap-3 py-1 text-left">
                    <span className="flex-1">{message}</span>
                    <Button onClick={save} className="shrink-0 px-3 text-sm">
                      I used it. Save
                    </Button>
                  </span>
                ) : (
                  message
                )}
              </PhoneMessage>
            )
          }
          line={
            <PhoneLine
              ref={line}
              label={`Your sentence with ${item.word}`}
              step={String(index)}
              mistakes={0}
              visible={!paused}
              closed={isSaved}
              onEnter={isSaved ? next : check}
              line={{
                kind: "text",
                value: text,
                marks: isSaved ? allRight(text) : null,
                onType: (value) => {
                  if (sounds) playKey();
                  setText(value);
                  setProblem(null);
                },
              }}
            />
          }
          buttons={
            <PhoneButtons
              actions={[
                {
                  label: "Listen",
                  about: `Listen to the ${isSaved || example ? "example" : "word"}`,
                  again: true,
                  disabled: !speaker.voice,
                  speaking: speaker.reading?.speaking,
                  onPress: replay,
                },
                { label: "Example", about: "Show an example", disabled: isSaved || example, onPress: showExample },
              ]}
              main={isSaved ? { label: "Next", onPress: next } : { label: "Check", onPress: check }}
            />
          }
        />
        {status}
      </>
    );
  }

  return (
    <PracticeFrame
      title={lesson.title}
      mode="write"
      back={back}
      seconds={time.seconds}
      count={words.length}
      index={index}
      outcomes={Array(isSaved ? index + 1 : index).fill("first-try")}
      footer={
        <ShortcutBar
          actions={[
            {
              shortcut: "replay",
              label: isSaved || example ? "Hear the example" : "Hear the word",
              disabled: !speaker.voice,
              title: "This browser has no English voice.",
              speaking: speaker.reading?.speaking,
              onPress: replay,
            },
            { shortcut: "answer", label: "Show an example", disabled: isSaved || example, onPress: showExample },
          ]}
          main={isSaved ? { label: "Next", onPress: next } : { label: "Check", onPress: check }}
        />
      }
    >
      <div className="grid flex-1 place-items-center py-6">
        {isSaved ? (
          <article className="w-full max-w-3xl animate-open rounded-2xl bg-good-deep px-7 pb-7 pt-7 sm:px-10 sm:pt-9">
            <p className="text-sm font-medium text-good">Your sentence is saved</p>
            <p className="mt-1 text-pretty font-lesson text-[1.75rem] leading-snug">
              <Highlighted pieces={markExpression(text.trim(), taskOf(item, lesson.topic))} />
            </p>
            <p className="mt-6 text-sm font-medium text-paper-soft">Compare it with this example</p>
            <p className="mt-1 text-pretty font-lesson text-2xl leading-snug text-paper-soft">
              {model}
            </p>
            <div className="mt-7">{rating}</div>
          </article>
        ) : (
          <div key={index} className="w-full animate-open">
            <div className="mx-auto mb-12 max-w-4xl text-center">
              <p className="text-paper-soft">Write your own sentence with</p>
              <p className="mt-2 font-lesson text-lesson text-crest">{item.word}</p>
              <p lang="uz" className="mt-1 text-xl text-paper-soft">
                {item.uzbek}
              </p>
              {example && (
                <p className="mt-6 font-lesson text-2xl leading-snug text-paper-soft">
                  For example: {model}
                </p>
              )}
            </div>
            <TextBox
              ref={field}
              label={`Your sentence with ${item.word}`}
              value={text}
              mistakes={tries}
              onType={(value) => {
                if (sounds) playKey();
                setText(value);
                setProblem(null);
              }}
              onEnter={check}
            />
            <Note key={tries} problem={problem !== null}>
              {message}
            </Note>
            {problem === "no-expression" && (
              <p className="mt-4 text-center">
                <Button onClick={save} className="text-sm">
                  I used it. Save my sentence
                </Button>
              </p>
            )}
          </div>
        )}
      </div>
      {status}
    </PracticeFrame>
  );
}
