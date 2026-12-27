"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { FileInput } from "@/components/FileButton";
import { MovieCommands } from "@/components/MovieCommands";
import { SmallButton } from "@/components/SmallButton";
import { useActiveTime } from "@/hooks/useActiveTime";
import { useMoviePlayer, type MovieProblem } from "@/hooks/useMoviePlayer";
import { firstLetters, hintText, splitWords, type TextMarks } from "@/lib/answer";
import { cx } from "@/lib/cx";
import { plural } from "@/lib/format";
import { MODE_INFO, MOVIE_ABOUT, rulesFor } from "@/lib/modes";
import {
  changeMovie,
  isSameFile,
  movieSteps,
  partStart,
  playUntil,
  shiftText,
  skipTo,
  timesOf,
  type Movie,
  type Part,
} from "@/lib/movies";
import {
  currentCombo,
  currentStep,
  hintedWord,
  practiceReducer,
  startPractice,
  type PracticeAction,
  type PracticeState,
} from "@/lib/practice";
import { combo, POINTS, totalScore, type ItemResult } from "@/lib/scoring";
import { shortcutOf } from "@/lib/shortcuts";
import { playFinish, playKey, playSuccess, playWrong } from "@/lib/sounds";
import type { MovieMode } from "@/lib/types";
import { saveMovies } from "@/store/movies";
import { useSettings } from "@/store/settings";
import { openVideo, useVideos } from "@/store/videos";
import { noteFor } from "./note-text";
import { Note, PracticeFrame } from "./PracticeFrame";
import { ShortcutBar } from "./ShortcutBar";
import { StagePanel } from "./StagePanel";
import { TextBox } from "./TextBox";
import { WordSlots, type FieldHandle } from "./WordSlots";

/** "ready" has the Start button, or asks for the movie file. */
type Stage = "ready" | "running" | "paused";

/** How long the right line stays green. */
const GREEN_MS = 500;

export interface MovieRunnerProps {
  title: string;
  movie: Movie;
  /** The lines of this round. */
  place: Part;
  mode: MovieMode;
  /** Results and time from before, when a part goes on. */
  startResults: readonly ItemResult[];
  startMs: number;
  /** After "Next part", so the movie goes on by itself. */
  autoStart: boolean;
  onRestart: () => void;
  /** After every line. `ms` is the time since the last call. The answer is false when it was not saved. */
  onAnswer: (answer: { result: ItemResult; ms: number; results: ItemResult[]; totalMs: number }) => boolean;
  onFinish: (round: { results: ItemResult[]; totalMs: number }) => void;
}

/**
 * The practice screen for a movie. The rules for the answers are the same as in a lesson.
 * The movie plays to the end of the first line that is not finished, and waits there.
 */
