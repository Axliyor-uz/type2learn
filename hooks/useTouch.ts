"use client";

import { useSyncExternalStore } from "react";

/** A finger is the main way to press things. The styles ask the same with `pointer-coarse:`. */
const TOUCH = "(pointer: coarse)";
/** A narrow screen, or a low one for fingers. The same as `phone:` in globals.css. */
const PHONE = "(width < 40rem) or ((pointer: coarse) and (height < 30rem))";

const matches = (query: string) => () => window.matchMedia(query).matches;

const follow = (query: string) => (listener: () => void) => {
  const list = window.matchMedia(query);
  list.addEventListener("change", listener);
  return () => list.removeEventListener("change", listener);
};

/** For a decision that is made once, in an event or when a screen opens. */
export const isTouch = matches(TOUCH);
const isPhone = matches(PHONE);
const followTouch = follow(TOUCH);
const followPhone = follow(PHONE);

/** Is this a phone or a tablet? Not a computer that also has a touch screen. */
export function useTouch(): boolean {
  return useSyncExternalStore(followTouch, isTouch, () => false);
}

/** Has the screen little room? Only for something that the styles cannot do. */
export function usePhone(): boolean {
  return useSyncExternalStore(followPhone, isPhone, () => false);
}
