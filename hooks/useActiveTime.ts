"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const IDLE_AFTER_MS = 60_000;

/**
 * A timer that stops when the tab is hidden, or after a minute without keys or
 * mouse, so "today's minutes" are minutes of practice.
 */
export function useActiveTime(startMs: number, running: boolean) {
  const elapsed = useRef(startMs);
  const [seconds, setSeconds] = useState(Math.floor(startMs / 1000));

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let lastInput = last;
    const onInput = () => {
      lastInput = performance.now();
    };
    const timer = setInterval(() => {
      const now = performance.now();
      const step = Math.min(now - last, 1000);
      last = now;
      if (document.hidden || now - lastInput > IDLE_AFTER_MS) return;
      elapsed.current += step;
      setSeconds(Math.floor(elapsed.current / 1000));
    }, 250);
    const events = ["keydown", "pointerdown", "pointermove"] as const;
    for (const name of events) window.addEventListener(name, onInput, { passive: true });
    return () => {
      clearInterval(timer);
      for (const name of events) window.removeEventListener(name, onInput);
    };
  }, [running]);

  const read = useCallback(() => elapsed.current, []);
  /** For another round on the same screen. */
  const reset = useCallback((ms: number) => {
    elapsed.current = ms;
    setSeconds(Math.floor(ms / 1000));
  }, []);
  return { seconds, read, reset };
}