export function MovieRunner({
  title,
  movie,
  place,
  mode,
  startResults,
  startMs,
  autoStart,
  onRestart,
  onAnswer,
  onFinish,
}: MovieRunnerProps) {
  const file = useVideos(({ files }) => files[movie.id] ?? null);
  const sounds = useSettings((settings) => settings.sounds);
  const [stage, setStage] = useState<Stage>(autoStart && file ? "running" : "ready");
  const [steps] = useState(() => movieSteps(movie, place));
  const [state, setState] = useState(() => startPractice(mode, steps, startResults));
  /** The newest state, for keys that arrive before the next render. */
  const latest = useRef(state);
  const [focusedWord, setFocusedWord] = useState(0);
  const field = useRef<FieldHandle>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<MovieProblem | null>(null);
  const [unsaved, setUnsaved] = useState(false);

  /** The movie stood at the end of the line when the answer was right, so it waits until the green is over. */
  const [held, setHeld] = useState(false);
  /** The last line is finished, and the movie plays to its end. */
  const [leaving, setLeaving] = useState(false);
  /** Plays one line in a pause, to hear if the subtitles fit. */
  const [testing, setTesting] = useState(false);
  /** Where the movie was before the first test. */
  const beforeTest = useRef<number | null>(null);
  const [skip, setSkip] = useState<number | null>(null);
  /** The movie was already at this line, so it can be played again. */
  const [reached, setReached] = useState(false);

  const running = stage === "running";
  const time = useActiveTime(startMs, running && !state.finished);
  const countedMs = useRef(startMs);
  const step = currentStep(state);
  const rules = rulesFor(mode, true);
  const done = state.phase === "done";
  const outcome = done ? state.results.at(-1)!.outcome : null;
  const shown = outcome === "shown";
  const right = done && !shown;

  /** Not while a finished line is on the screen: there, Enter has another job. */
  const canSkip = running && skip !== null && (!done || leaving);

  const times = timesOf(movie, place);
  const line = times[state.index];

  const { video, ...player } = useMoviePlayer({
    file,
    startAt: state.index === 0 ? partStart(movie, place) : times[state.index - 1].end,
    going: testing || (running && !held),
    until: testing ? line.end : playUntil(times, { index: state.index, finished: right || leaving }),
    onFrame(now, stopped) {
      setReached(now >= line.start);
      setSkip(skipTo(times, now));
      if (!stopped) return;
      setTesting(false);
      if (leaving && running) send({ type: "next" });
    },
    onBlocked: () => setStage("ready"),
    onProblem(found) {
      setProblem(found);
      setStage("ready");
    },
  });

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
      if (result.outcome !== "shown") {
        if (sounds) playSuccess(combo(after.results));
        setHeld(player.isPaused());
      }
      const totalMs = time.read();
      setUnsaved(!onAnswer({ result, ms: totalMs - countedMs.current, results: after.results, totalMs }));
      countedMs.current = totalMs;
    } else if (after.mistakes > before.mistakes) {
      if (sounds) playWrong();
    }
  }

  /** To the next line. The part ends only when the movie is at the end of its last line. */
  function goOn() {
    setHeld(false);
    if (latest.current.index === steps.length - 1) setLeaving(true);
    else send({ type: "next" });
  }

  /** Enter: check, go on after a shown answer, or skip a long part without speech. */
  function onEnter() {
    const { phase, words, text, results } = latest.current;
    if (phase === "done" && !leaving && results.at(-1)!.outcome === "shown") return goOn();
    const empty = text.trim() === "" && words.every((word) => word.trim() === "");
    if (canSkip && (leaving || (phase !== "done" && empty))) return player.goTo(skip);
    send({ type: "check", now: performance.now() });
  }

  const hint = () => {
    send({ type: "hint", word: focusedWord });
    field.current?.focus();
  };
  const showAnswer = () => send({ type: "showAnswer" });
  const canReplay = reached && !right && !leaving;
  const replay = () => {
    if (canReplay) player.goTo(line.start);
  };

  function begin() {
    if (!file || problem === "broken") return picker.current?.click();
    if (movie.file === null || !isSameFile(movie.file, file)) {
      const { name, size } = file;
      setUnsaved(!saveMovies((now) => changeMovie(now, movie.id, { file: { name, size } })));
    }
    setProblem(null);
    setStage("running");
    // Some browsers allow it only here, and not a moment later.
    player.start();
  }

  function pause() {
    player.pause();
    setTesting(false);
    setStage("paused");
  }

  function goBackToWork() {
    const before = beforeTest.current;
    beforeTest.current = null;
    setTesting(false);
    // The test went over a part of the movie that the learner did not see yet.
    if (before !== null && before < line.start) player.goTo(before);
    setStage("running");
  }

  function test() {
    beforeTest.current ??= player.now();
    setTesting(true);
    player.goTo(line.start);
  }

  function move(ms: number) {
    setUnsaved(!saveMovies((now) => changeMovie(now, movie.id, { shift: movie.shift + ms })));
  }

  // The right line is green for a moment, and then the movie goes on without a key.
  const greenIsOver = useEffectEvent(goOn);
  const green = right && !leaving && running;
  useEffect(() => {
    if (!green) return;
    const timer = setTimeout(() => greenIsOver(), GREEN_MS);
    return () => clearTimeout(timer);
  }, [green]);

  // A hidden tab gets no frames, so nothing would stop the movie there.
  const onHide = useEffectEvent(() => {
    if (document.hidden && stage !== "ready") pause();
  });
  useEffect(() => {
    const listener = () => onHide();
    document.addEventListener("visibilitychange", listener);
    return () => document.removeEventListener("visibilitychange", listener);
  }, []);

  useEffect(() => {
    if (running) field.current?.focus();
  }, [running]);

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    const withModifier = event.ctrlKey || event.altKey || event.metaKey;
    const target = event.target as HTMLElement;
    const inText = target.closest("input, textarea") !== null;
    // Enter on a button or link already does something.
    const onControl = inText || target.closest("a, button, summary") !== null;
    if (event.key === "Escape" && !withModifier && stage !== "ready") {
      event.preventDefault();
      if (!event.repeat) (running ? pause : goBackToWork)();
      return;
    }
    if (!running) {
      if (event.key === "Enter" && !withModifier && !event.repeat && !onControl) {
        event.preventDefault();
        (stage === "ready" ? begin : goBackToWork)();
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
    if (withModifier || event.repeat || onControl) return;
    // The cursor was lost. The key still counts.
    if (event.key === "Enter") {
      event.preventDefault();
      onEnter();
    } else if (event.key.length === 1 && event.key !== " ") {
      field.current?.focus();
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const hinted = hintedWord(state);
  const hintLetters = hinted && hintText(hinted.word.text, hinted.level);
  const message = leaving
    ? "The movie plays to the end of this line."
    : shown
      ? "This is the answer. Enter: go on."
      : right
        ? "Right."
        : noteFor(state, rules.input);

  return (
    <PracticeFrame
      compact
      title={title}
      mode={mode}
      back={{ href: "/movies", label: "Movies" }}
      seconds={time.seconds}
      score={totalScore(state.results)}
      combo={done ? combo(state.results) : currentCombo(state)}
      count={steps.length}
      index={state.index}
      outcomes={state.results.map((result) => result.outcome)}
      onPause={running ? pause : null}
      footer={
        // In a pause it keeps its place, so the movie does not change its size.
        stage !== "ready" && (
          <div className={cx(!running && "invisible")}>
            <ShortcutBar
              actions={[
                {
                  shortcut: "replay",
                  label: "Play the line again",
                  disabled: !canReplay,
                  title: "The movie is not at this line yet.",
                  onPress: replay,
                },
                { shortcut: "hint", label: "Hint for this word", disabled: done, onPress: hint },
                { shortcut: "answer", label: "Show answer", disabled: done, onPress: showAnswer },
              ]}
              main={{ label: shown ? "Go on" : "Check", onPress: onEnter }}
            />
          </div>
        )
      }
    >
      {unsaved && (
        <p role="alert" className="pb-2 text-center text-sm text-bad">
          This browser could not save your last step. Its storage is full or turned off.
        </p>
      )}
      <FileInput
        ref={picker}
        label="Movie file"
        onFile={(chosen) => {
          setProblem(null);
          setStage("ready");
          openVideo(movie.id, chosen);
        }}
      />

      {stage === "ready" && (
        <div className="grid flex-1 place-items-center py-4">
          {!file || problem === "broken" ? (
            <StagePanel
              title={problem ? PROBLEMS.broken.title : MODE_INFO[mode].name}
              main={{ label: problem ? "Open another file" : "Open the movie file", onPress: begin }}
            >
              {problem ? (
                <MovieHelp problem={problem} />
              ) : movie.file ? (
                <p>
                  Open <b className="break-words font-semibold text-paper">{movie.file.name}</b> again. A browser forgets the
                  file when the page is closed or loaded again.
                </p>
              ) : (
                <p>Open the movie file on your computer. It stays there: nothing is sent.</p>
              )}
            </StagePanel>
          ) : (
            <StagePanel
              title={problem ? PROBLEMS[problem].title : MODE_INFO[mode].name}
              main={{
                label: problem ? "Play it like this" : startResults.length > 0 ? "Continue" : "Start",
                onPress: begin,
              }}
              other={
                problem
                  ? { label: "Open another file", onPress: () => picker.current?.click() }
                  : startResults.length > 0
                    ? { label: "Start this part again", onPress: onRestart }
                    : undefined
              }
            >
              {problem ? (
                <MovieHelp problem={problem} />
              ) : (
                <>
                  <p>{MOVIE_ABOUT[mode]}</p>
                  <p>
                    {state.results.length > 0
                      ? `You did ${state.results.length} of ${plural(steps.length, "line")} in this part.`
                      : `This part has ${plural(steps.length, "line")}. The movie stops after each one.`}
                  </p>
                  {!isSameFile(movie.file, file) && (
                    <p role="alert" className="text-crest">
                      This is not the file from the last time ({movie.file!.name}). Is it the right movie?
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-x-2 pt-2 text-sm">
                    <span className="min-w-0 break-all">{file.name}</span>
                    <SmallButton label="Open another file" onClick={() => picker.current?.click()}>
                      Open another file
                    </SmallButton>
                  </div>
                </>
              )}
            </StagePanel>
          )}
        </div>
      )}

      {/* The video is always here, because the file loads before the start. */}
      <div
        hidden={stage === "ready"}
        className="relative min-h-40 flex-1"
        // A click on the movie must not take the cursor out of the text.
        onMouseDown={(event) => event.preventDefault()}
      >
        <video
          ref={video}
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          aria-label={movie.title}
          className="absolute inset-0 h-full w-full object-contain"
        />
        {canSkip && (
          <div className="absolute bottom-2 right-0 animate-open">
            <Button shortcut="Enter" onMouseDown={(event) => event.preventDefault()} onClick={() => player.goTo(skip)}>
              Skip to the next line
            </Button>
          </div>
        )}
      </div>

      {stage !== "ready" && (
        <div className="flex min-h-36 shrink-0 flex-col justify-center pt-3 [--text-lesson:clamp(1.25rem,3.4dvh,2rem)]">
          {stage === "paused" && (
            <Paused shift={movie.shift} onMove={move} onTest={test} onContinue={goBackToWork} />
          )}
          {/* In a pause the line is only hidden, so the typed words stay. */}
          <div key={step.id} hidden={!running} className="animate-open">
            {rules.input === "words" ? (
              <WordSlots
                ref={field}
                answer={splitWords(step.english)}
                values={shown ? splitWords(step.english).map((word) => word.text) : state.words}
                marks={shown ? state.marks.map((mark) => mark || null) : state.marks}
                mistakes={state.mistakes}
                showWords={rules.prompt === "english"}
                letters={rules.firstLetters ? firstLetters(step.english) : null}
                hint={hintLetters ? { word: state.hint!.word, text: hintLetters } : null}
                onFocusWord={setFocusedWord}
                onType={(from, values) => {
                  if (sounds && !done) playKey();
                  send({ type: "typeWords", from, values, now: performance.now() });
                }}
                onCheck={onEnter}
              />
            ) : (
              <TextBox
                ref={field}
                label="What you hear"
                // The finished line has its capital letters and signs.
                value={done ? step.english : state.text}
                marks={right ? allRight(step.english) : shown ? null : state.textMarks}
                mistakes={state.mistakes}
                onType={(text) => {
                  if (sounds && !done) playKey();
                  send({ type: "typeText", text, now: performance.now() });
                }}
                onEnter={onEnter}
              />
            )}
            <Note key={`note-${state.mistakes}`} compact problem={state.phase === "fixing"}>
              {rules.input === "text" && hintLetters ? (
                <span className="font-lesson text-xl leading-none text-nib">{hintLetters}</span>
              ) : (
                message
              )}
            </Note>
          </div>
        </div>
      )}
      <p role="status" className="sr-only">
        {done
          ? `${shown ? "The answer" : "Correct"}: ${step.english} ${POINTS[outcome!]} points.`
          : state.phase === "fixing"
            ? message
            : hintLetters
              ? `Hint: ${hintLetters}`
              : ""}
      </p>
    </PracticeFrame>
  );
}

const allRight = (text: string): TextMarks => ({
  words: [{ start: 0, end: text.length, ok: true, extra: false }],
  gaps: [],
});

const PROBLEMS: Record<MovieProblem, { title: string; about: string }> = {
  broken: { title: "This file does not play", about: "The browser does not know this kind of movie file." },
  silent: { title: "There is no sound", about: "The browser cannot play the sound of this file, or the file has no sound." },
  blind: { title: "There is no picture", about: "The browser cannot show the picture of this file." },
};

function MovieHelp({ problem }: { problem: MovieProblem }) {
  return (
    <>
      <p className="pb-3">{PROBLEMS[problem].about}</p>
      <MovieCommands />
    </>
  );
}

const MOVES = [-1000, -100, 100, 1000];

/** The pause has the correction for subtitles that are too early or too late. */
function Paused({
  shift,
  onMove,
  onTest,
  onContinue,
}: {
  shift: number;
  onMove: (ms: number) => void;
  onTest: () => void;
  onContinue: () => void;
}) {
  const buttons = (moves: number[]) =>
    moves.map((ms) => (
      <Button key={ms} size="sm" label={`${shiftText(ms)}: move the subtitles`} onClick={() => onMove(ms)}>
        {shiftText(ms)}
      </Button>
    ));
  return (
    <section className="animate-open text-center">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">Paused</h2>
        <Button kind="main" shortcut="Enter" onClick={onContinue}>
          Continue
        </Button>
      </div>
      <div role="group" aria-label="Time of the subtitles" className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span className="mr-1 text-sm text-paper-soft">Subtitles</span>
        {buttons(MOVES.filter((ms) => ms < 0))}
        <output className="w-16 text-sm font-semibold tabular-nums">{shiftText(shift)}</output>
        {buttons(MOVES.filter((ms) => ms > 0))}
        <Button size="sm" onClick={onTest}>
          Play this line
        </Button>
      </div>
      <p className="mt-2 text-pretty text-sm text-paper-soft">
        Does the movie stop before the end of the line? Press +. Does it stop too late? Press −.
      </p>
    </section>
  );
}
