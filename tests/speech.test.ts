import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { englishVoices, pickVoice, speak, stopSpeaking, type Reading } from "@/lib/speech";

const voice = (name: string, lang: string) => ({ name, lang, voiceURI: `${name}?${lang}` });

describe("voices", () => {
  // What Firefox and Brave really offer on Ubuntu, made shorter.
  const linux = [
    voice("Uzbek", "uz"),
    voice("English (America)+Robosoft", "en-US"),
    voice("English (America)", "en-US"),
    voice("English (Received Pronunciation)+grandpa", "en-GB-X-RP"),
    voice("English (Received Pronunciation)", "en-GB-X-RP"),
    voice("English (Great Britain)", "en-GB"),
    voice("English (Shavian alphabet)", "en-SHAW"),
    voice("English (Caribbean)", "en-029"),
  ];

  it("keeps normal English voices only, British first", () => {
    expect(englishVoices(linux).map((v) => v.name)).toEqual([
      "English (Great Britain)",
      "English (America)",
      "English (Received Pronunciation)",
      "English (Caribbean)",
    ]);
  });

  it("prefers natural voices", () => {
    const voices = [
      voice("Daniel", "en-GB"),
      voice("Google US English", "en-US"),
      voice("Google UK English Female", "en-GB"),
      voice("Microsoft Sonia Online (Natural)", "en-GB"),
      voice("English", "en_US"),
    ];
    expect(englishVoices(voices).map((v) => v.name)).toEqual([
      "Microsoft Sonia Online (Natural)",
      "Google UK English Female",
      "Google US English",
      "Daniel",
      "English",
    ]);
  });

  it("uses the chosen voice, or the best one when it is gone", () => {
    const voices = englishVoices(linux);
    expect(pickVoice(voices, "English (Caribbean)?en-029")?.name).toBe("English (Caribbean)");
    expect(pickVoice(voices, "from another computer")?.name).toBe("English (Great Britain)");
    expect(pickVoice([], null)).toBeNull();
  });
});

describe("reading a step", () => {
  const SECONDS_TO_SAY = 2;
  /** Everything that was spoken: from when to when, in seconds. */
  let spoken: { text: string; from: number; to: number | null; rate: number }[];
  let now: { end: () => void; fail: (error: string) => void } | null;
  const readings = vi.fn<(reading: Reading) => void>();
  const onFail = vi.fn();
  const clock = () => performance.now() / 1000;
  const say = (text: string, times = 3) =>
    speak(text, { voice: { lang: "en-GB" } as SpeechSynthesisVoice, rate: 0.9, times, onReading: readings, onFail });
  const wait = (seconds: number) => vi.advanceTimersByTime(seconds * 1000);
  const shown = () => readings.mock.lastCall?.[0];

  // One clock for all these tests, because time never goes back in a browser.
  beforeAll(() => {
    vi.useFakeTimers();
  });
  afterAll(() => {
    vi.useRealTimers();
  });
  beforeEach(() => {
    // Long after the last cancel of the test before this one.
    vi.advanceTimersByTime(1000);
    spoken = [];
    now = null;
    readings.mockClear();
    onFail.mockClear();
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(readonly text: string) {} });
    vi.stubGlobal("window", {
      speechSynthesis: {
        speak(utterance: SpeechSynthesisUtterance) {
          const entry = { text: utterance.text, from: clock(), to: null as number | null, rate: utterance.rate };
          spoken.push(entry);
          const end = () => {
            clearTimeout(timer);
            entry.to = clock();
            now = null;
          };
          const timer = setTimeout(() => {
            end();
            utterance.onend?.({} as SpeechSynthesisEvent);
          }, SECONDS_TO_SAY * 1000);
          now = {
            end,
            fail: (error) => {
              end();
              utterance.onerror?.({ error } as SpeechSynthesisErrorEvent);
            },
          };
        },
        // Like a browser: a cancelled text gets an error event a moment later.
        cancel: () => {
          const before = now;
          now?.end();
          if (before) setTimeout(() => before.fail("canceled"), 5);
        },
      },
    });
  });
  afterEach(() => {
    stopSpeaking();
    vi.unstubAllGlobals();
  });

  it("says it three times, one second apart, and counts 1/3, 2/3, 3/3", () => {
    say("deadline");
    expect(shown()).toEqual({ number: 1, of: 3, speaking: true });
    wait(2.5);
    expect(shown()).toEqual({ number: 1, of: 3, speaking: false });
    wait(1);
    expect(shown()).toEqual({ number: 2, of: 3, speaking: true });
    wait(60);
    expect(shown()).toEqual({ number: 3, of: 3, speaking: false });
    const start = spoken[0].from;
    expect(spoken.map(({ text, from, to, rate }) => [text, from - start, to! - start, rate])).toEqual([
      ["deadline", 0, 2, 0.9],
      ["deadline", 3, 5, 0.9],
      ["deadline", 6, 8, 0.9],
    ]);
  });

  it("can be once or five times", () => {
    say("deadline", 1);
    wait(60);
    expect(spoken).toHaveLength(1);
    say("deadline", 5);
    wait(60);
    expect(spoken).toHaveLength(1 + 5);
  });

  it("stops at once, also in the pause between two readings", () => {
    for (const seconds of [1, 2.5]) {
      spoken = [];
      say("deadline");
      wait(seconds);
      const calls = readings.mock.calls.length;
      stopSpeaking();
      wait(60);
      expect([seconds, spoken.length]).toEqual([seconds, 1]);
      expect(readings.mock.calls.length).toBe(calls);
    }
    expect(onFail).not.toHaveBeenCalled();
  });

  it("never speaks two texts at the same time", () => {
    say("deadline");
    wait(1);
    say("The deadline is Friday.");
    wait(0.03);
    say("The deadline is Friday."); // replay, pressed quickly
    wait(60);
    const texts = spoken.map((entry) => entry.text);
    expect(texts).toEqual(["deadline", ...Array(3).fill("The deadline is Friday.")]);
    for (let i = 1; i < spoken.length; i++) expect(spoken[i].from).toBeGreaterThanOrEqual(spoken[i - 1].to!);
    expect(shown()).toEqual({ number: 3, of: 3, speaking: false });
  });

  it("says when the browser cannot speak, and does not try the other readings", () => {
    say("deadline");
    now!.fail("synthesis-failed");
    wait(60);
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveLength(1);
  });
});
