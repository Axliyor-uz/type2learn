"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useActiveTime } from "@/hooks/useActiveTime";
import { useSpeaker } from "@/hooks/useSpeaker";
import { isTouch } from "@/hooks/useTouch";
import { firstLetters, hintText, splitWords } from "@/lib/answer";
import { cx } from "@/lib/cx";
import { dayKey } from "@/lib/day";
import { plural } from "@/lib/format";
import { MODE_INFO, rulesFor } from "@/lib/modes";
import {
  currentCombo,
  currentStep,
  hintedWord,
  otherAnswer,
  practiceReducer,
  startPractice,
  type PracticeAction,
  type PracticeState,
} from "@/lib/practice";
import { isSaved, toggleSaved } from "@/lib/progress";
import { combo, POINTS, totalScore, type ItemResult } from "@/lib/scoring";
import { shortcutOf } from "@/lib/shortcuts";
import { playFinish, playKey, playSuccess, playWrong } from "@/lib/sounds";
import type { PracticeMode, Step } from "@/lib/types";
import { useProgress } from "@/store/progress";
import { useSettings } from "@/store/settings";
import { AnswerCard } from "./AnswerCard";
import { AudioButton } from "./AudioButton";
import { noteFor } from "./note-text";
import { PhoneButtons } from "./phone/PhoneButtons";
import { PhoneCard } from "./phone/PhoneCard";
import { PhoneFrame } from "./phone/PhoneFrame";
import { PhoneLine, type PhoneField } from "./phone/PhoneLine";
import { PauseFacts, PhonePanel } from "./phone/PhonePanel";
import { HintLetters, PhoneMessage, PhonePrompt } from "./phone/PhoneStage";
import { Note, PracticeFrame } from "./PracticeFrame";
import { ShortcutBar } from "./ShortcutBar";
import { StagePanel } from "./StagePanel";
import { allRight, TextBox } from "./TextBox";
import { VoiceNotice } from "./VoiceNotice";
import { WordSlots, type FieldHandle } from "./WordSlots";

/** "ready" has the Start button: browsers play no audio before a click or a key. */
type Stage = "ready" | "running" | "paused";

export interface PracticeRunnerProps {
  title: string;
  mode: PracticeMode;
  steps: readonly Step[];
  /** Results and time from before, when an unfinished round goes on. */
  startResults?: readonly ItemResult[];
  startMs?: number;
  /** For a round that was started with a button just now. */
  autoStart?: boolean;
  /** Starts the round from its first step, when it was left in the middle. */
  onRestart?: () => void;
  back: { href: string; label: string };
  /** After every step. `ms` is the time since the last call. */
  onAnswer: (answer: { result: ItemResult; ms: number; results: ItemResult[]; totalMs: number }) => void;
  onFinish: (round: { results: ItemResult[]; totalMs: number }) => void;
}

