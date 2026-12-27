"use client";

import { useSyncExternalStore } from "react";

/** A finger is the main way to press things. The styles ask the same with `pointer-coarse:`. */
const TOUCH = "(pointer: coarse)";

/** For a decision that is made once, in an event or when a screen opens. */
export const isTouch = (): boolean => window.matchMedia(TOUCH).matches;

function subscribe(listener: () => void) {
  const query = window.matchMedia(TOUCH);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** Is this a phone or a tablet? Not a computer that also has a touch screen. */
export function useTouch(): boolean {
  return useSyncExternalStore(subscribe, isTouch, () => false);
}
