"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  getVoiceState,
  LOADING_VOICES,
  pickVoice,
  speak,
  stopSpeaking,
  subscribeToVoices,
  type Reading,
  type VoiceState,
} from "@/lib/speech";
import { useSettings } from "@/store/settings";

export function useVoices(): VoiceState {
  return useSyncExternalStore(subscribeToVoices, getVoiceState, () => LOADING_VOICES);
}

/** Speaks English with the chosen voice and speed. */
export function useSpeaker() {
  const { status, voices } = useVoices();
  const chosen = useSettings((settings) => settings.voice);
  const rate = useSettings((settings) => settings.rate);
  const voice = pickVoice(voices, chosen);
  /** The newest reading, also after it ended. */
  const [reading, setReading] = useState<Reading | null>(null);
  const [failed, setFailed] = useState(false);

  const play = useCallback(
    (text: string, times = 1) => {
      if (!voice) return;
      setFailed(false);
      speak(text, {
        voice,
        rate,
        times,
        onReading: setReading,
        onFail: () => {
          setReading(null);
          setFailed(true);
        },
      });
    },
    [voice, rate],
  );
  const stop = useCallback(() => {
    stopSpeaking();
    setReading((last) => last && { ...last, speaking: false });
  }, []);

  // Browsers can go on speaking after the page is closed or another tab is open.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", stop);
      stopSpeaking();
    };
  }, [stop]);

  return { status, voice, reading, failed, play, stop };
}