/** The practice screen: it draws the state from lib/practice.ts and sends it actions. */
export function PracticeRunner({
  title,
  mode,
  steps,
  startResults = [],
  startMs = 0,
  autoStart = false,
  onRestart,
  back,
  onAnswer,
  onFinish,
}: PracticeRunnerProps) {
  /** Fingers get another screen. The rules, the sounds and the saving are the same. */
  const [phone] = useState(isTouch);
  const [stage, setStage] = useState<Stage>(autoStart ? "running" : "ready");
  const [state, setState] = useState(() => startPractice(mode, steps, startResults));
  /** The newest state, for keys that arrive before the next render. */
  const latest = useRef(state);
  const [focusedWord, setFocusedWord] = useState(0);
  const field = useRef<FieldHandle>(null);
  const line = useRef<PhoneField>(null);
  const running = stage === "running";
  const time = useActiveTime(startMs, running && !state.finished);
  const countedMs = useRef(startMs);

  const { repeats, sounds } = useSettings();
  const speaker = useSpeaker();
  const step = currentStep(state);
  const saved = useProgress((progress) => isSaved(progress, step.id));
  const rules = rulesFor(mode, state.hasVoice);
  const done = state.phase === "done";
  const canPlay = running && speaker.voice !== null && (rules.audioFirst || done);

  function send(action: PracticeAction) {
    const before = latest.current;
    const after = practiceReducer(before, action);
    if (after === before) return;
    latest.current = after;
    setState(after);
    react(before, after);
  }

  /** Sounds and saving. They belong to a change, not to a render. */
  function react(before: PracticeState, after: PracticeState) {
    if (after.finished) {
      if (sounds) playFinish();
      onFinish({ results: after.results, totalMs: time.read() });
      return;
    }
    if (after.results.length > before.results.length) {
      const result = after.results.at(-1)!;
      if (sounds && result.outcome !== "shown") playSuccess(combo(after.results));
      const totalMs = time.read();
      onAnswer({ result, ms: totalMs - countedMs.current, results: after.results, totalMs });
      countedMs.current = totalMs;
    } else if (after.mistakes > before.mistakes) {
      if (sounds) playWrong();
    }
  }

  const check = () => send({ type: "check", now: performance.now() });
  const next = () => send({ type: "next" });
  const hint = () => {
    send({ type: "hint", word: focusedWord });
    field.current?.focus();
  };
  const showAnswer = () => send({ type: "showAnswer" });
  const replay = () => {
    if (canPlay) speaker.play(step.english, repeats);
  };
  const save = () => useProgress.setState((progress) => toggleSaved(progress, step.id, dayKey()));
  const focus = () => (phone ? line : field).current?.focus();
  const start = () => {
    // An iPhone opens the keyboard only here, in the tap, and not a moment later.
    if (phone) focus();
    setStage("running");
  };
  const pause = () => {
    line.current?.blur();
    setStage("paused");
  };

  // Level 3 needs a voice, so the rules change when there is none.
  const setVoice = useEffectEvent((available: boolean) => send({ type: "voice", available }));
  useEffect(() => {
    if (speaker.status !== "loading") setVoice(speaker.status === "ready");
  }, [speaker.status]);

  // Every new step is read by itself. In Translate this waits for the answer.
  // The readings go on while the card is open, and stop with the next step or a pause.
  const { stop } = speaker;
  const autoplay = running && speaker.status === "ready" && (rules.audioFirst || done);
  const readStep = useEffectEvent(replay);
  useEffect(() => {
    if (!autoplay) return;
    readStep();
    return stop;
  }, [autoplay, step.id, stop]);

  // After a pause the cursor goes back to the word where it was.
  const goBackToText = useEffectEvent(focus);
  useEffect(() => {
    if (running) goBackToText();
  }, [running]);

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    const withModifier = event.ctrlKey || event.altKey || event.metaKey;
    const target = event.target as HTMLElement;
    // Enter and Space on a button or link already do something.
    const onControl = target.closest("a, button, summary, input, textarea") !== null;
    if (event.key === "Escape" && !withModifier && stage !== "ready") {
      event.preventDefault();
      if (!event.repeat) (running ? pause : start)();
      return;
    }
    if (!running) {
      if (event.key === "Enter" && !withModifier && !event.repeat && !onControl) {
        event.preventDefault();
        start();
      }
      return;
    }
    const shortcut = shortcutOf(event);
    if (shortcut) {
      event.preventDefault();
      if (event.repeat) return;
      if (shortcut === "replay") replay();
      else if (shortcut === "hint") hint();
      else showAnswer();
      return;
    }
    if (withModifier || event.repeat) return;
    // The field of a phone keeps the focus also when the step is done, and nothing is typed then.
    const inText = target.closest("input, textarea") !== null;
    if (latest.current.phase === "done") {
      if (event.key === "Enter" && !onControl) {
        event.preventDefault();
        next();
      } else if (event.key.toLowerCase() === "s" && (!inText || (phone && event.code === "KeyS"))) {
        event.preventDefault();
        save();
      }
    } else if (event.key.length === 1 && event.key !== " " && !inText) {
      // The cursor was lost, for example after a click. The letter still counts.
      focus();
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const hinted = hintedWord(state);
  const hintLetters = hinted && hintText(hinted.word.text, hinted.level);
  const message = noteFor(state, rules.input, phone);
  const comboNow = done ? combo(state.results) : currentCombo(state);
  const outcome = done ? state.results.at(-1)!.outcome : null;
  const listen = "Listen, and write everything you hear.";
  const goesOn = startResults.length > 0;
  const startAbout = (
    <>
      <p>{MODE_INFO[mode].about}</p>
      <p>
        {goesOn
          ? `You did ${startResults.length} of ${steps.length} steps last time.`
          : `${contentOf(steps)}${speaker.status === "none" ? "" : `, and you hear each one ${timesText(repeats)}`}.`}
      </p>
    </>
  );
  const status = (
    <p role="status" className="sr-only">
      {done
        ? `${outcome === "shown" ? "The answer" : "Correct"}: ${step.english} ${POINTS[outcome!]} points.`
        : state.phase === "fixing"
          ? message
          : hintLetters
            ? `Hint: ${hintLetters}`
            : ""}
    </p>
  );

  if (phone) {
    const shown = outcome === "shown";
    const answer = splitWords(step.english);
    return (
      <>
        <PhoneFrame
          title={`${title}, ${MODE_INFO[mode].name}`}
          back={back}
          count={steps.length}
          index={state.index}
          outcomes={state.results.map((result) => result.outcome)}
          combo={comboNow}
          onPause={running ? pause : null}
          panel={
            stage === "ready" ? (
              <PhonePanel
                over={title}
                title={MODE_INFO[mode].name}
                main={{ label: goesOn ? "Continue" : "Start", onPress: start }}
                others={goesOn && onRestart ? [{ label: "Start from the beginning", onPress: onRestart }] : []}
              >
                {startAbout}
                {speaker.status === "none" && <VoiceNotice listenOnly={mode === "level-3"} />}
              </PhonePanel>
            ) : stage === "paused" ? (
              <PhonePanel title="Paused" main={{ label: "Continue", onPress: start }}>
                <PauseFacts
                  name={`${title}, ${MODE_INFO[mode].name}`}
                  seconds={time.seconds}
                  score={totalScore(state.results)}
                  combo={comboNow}
                />
              </PhonePanel>
            ) : null
          }
          card={done}
          stage={
            done ? (
              <PhoneCard
                key={step.id}
                step={step}
                alsoCorrect={otherAnswer(state)}
                outcome={outcome!}
                combo={comboNow}
                saved={saved}
                onToggleSaved={save}
              />
            ) : (
              <PhonePrompt
                key={step.id}
                uzbek={rules.prompt === "uzbek" ? step.uzbek : null}
                about={rules.prompt === "audio" ? listen : null}
                audio={canPlay ? { reading: speaker.reading, onPress: replay } : null}
              />
            )
          }
          message={
            speaker.failed ? (
              <PhoneMessage>The audio did not play. Tap Again, or choose another voice in Settings.</PhoneMessage>
            ) : hintLetters ? (
              <PhoneMessage>
                <HintLetters>{hintLetters}</HintLetters>
              </PhoneMessage>
            ) : (
              !done && (
                <PhoneMessage key={state.mistakes} problem>
                  {message}
                </PhoneMessage>
              )
            )
          }
          line={
            <PhoneLine
              ref={line}
              label={rules.input === "words" ? "Your words" : rules.prompt === "audio" ? "What you hear" : "Your translation in English"}
              step={`${state.index} ${step.id}`}
              mistakes={state.mistakes}
              visible={running}
              closed={done}
              onEnter={done ? next : check}
              line={
                rules.input === "words"
                  ? {
                      kind: "words",
                      answer,
                      values: shown ? answer.map((word) => word.text) : state.words,
                      marks: shown ? state.marks.map((mark) => mark || null) : state.marks,
                      // The card shows the answer too, and needs the room.
                      showWords: rules.prompt === "english" && !done,
                      letters: rules.firstLetters ? firstLetters(step.english) : null,
                      onWord: setFocusedWord,
                      onType: (values) => {
                        if (sounds) playKey();
                        send({ type: "typeWords", from: 0, values, now: performance.now() });
                      },
                    }
                  : {
                      kind: "text",
                      value: shown ? step.english : state.text,
                      marks: shown ? null : done ? allRight(state.text) : state.textMarks,
                      onType: (text) => {
                        if (sounds) playKey();
                        send({ type: "typeText", text, now: performance.now() });
                      },
                    }
              }
            />
          }
          buttons={
            <PhoneButtons
              actions={[
                { label: "Again", about: "Play the audio again", again: true, disabled: !canPlay, speaking: canPlay && speaker.reading?.speaking, onPress: replay },
                { label: "Hint", about: "Hint for this word", disabled: done, onPress: hint },
                { label: "Answer", about: "Show answer", disabled: done, onPress: showAnswer },
              ]}
              main={done ? { label: "Next", onPress: next } : { label: "Check", onPress: check }}
            />
          }
        />
        {status}
      </>
    );
  }

  return (
    <PracticeFrame
      title={title}
      mode={mode}
      back={back}
      seconds={time.seconds}
      score={totalScore(state.results)}
      combo={comboNow}
      count={steps.length}
      index={state.index}
      outcomes={state.results.map((result) => result.outcome)}
      onPause={running ? pause : null}
      footer={
        running && (
          <ShortcutBar
            actions={[
              {
                shortcut: "replay",
                label: "Replay audio",
                disabled: !canPlay,
                title: speaker.voice ? "You can listen after your answer." : "This browser has no English voice.",
                onPress: replay,
              },
              { shortcut: "hint", label: "Hint for this word", disabled: done, onPress: hint },
              { shortcut: "answer", label: "Show answer", disabled: done, onPress: showAnswer },
            ]}
            main={done ? { label: "Next", onPress: next } : { label: "Check", onPress: check }}
          />
        )
      }
    >
      {speaker.status === "none" && <VoiceNotice listenOnly={mode === "level-3"} />}
      {speaker.failed && (
        <p role="alert" className="mx-auto rounded-lg bg-ink-raised px-4 py-2.5 text-sm text-paper-soft">
          The audio did not play. Press Ctrl + &apos; to try again, or choose another voice in Settings.
        </p>
      )}

      {stage === "ready" && (
        <div className="grid flex-1 place-items-center py-6">
          <StagePanel
            title={MODE_INFO[mode].name}
            main={{ label: goesOn ? "Continue" : "Start", onPress: start }}
            other={goesOn && onRestart ? { label: "Start from the beginning", onPress: onRestart } : undefined}
          >
            {startAbout}
          </StagePanel>
        </div>
      )}
      {stage === "paused" && (
        <div className="grid flex-1 place-items-center py-6">
          <StagePanel title="Paused" main={{ label: "Continue", onPress: start }}>
            <p>The clock and the voice wait for you.</p>
          </StagePanel>
        </div>
      )}

      {/* While it is paused, the step is only hidden, so the typed words and the cursor stay. */}
      {stage !== "ready" && (
        <div hidden={!running} className="grid flex-1 place-items-center py-6">
          {done ? (
            <AnswerCard
              step={step}
              alsoCorrect={otherAnswer(state)}
              outcome={outcome!}
              combo={comboNow}
              saved={saved}
              onToggleSaved={save}
              audio={canPlay ? { reading: speaker.reading, onPress: replay } : null}
            />
          ) : (
            <div key={step.id} className="w-full animate-open">
              {canPlay && (
                <p className={cx("text-center", rules.prompt === "audio" ? "mb-5" : "mb-7")}>
                  <AudioButton
                    size={rules.prompt === "audio" ? "large" : "normal"}
                    reading={speaker.reading}
                    onPress={replay}
                    className="bg-ink-raised hover:bg-ink-high"
                  />
                </p>
              )}
              {rules.prompt === "uzbek" && (
                <p lang="uz" className="mx-auto mb-12 max-w-4xl text-balance text-center text-2xl leading-snug">
                  {step.uzbek}
                </p>
              )}
              {rules.prompt === "audio" && (
                <p className="mb-14 text-center text-paper-soft">{listen}</p>
              )}
              {rules.input === "words" ? (
                <WordSlots
                  ref={field}
                  answer={splitWords(step.english)}
                  values={state.words}
                  marks={state.marks}
                  mistakes={state.mistakes}
                  showWords={rules.prompt === "english"}
                  letters={rules.firstLetters ? firstLetters(step.english) : null}
                  hint={hintLetters ? { word: state.hint!.word, text: hintLetters } : null}
                  onFocusWord={setFocusedWord}
                  onType={(from, values) => {
                    if (sounds) playKey();
                    send({ type: "typeWords", from, values, now: performance.now() });
                  }}
                  onCheck={check}
                />
              ) : (
                <TextBox
                  ref={field}
                  label={rules.prompt === "audio" ? "What you hear" : "Your translation in English"}
                  value={state.text}
                  marks={state.textMarks}
                  mistakes={state.mistakes}
                  onType={(text) => {
                    if (sounds) playKey();
                    send({ type: "typeText", text, now: performance.now() });
                  }}
                  onEnter={check}
                />
              )}
              <Note key={`note-${state.mistakes}`} problem={state.phase === "fixing"}>
                {rules.input === "text" && hintLetters ? (
                  <span className="font-lesson text-2xl leading-none text-nib">{hintLetters}</span>
                ) : (
                  message
                )}
              </Note>
            </div>
          )}
        </div>
      )}
      {status}
    </PracticeFrame>
  );
}

/** "6 words and 6 sentences" */
function contentOf(steps: readonly Step[]): string {
  const words = steps.filter((step) => step.kind === "word").length;
  const sentences = steps.length - words;
  return [words > 0 && plural(words, "word"), sentences > 0 && plural(sentences, "sentence")]
    .filter(Boolean)
    .join(" and ");
}

const timesText = (times: number) => (times === 1 ? "once" : `${times} times`);
