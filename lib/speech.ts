/** Speech with the browser's Web Speech API. Client side only. */

export interface VoiceLike {
  name: string;
  lang: string;
  voiceURI: string;
}

/**
 * English voices, best first. On Linux the speech engine adds about a hundred
 * effects to every accent ("English (America)+Robosoft"), so those are left out.
 */
export function englishVoices<V extends VoiceLike>(voices: readonly V[]): V[] {
  return voices
    .filter((voice) => /^en([-_]|$)/i.test(voice.lang))
    .filter((voice) => !voice.name.includes("+") && !/shavian/i.test(voice.name))
    .sort((a, b) => quality(b) - quality(a) || a.name.localeCompare(b.name));
}

function quality(voice: VoiceLike): number {
  let points = 0;
  if (/natural|neural|premium|enhanced|siri/i.test(voice.name)) points += 8;
  if (/^google/i.test(voice.name)) points += 4;
  // British first, because the lessons show British pronunciation.
  if (/^en[-_]GB$/i.test(voice.lang)) points += 3;
  else if (/^en[-_](GB|US)/i.test(voice.lang)) points += 2;
  return points;
}

/** The chosen voice, or the best one when it is not in this browser. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], uri: string | null): V | null {
  return voices.find((voice) => voice.voiceURI === uri) ?? voices[0] ?? null;
}

export interface VoiceState {
  /** "loading" while the browser is still looking for voices. */
  status: "loading" | "ready" | "none";
  voices: SpeechSynthesisVoice[];
}

export const LOADING_VOICES: VoiceState = { status: "loading", voices: [] };
let voiceState = LOADING_VOICES;
const listeners = new Set<() => void>();
let watching = false;

function setVoiceState(next: VoiceState) {
  voiceState = next;
  listeners.forEach((listener) => listener());
}

function watchVoices() {
  if (watching) return;
  watching = true;
  if (!("speechSynthesis" in window)) {
    setVoiceState({ status: "none", voices: [] });
    return;
  }
  const refresh = () => {
    const voices = englishVoices(window.speechSynthesis.getVoices());
    if (voices.length > 0) setVoiceState({ status: "ready", voices });
    else if (voiceState.status === "ready") setVoiceState({ status: "none", voices: [] });
  };
  window.speechSynthesis.onvoiceschanged = refresh;
  refresh();
  // Browsers do not say "there are no voices", so stop waiting at some point.
  setTimeout(() => {
    if (voiceState.status === "loading") setVoiceState({ status: "none", voices: [] });
  }, 2500);
}

export function subscribeToVoices(listener: () => void): () => void {
  listeners.add(listener);
  watchVoices();
  return () => listeners.delete(listener);
}

export const getVoiceState = () => voiceState;

/** The time between two readings of one step. */
const PAUSE_MS = 1000;
/** Some browsers drop a text that is spoken right after cancel(). */
const REST_MS = 60;

export interface Reading {
  /** Which reading this is, from 1. */
  number: number;
  of: number;
  /** False in the pause between two readings, and after the last one. */
  speaking: boolean;
}

/** Goes up with every speak and stop, so events of an old text can be ignored. */
let run = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let cancelledAt = -REST_MS;
/** Chrome can forget an utterance (and its events) when nothing points to it. */
let current: SpeechSynthesisUtterance | null = null;

/** Reads a text a few times. It always stops the text before it, so two never overlap. */
export function speak(
  text: string,
  options: {
    voice: SpeechSynthesisVoice;
    rate: number;
    times: number;
    onReading: (reading: Reading) => void;
    onFail: () => void;
  },
): void {
  stopSpeaking();
  const id = run;
  const { voice, rate, times, onReading, onFail } = options;

  const read = (number: number) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    utterance.onend = () => {
      if (id !== run) return;
      onReading({ number, of: times, speaking: false });
      if (number < times) timer = setTimeout(() => read(number + 1), PAUSE_MS);
    };
    utterance.onerror = () => {
      if (id !== run) return;
      stopSpeaking();
      onFail();
    };
    current = utterance;
    onReading({ number, of: times, speaking: true });
    window.speechSynthesis.speak(utterance);
  };

  const rest = cancelledAt + REST_MS - performance.now();
  if (rest > 0) timer = setTimeout(() => read(1), rest);
  else read(1);
}

export function stopSpeaking(): void {
  run += 1;
  clearTimeout(timer);
  if (!current) return;
  current = null;
  cancelledAt = performance.now();
  window.speechSynthesis.cancel();
}
