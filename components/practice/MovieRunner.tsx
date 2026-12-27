"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { FileInput } from "@/components/FileButton";
import { MovieCommands } from "@/components/MovieCommands";
import { useActiveTime } from "@/hooks/useActiveTime";
import { useMoviePlayer, type MovieProblem } from "@/hooks/useMoviePlayer";
import { firstLetters, hintText, splitWords, type TextMarks } from "@/lib/answer";
import { cx } from "@/lib/cx";
import { rulesFor } from "@/lib/modes";
import {
  changeMovie,
  isSameFile,
  movieEnd,
  movieSteps,
  placeOf,
  playUntil,
  roundName,
  shiftText,
  skipTo,
  timesOf,
  type Movie,
  type Round,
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
import { MovieStart, useRoundChoice } from "./MovieStart";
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

/** After a line. `ms` is the time since the line before. */
export interface LineAnswer {
  result: ItemResult;
  ms: number;
  results: ItemResult[];
  totalMs: number;
}

/** With fewer results than lines, the learner ended the round early. */
export interface FinishedRound {
  round: Round;
  results: ItemResult[];
  totalMs: number;
  /** Where the movie ends. */
  end: number;
}

export interface MovieRunnerProps {
  movie: Movie;
  mode: MovieMode;
  /** The round of the address. On the start screen, the learner can choose another one. */
  first: Round;
  /** A button on the results page started this round, so there is no start screen. */
  autoStart: boolean;
  /** These two answer false when the browser could not save it. */
  onStart: (round: Round) => boolean;
  onAnswer: (round: Round, answer: LineAnswer) => boolean;
  onFinish: (finished: FinishedRound) => void;
}

/**
 * The practice screen for a movie. The rules for the answers are the same as in a lesson.
 * The movie plays to the end of the first line that is not finished, and waits there.
 */
export function MovieRunner({ movie, mode, first, autoStart, onStart, onAnswer, onFinish }: MovieRunnerProps) {
  const file = useVideos(({ files }) => files[movie.id] ?? null);
  const sounds = useSettings((settings) => settings.sounds);
  const [stage, setStage] = useState<Stage>(autoStart && file ? "running" : "ready");
  /** False on the start screen. A problem with the file does not start the round again. */
  const [started, setStarted] = useState(autoStart);
  const [round, setRound] = useState(first);
  /** The length of the movie file, when it is open. */
  const [fileMs, setFileMs] = useState<number | null>(null);
  const choice = useRoundChoice(movie, mode, first, fileMs);
  const [state, setState] = useState(() => startPractice(mode, movieSteps(movie, first)));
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
  const time = useActiveTime(0, running && !state.finished);
  /** What is saved already: the time, and the number of lines. */
  const saved = useRef({ ms: 0, lines: 0 });
  const step = currentStep(state);
  const rules = rulesFor(mode, true);
  const done = state.phase === "done";
  const outcome = done ? state.results.at(-1)!.outcome : null;
  const shown = outcome === "shown";
  const right = done && !shown;

  /** Not while a finished line is on the screen: there, Enter has another job. */
  const canSkip = running && skip !== null && (!done || leaving);

  const times = timesOf(movie, round);
  const line = times[state.index];
  /** On the start screen: the round that starts next, and its finished lines. */
  const next = choice.round;
  const nextResults = choice.open?.results ?? [];

  const { video, ...player } = useMoviePlayer({
    file,
    startAt: started || !next ? placeOf(movie, round, state.index) : placeOf(movie, next, nextResults.length),
    going: testing || (running && !held),
    until: testing ? line.end : playUntil(times, { index: state.index, finished: right || leaving }),
    onFrame(now, stopped) {
      setReached(now >= line.start);
      setSkip(skipTo(times, now));
      if (!stopped) return;
      setTesting(false);
      if (leaving && running) send({ type: "next" });
    },
    onLength: setFileMs,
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
      finish(after.results);
      return;
    }
    if (after.results.length > before.results.length) {
      // An answer that was only shown is saved when the learner goes on.
      if (after.results.at(-1)!.outcome === "shown") return;
      if (sounds) playSuccess(combo(after.results));
      setHeld(player.isPaused());
      saveLast(after.results);
    } else if (after.mistakes > before.mistakes) {
      if (sounds) playWrong();
    }
  }

  function saveLast(results: ItemResult[]) {
    if (results.length === saved.current.lines) return;
    const totalMs = time.read();
    setUnsaved(!onAnswer(round, { result: results.at(-1)!, ms: totalMs - saved.current.ms, results, totalMs }));
    saved.current = { ms: totalMs, lines: results.length };
  }

  function finish(results: ItemResult[]) {
    if (sounds) playFinish();
    onFinish({ round, results, totalMs: time.read(), end: movieEnd(movie, fileMs) });
  }

  /** In a pause: the results of the lines that are done. */
  function finishHere() {
    const { results } = latest.current;
    saveLast(results);
    finish(results);
  }

  /** To the next line. The round ends only when the movie is at the end of its last line. */
  function goOn() {
    setHeld(false);
    saveLast(latest.current.results);
    if (latest.current.index === latest.current.steps.length - 1) setLeaving(true);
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

  /** A new round, or an open one with its results. */
  function enter(chosen: Round, results: readonly ItemResult[], ms: number) {
    const fresh = startPractice(mode, movieSteps(movie, chosen), results);
    latest.current = fresh;
    setState(fresh);
    setRound(chosen);
    setStarted(true);
    time.reset(ms);
    saved.current = { ms, lines: results.length };
    const place = placeOf(movie, chosen, results.length);
    // Without a jump, the movie can start in the same moment as the key. Some browsers want that.
    if (Math.abs(player.now() - place) > 20) player.goTo(place);
  }

  function begin(again = false) {
    if (!file || problem === "broken") return picker.current?.click();
    let isSaved = true;
    if (!started) {
      // The learner saw the problem with the file, and now comes the start screen.
      if (problem) return setProblem(null);
      if (!next) return;
      const goesOn = choice.open !== null && !again;
      enter(next, goesOn ? nextResults : [], goesOn ? choice.open!.ms : 0);
      if (!goesOn) isSaved = onStart(next);
    }
    if (movie.file === null || !isSameFile(movie.file, file)) {
      const { name, size } = file;
      isSaved = saveMovies((now) => changeMovie(now, movie.id, { file: { name, size } })) && isSaved;
    }
    setUnsaved(!isSaved);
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
    // Enter on a button or link already does something. On a chosen radio button it does nothing.
    const onControl = inText || target.closest("a, button:not([role=radio]), summary") !== null;
    if (event.key === "Escape" && !withModifier && stage !== "ready") {
      event.preventDefault();
      if (!event.repeat) (running ? pause : goBackToWork)();
      return;
    }
    if (!running) {
      if (event.key === "Enter" && !withModifier && !event.repeat && !onControl) {
        event.preventDefault();
        if (stage === "ready") begin();
        else goBackToWork();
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

  const starting = stage === "ready" && !started && !problem;
  const shownRound = (starting && next) || round;
  const name = roundName(movie, starting && !next ? { ...choice, part: null } : shownRound);
  const results = starting ? nextResults : state.results;
  return (
    <PracticeFrame
      compact
      title={`${movie.title}, ${name}`}
      mode={mode}
      back={{ href: "/movies", label: "Movies" }}
      seconds={time.seconds}
      score={totalScore(results)}
      combo={starting || done ? combo(results) : currentCombo(state)}
      count={shownRound.to - shownRound.from}
      index={starting ? results.length : state.index}
      outcomes={results.map((result) => result.outcome)}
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

      {stage === "ready" && !starting && (
        <div className="grid flex-1 place-items-center py-4">
          <StagePanel
            title={problem ? PROBLEMS[problem].title : "The movie waits"}
            main={{ label: problem === "broken" ? "Open another file" : problem ? "Play it like this" : "Start", onPress: () => begin() }}
            other={
              problem && problem !== "broken"
                ? { label: "Open another file", onPress: () => picker.current?.click() }
                : undefined
            }
          >
            {problem ? <MovieHelp problem={problem} /> : <p>Your browser wants a key or a click before it plays sound.</p>}
          </StagePanel>
        </div>
      )}

      {/* The video is always here, because the file loads before the start. */}
      <div
        hidden={stage === "ready" && !(starting && file)}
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

      {starting && (
        <div className={cx("flex shrink-0 flex-col justify-center", !file && "flex-1")}>
          <MovieStart
            movie={movie}
            mode={mode}
            file={file}
            choice={choice}
            onBegin={() => begin()}
            onAgain={() => begin(true)}
            onOpenFile={() => picker.current?.click()}
            onShow={(ms) => player.goTo(ms)}
          />
        </div>
      )}

      {stage !== "ready" && (
        <div className="flex min-h-36 shrink-0 flex-col justify-center pt-3 [--text-lesson:clamp(1.25rem,3.4dvh,2rem)]">
          {stage === "paused" && (
            <Paused
              shift={movie.shift}
              onMove={move}
              onTest={test}
              onContinue={goBackToWork}
              onFinish={state.results.length > 0 ? finishHere : null}
            />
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
  onFinish,
}: {
  shift: number;
  onMove: (ms: number) => void;
  onTest: () => void;
  onContinue: () => void;
  /** null while no line is finished. */
  onFinish: (() => void) | null;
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
        {onFinish && <Button onClick={onFinish}>Finish here</Button>}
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
