"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { FileInput } from "@/components/FileButton";
import { MovieCommands } from "@/components/MovieCommands";
import { useActiveTime } from "@/hooks/useActiveTime";
import { useBriefly } from "@/hooks/useBriefly";
import { useMoviePlayer, type MovieProblem } from "@/hooks/useMoviePlayer";
import { isTouch } from "@/hooks/useTouch";
import { firstLetters, hintText, splitWords } from "@/lib/answer";
import { cx } from "@/lib/cx";
import { MODE_INFO, rulesFor } from "@/lib/modes";
import {
  changeMovie,
  isSameFile,
  jumpTo,
  lineAt,
  movieSteps,
  placeOf,
  playUntil,
  roundFrom,
  roundName,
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
import { changeVolume } from "@/lib/volume";
import { saveMovies } from "@/store/movies";
import { useSettings } from "@/store/settings";
import { openVideo, useVideos } from "@/store/videos";
import { useVolume } from "@/store/volume";
import { MovieStart, OtherFile, useRoundChoice, type MovieStartProps } from "./MovieStart";
import { noteFor } from "./note-text";
import { PhoneButtons } from "./phone/PhoneButtons";
import { PhoneFrame } from "./phone/PhoneFrame";
import { PhoneLine, type PhoneField } from "./phone/PhoneLine";
import { MovieControls, MovieScreen } from "./phone/PhoneMovie";
import { PhoneMovieStart } from "./phone/PhoneMovieStart";
import { PauseFacts, PhonePanel } from "./phone/PhonePanel";
import { HintLetters, PhoneMessage } from "./phone/PhoneStage";
import { WatchOverMovie, WatchPanel } from "./phone/PhoneWatch";
import { JUMP_SECONDS, PlayerBar, WatchKeys } from "./PlayerBar";
import { Note, PracticeFrame } from "./PracticeFrame";
import { ShortcutBar } from "./ShortcutBar";
import { StagePanel } from "./StagePanel";
import { SubtitleTime } from "./SubtitleTime";
import { allRight, TextBox } from "./TextBox";
import { WordSlots, type FieldHandle } from "./WordSlots";

/** "ready" has the Start button, or asks for the movie file. */
type Stage = "ready" | "running" | "paused";

/** How long the right line stays green. */
const GREEN_MS = 500;
/** Quick presses of a key for 10 seconds are added together before a new round starts. */
const MORE_KEYS_MS = 500;
const MESSAGE_MS = 4000;
const VOLUME_STEP = 10;
/** On a phone, a tap on the movie shows its controls for this time. */
const CONTROLS_MS = 3000;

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
 * The screen for a movie. In Practise, the rules for the answers are the same as in a lesson:
 * the movie plays to the end of the first line that is not finished, and waits there. In Watch,
 * the same video plays like in a normal player, and nothing counts.
 */
export function MovieRunner({ movie, mode, first, autoStart, onStart, onAnswer, onFinish }: MovieRunnerProps) {
  const file = useVideos(({ files }) => files[movie.id] ?? null);
  const sounds = useSettings((settings) => settings.sounds);
  /** Fingers get another screen. The movie, the rules and the saving are the same. */
  const [phone] = useState(isTouch);
  const phoneField = useRef<PhoneField>(null);
  const controls = useBriefly(CONTROLS_MS);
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

  const [watching, setWatching] = useState(false);
  /** Only in Watch: does the learner want it to play? */
  const [playing, setPlaying] = useState(false);
  const [subtitles, setSubtitles] = useState(false);
  const [subtitle, setSubtitle] = useState("");
  const screen = useRef<HTMLDivElement>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const volume = useVolume();
  /** For the bar: where the movie is, and if it moves. */
  const [now, setNow] = useState(0);
  const [moving, setMoving] = useState(false);
  /** Where the keys for 10 seconds go, while more of them can come. The ref is for keys that arrive before the next render. */
  const [target, setTarget] = useState<number | null>(null);
  const newestTarget = useRef<number | null>(null);
  /** A short message over the movie. */
  const [said, setSaid] = useState<string | null>(null);

  const running = stage === "running";
  const typing = running && !watching;
  const time = useActiveTime(0, typing && !state.finished);
  /** What is saved already: the time, and the number of lines. */
  const saved = useRef({ ms: 0, lines: 0 });
  const step = currentStep(state);
  const rules = rulesFor(mode, true);
  const done = state.phase === "done";
  const outcome = done ? state.results.at(-1)!.outcome : null;
  const shown = outcome === "shown";
  const right = done && !shown;

  /** Not while a finished line is on the screen: there, Enter has another job. */
  const canSkip = typing && skip !== null && (!done || leaving);

  const times = timesOf(movie, round);
  const line = times[state.index];
  /** On the start screen: the round that starts next, and its finished lines. */
  const next = choice.round;
  const nextResults = choice.open?.results ?? [];
  const { end } = choice;

  const { video, ...player } = useMoviePlayer({
    file,
    startAt: started || !next ? placeOf(movie, round, state.index) : placeOf(movie, next, nextResults.length),
    going: testing || (watching ? running && playing : running && !held && target === null),
    until: watching
      ? Infinity
      : testing
        ? line.end
        : playUntil(times, { index: state.index, finished: right || leaving }),
    volume,
    onFrame(at, stopped) {
      // Four times in a second is enough for the bar.
      setNow(Math.floor(at / 250) * 250);
      setMoving(!player.isPaused());
      if (watching) {
        setSubtitle(subtitles ? lineAt(movie.lines, movie.shift, at) : "");
        if (stopped) setPlaying(false);
        return;
      }
      setReached(at >= line.start);
      setSkip(skipTo(times, at));
      if (!stopped) return;
      setTesting(false);
      if (leaving && running) send({ type: "next" });
    },
    onLength: setFileMs,
    onBlocked() {
      if (watching) setPlaying(false);
      else setStage("ready");
    },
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
    onFinish({ round, results, totalMs: time.read(), end });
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
    setTesting(false);
    beforeTest.current = null;
    goNear(placeOf(movie, chosen, results.length));
  }

  /** Without a jump, the movie can start in the same moment as the key. Some browsers want that. */
  function goNear(place: number) {
    if (Math.abs(player.now() - place) <= 20) return;
    player.goTo(place);
    setNow(place);
  }

  function startNew(chosen: Round) {
    enter(chosen, [], 0);
    setUnsaved(!onStart(chosen));
  }

  /** The answer is false when the browser could not save it. */
  function rememberFile({ name, size }: File): boolean {
    if (movie.file !== null && isSameFile(movie.file, { name, size })) return true;
    return saveMovies((movies) => changeMovie(movies, movie.id, { file: { name, size } }));
  }

  function wait(ms: number | null) {
    newestTarget.current = ms;
    setTarget(ms);
  }

  const goesTo = (ms: number) => jumpTo(movie, round, { done: saved.current.lines, ms, end });

  /** To another time, after a click, a drag or a key. */
  function jump(to: number) {
    const ms = Math.min(end, Math.max(0, to));
    wait(null);
    // In the green moment, the line is finished already.
    if (!watching && right && !leaving) goOn();
    const result = watching ? ({ kind: "stay" } as const) : goesTo(ms);
    if (result.kind === "nothing") return setSaid("Nobody speaks after this time, so you stay here.");
    if (result.kind === "round") return startNew(result.round);
    setTesting(false);
    beforeTest.current = null;
    player.goTo(ms);
    setNow(ms);
  }

  /** Many quick presses are one long jump, so they do not start many rounds. */
  function jumpBy(seconds: number) {
    const from = newestTarget.current ?? player.now();
    const ms = Math.min(end, Math.max(0, from + seconds * 1000));
    if (watching || goesTo(ms).kind === "stay") jump(ms);
    else wait(ms);
  }

  /** From Practise, or from the start screen. */
  function watch() {
    if (!file) return;
    phoneField.current?.blur();
    if (stage === "ready" && !problem) {
      setUnsaved(!rememberFile(file));
      goNear(next ? placeOf(movie, next, nextResults.length) : choice.start);
    }
    wait(null);
    setTesting(false);
    beforeTest.current = null;
    setWatching(true);
    setPlaying(true);
    setStage("running");
    controls.show();
    player.start();
  }

  /** From Watch. The rules are the same as for "Start at". */
  function practiseFromHere() {
    const chosen = roundFrom(movie, started ? round : (next ?? first), player.now(), end);
    if (!chosen) return setSaid("Nobody speaks after this time. Go back in the movie to practise.");
    if (document.fullscreenElement) void document.exitFullscreen();
    phoneField.current?.focus();
    controls.hide();
    setWatching(false);
    setPlaying(false);
    setSubtitles(false);
    startNew(chosen);
    player.start();
  }

  function pressPlay() {
    if (!watching) {
      if (!running) goBackToWork();
      else if (moving) pause();
      // The movie waits at the end of the line, and it never plays past it.
      else replay();
      return;
    }
    if (!playing) {
      // At its end, the movie starts again.
      if (player.now() >= end - 50) player.goTo(0);
      player.start();
    }
    setPlaying(!playing);
  }

  function pressFullScreen() {
    if (!CAN_FILL_SCREEN) return;
    if (document.fullscreenElement) return void document.exitFullscreen();
    const box = phone ? document.documentElement : screen.current;
    box?.requestFullscreen().then(phone ? turnScreen : undefined, () => setSaid("This browser does not allow full screen here."));
  }

  function begin(again = false) {
    if (!file || problem === "broken") return picker.current?.click();
    if (watching) {
      setProblem(null);
      return watch();
    }
    let isSaved = true;
    if (!started) {
      // The learner saw the problem with the file, and now comes the start screen.
      if (problem) return setProblem(null);
      if (!next) return;
      const goesOn = choice.open !== null && !again;
      enter(next, goesOn ? nextResults : [], goesOn ? choice.open!.ms : 0);
      if (!goesOn) isSaved = onStart(next);
    }
    setUnsaved(!(rememberFile(file) && isSaved));
    setProblem(null);
    setStage("running");
    // Some browsers allow these two only here, and not a moment later.
    phoneField.current?.focus();
    player.start();
  }

  function pause() {
    phoneField.current?.blur();
    controls.hide();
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
    phoneField.current?.focus();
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
  const green = right && !leaving && typing;
  useEffect(() => {
    if (!green) return;
    const timer = setTimeout(() => greenIsOver(), GREEN_MS);
    return () => clearTimeout(timer);
  }, [green]);

  // A hidden tab gets no frames, so nothing would stop the movie there.
  const onHide = useEffectEvent(() => {
    if (!document.hidden || stage === "ready") return;
    if (!watching) return pause();
    setPlaying(false);
    player.pause();
  });
  useEffect(() => {
    const listener = () => onHide();
    document.addEventListener("visibilitychange", listener);
    return () => document.removeEventListener("visibilitychange", listener);
  }, []);

  const onFullScreen = useEffectEvent(() => {
    const isFull = document.fullscreenElement !== null;
    setFullScreen(isFull);
    // Leaving full screen takes the cursor out of the text.
    if (!isFull && typing) (phoneField.current ?? field.current)?.focus();
  });
  useEffect(() => {
    const listener = () => onFullScreen();
    document.addEventListener("fullscreenchange", listener);
    return () => document.removeEventListener("fullscreenchange", listener);
  }, []);

  useEffect(() => {
    if (typing) (phoneField.current ?? field.current)?.focus();
  }, [typing]);

  // No other key came, so the movie goes there now.
  const lastKeyCame = useEffectEvent(jump);
  useEffect(() => {
    if (target === null) return;
    const timer = setTimeout(() => lastKeyCame(target), MORE_KEYS_MS);
    return () => clearTimeout(timer);
  }, [target]);

  useEffect(() => {
    if (said === null) return;
    const timer = setTimeout(() => setSaid(null), MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [said]);

  /** In Watch nothing is typed, so single keys can do something. */
  function onWatchKey(event: KeyboardEvent, onControl: boolean) {
    // With a Russian or Uzbek layout, the place of the key counts.
    const key = /^Key[A-Z]$/.test(event.code) && !/^[a-z]$/i.test(event.key) ? event.code.at(-1)! : event.key;
    const again: Record<string, () => void> = {
      ArrowLeft: () => jumpBy(-JUMP_SECONDS),
      ArrowRight: () => jumpBy(JUMP_SECONDS),
      ArrowUp: () => useVolume.setState(changeVolume(useVolume.getState(), VOLUME_STEP)),
      ArrowDown: () => useVolume.setState(changeVolume(useVolume.getState(), -VOLUME_STEP)),
    };
    const once: Record<string, () => void> = {
      " ": pressPlay,
      Enter: practiseFromHere,
      m: () => useVolume.setState(({ muted }) => ({ muted: !muted })),
      f: pressFullScreen,
      c: () => setSubtitles(!subtitles),
    };
    // A button or the volume with the focus uses these keys itself.
    if (onControl && (key === " " || key === "Enter" || (key in again && (event.target as HTMLElement).tagName === "INPUT"))) return;
    const action = again[key] ?? once[key.length === 1 ? key.toLowerCase() : key];
    if (!action) return;
    event.preventDefault();
    if (key in again || !event.repeat) action();
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    const withModifier = event.ctrlKey || event.altKey || event.metaKey;
    const target = event.target as HTMLElement;
    const inText = target.closest("input, textarea") !== null;
    // Enter on a button or link already does something. On a chosen radio button it does nothing.
    const onControl = inText || target.closest("a, button:not([role=radio]), summary") !== null;
    if (watching && running) {
      if (!withModifier) onWatchKey(event, onControl);
      return;
    }
    if (event.key === "Enter" && event.ctrlKey && !event.shiftKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat && !problem) watch();
      return;
    }
    if ((event.key === "PageUp" || event.key === "PageDown") && !withModifier && stage !== "ready") {
      event.preventDefault();
      jumpBy(event.key === "PageUp" ? -JUMP_SECONDS : JUMP_SECONDS);
      return;
    }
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
      (phoneField.current ?? field.current)?.focus();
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
      ? phone
        ? "This is the answer."
        : "This is the answer. Enter: go on."
      : right
        ? phone
          ? ""
          : "Right."
        : noteFor(state, rules.input, phone);

  const starting = stage === "ready" && !started && !problem;
  const shownRound = (starting && next) || round;
  const name = roundName(movie, starting && !next ? { ...choice, part: null } : shownRound);
  const title = watching ? movie.title : `${movie.title}, ${name}`;
  const results = starting ? nextResults : state.results;
  const comboNow = starting || done ? combo(results) : currentCombo(state);
  const progress = {
    back: { href: "/movies", label: "Movies" },
    count: shownRound.to - shownRound.from,
    index: starting ? results.length : state.index,
    outcomes: results.map((result) => result.outcome),
  };
  const fileInput = (
    <FileInput
      ref={picker}
      label="Movie file"
      onFile={(chosen) => {
        setProblem(null);
        setStage("ready");
        setWatching(false);
        openVideo(movie.id, chosen);
      }}
    />
  );
  const start: MovieStartProps = {
    movie,
    mode,
    file,
    choice,
    onBegin: () => begin(),
    onWatch: watch,
    onAgain: () => begin(true),
    onOpenFile: () => picker.current?.click(),
    onShow: phone ? player.show : player.goTo,
  };
  /** It was another file, or the browser wants a click or a key before it plays sound. */
  const stop = {
    title: problem ? PROBLEMS[problem].title : "The movie is ready",
    main: { label: problem === "broken" ? "Open another file" : problem ? "Play it like this" : "Continue", onPress: () => begin() },
    other: problem && problem !== "broken" ? { label: "Open another file", onPress: () => picker.current?.click() } : undefined,
    about: (
      <>
        {problem ? (
          <MovieHelp problem={problem} />
        ) : (
          <p>{phone ? "Tap Continue, and the movie goes on." : "Press Enter, and the movie goes on."}</p>
        )}
        {!problem && file && <OtherFile movie={movie} file={file} />}
      </>
    ),
  };
  /** For every kind of player: the bar of a computer, and the controls of a phone. */
  const playerProps = {
    playing: watching ? playing : moving,
    now: target ?? now,
    end,
    finished: choice.finished,
    subtitles,
    fullScreen,
    onPlay: pressPlay,
    onJumpBy: jumpBy,
    onJumpTo: jump,
    onSubtitles: () => setSubtitles(!subtitles),
    onFullScreen: CAN_FILL_SCREEN ? pressFullScreen : null,
  };
  const status = (
    <p role="status" className="sr-only">
      {done
        ? `${shown ? "The answer" : "Correct"}: ${step.english} ${POINTS[outcome!]} points.`
        : state.phase === "fixing"
          ? message
          : hintLetters
            ? `Hint: ${hintLetters}`
            : ""}
    </p>
  );

  if (phone) {
    const answer = splitWords(step.english);
    const empty = state.text.trim() === "" && state.words.every((word) => word.trim() === "");
    const skips = canSkip && (leaving || (!done && empty));
    const fullName = `${title}, ${MODE_INFO[mode].name}`;
    const muted = volume.muted || volume.volume === 0;
    const watchProps = {
      ...playerProps,
      muted,
      // There is no volume here, so the sound comes back also when a keyboard made it silent.
      onMute: () => useVolume.setState(muted ? { muted: false, volume: volume.volume || 100 } : { muted: true }),
      onPractise: practiseFromHere,
    };
    return (
      <>
        {fileInput}
        <PhoneFrame
          {...progress}
          title={fullName}
          heading={starting || watching ? movie.title : undefined}
          combo={comboNow}
          onPause={typing ? pause : null}
          movie
          beside={file !== null && (starting || stage !== "ready")}
          watching={watching && running}
          // While the movie stands, the controls stay.
          quiet={playing && !controls.shown}
          panel={
            starting ? (
              <PhoneMovieStart {...start} />
            ) : stage === "ready" ? (
              <PhonePanel title={stop.title} main={stop.main} others={stop.other && [stop.other]}>
                {stop.about}
              </PhonePanel>
            ) : stage === "paused" ? (
              <PhonePanel
                title="Paused"
                main={{ label: "Continue", onPress: goBackToWork }}
                others={state.results.length > 0 ? [{ label: "Finish here", onPress: finishHere }] : []}
              >
                <PauseFacts name={fullName} seconds={time.seconds} score={totalScore(results)} combo={comboNow} />
                <SubtitleTime shift={movie.shift} onMove={move} onTest={test} />
                {unsaved && <p className="text-sm text-bad">{UNSAVED}</p>}
              </PhonePanel>
            ) : watching ? (
              <WatchPanel {...watchProps} />
            ) : null
          }
          stage={
            <MovieScreen
              video={video}
              title={movie.title}
              onTap={!running ? null : controls.shown ? controls.hide : controls.show}
              onPlay={watching ? pressPlay : undefined}
              onDoubleTap={(side) => {
                jumpBy(side * JUMP_SECONDS);
                controls.show();
              }}
              said={said}
            >
              {typing && controls.shown && <MovieControls {...playerProps} onWatch={watch} touch={controls.touch} />}
              {watching && running && (
                <WatchOverMovie
                  {...watchProps}
                  shown={controls.shown || !playing}
                  subtitle={subtitles ? subtitle : ""}
                  touch={controls.touch}
                />
              )}
            </MovieScreen>
          }
          message={
            controls.shown ? null : hintLetters ? (
              <PhoneMessage>
                <HintLetters>{hintLetters}</HintLetters>
              </PhoneMessage>
            ) : (
              <PhoneMessage key={state.mistakes} problem={!done && (state.phase === "fixing" || unsaved)}>
                {message || (unsaved && UNSAVED)}
              </PhoneMessage>
            )
          }
          line={
            <PhoneLine
              ref={phoneField}
              label={rules.input === "words" ? "Your words" : "What you hear"}
              step={`${round.from} ${step.id}`}
              mistakes={state.mistakes}
              visible={typing}
              closed={done}
              onEnter={onEnter}
              line={
                rules.input === "words"
                  ? {
                      kind: "words",
                      answer,
                      values: shown ? answer.map((word) => word.text) : state.words,
                      marks: shown ? state.marks.map((mark) => mark || null) : state.marks,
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
                      // The finished line has its capital letters and signs.
                      value: done ? step.english : state.text,
                      marks: right ? allRight(step.english) : shown ? null : state.textMarks,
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
                { label: "Again", about: "Play the line again", again: true, disabled: !canReplay, onPress: replay },
                { label: "Hint", about: "Hint for this word", disabled: done, onPress: hint },
                { label: "Answer", about: "Show answer", disabled: done, onPress: showAnswer },
              ]}
              main={
                skips
                  ? { label: "Skip", about: "Skip to the next line", onPress: onEnter }
                  : { label: shown && !leaving ? "Go on" : "Check", disabled: leaving, onPress: onEnter }
              }
            />
          }
        />
        {status}
      </>
    );
  }

  return (
    <PracticeFrame
      compact
      {...progress}
      onlyTitle={watching}
      title={title}
      mode={mode}
      seconds={time.seconds}
      score={watching ? undefined : totalScore(results)}
      combo={watching ? undefined : comboNow}
      onPause={watching ? undefined : running ? pause : null}
      footer={
        // In a pause it keeps its place, so the movie does not change its size.
        stage !== "ready" &&
        !watching && (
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
          {UNSAVED}
        </p>
      )}
      {fileInput}

      {stage === "ready" && !starting && (
        <div className="grid flex-1 place-items-center py-4">
          <StagePanel title={stop.title} main={stop.main} other={stop.other}>
            {stop.about}
          </StagePanel>
        </div>
      )}

      {/* The video is always here, because the file loads before the start. */}
      <div
        ref={screen}
        hidden={stage === "ready" && !(starting && file)}
        className="flex min-h-56 flex-1 flex-col bg-ink [&:fullscreen]:px-6 [&:fullscreen]:pb-3 [&[hidden]]:hidden"
      >
        <div
          className="relative min-h-0 flex-1"
          // A click on the movie must not take the cursor out of the text.
          onMouseDown={(event) => event.preventDefault()}
          onClick={watching ? pressPlay : undefined}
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
          {watching && subtitles && subtitle && (
            <p className="pointer-events-none absolute inset-x-4 bottom-3 text-center">
              <span className="box-decoration-clone rounded bg-ink/85 px-3 py-1 font-lesson text-[clamp(1.25rem,3.4dvh,2.25rem)] leading-normal">
                {subtitle}
              </span>
            </p>
          )}
          <p role="status" className="pointer-events-none absolute inset-x-4 top-3 text-center">
            {said && <span className="animate-open rounded-lg bg-ink-high px-4 py-2 font-medium">{said}</span>}
          </p>
        </div>
        {stage !== "ready" && (
          <PlayerBar
            {...playerProps}
            watching={watching}
            volume={volume}
            onVolume={(chosen) => useVolume.setState(chosen)}
            onChange={watching ? practiseFromHere : watch}
            onDone={() => field.current?.focus()}
          />
        )}
      </div>
      {watching && running && <WatchKeys />}

      {starting && (
        <div className={cx("flex shrink-0 flex-col justify-center", !file && "flex-1")}>
          <MovieStart {...start} />
        </div>
      )}

      {stage !== "ready" && !watching && (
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
      {status}
    </PracticeFrame>
  );
}

/** An iPhone can show only a movie alone in full screen, and not a page. */
const CAN_FILL_SCREEN = typeof document !== "undefined" && "requestFullscreen" in document.documentElement;

/** A movie is wide, so in full screen the phone lies on its side. Not every browser can turn the screen. */
function turnScreen() {
  const { orientation } = window.screen as { orientation?: { lock?: (to: string) => Promise<void> } };
  orientation?.lock?.("landscape").catch(() => {});
}

const UNSAVED = "This browser could not save your last step. Its storage is full or turned off.";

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

/** The pause, in the place of the line. */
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
  return (
    <section className="animate-open text-center">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">Paused</h2>
        <Button kind="main" shortcut="Enter" onClick={onContinue}>
          Continue
        </Button>
        {onFinish && <Button onClick={onFinish}>Finish here</Button>}
      </div>
      <SubtitleTime shift={shift} onMove={onMove} onTest={onTest} />
    </section>
  );
}
