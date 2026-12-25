"use client";

import { useEffect, useEffectEvent } from "react";

/** Where keys write or choose something. Radio buttons only use the arrow keys. */
const TYPING =
  "textarea, select, input:not([type=radio], [type=checkbox], [type=range]), [role=combobox], [role=listbox], [role=menu]";

/**
 * Single keys as shortcuts, for screens where nothing is typed:
 * useKeys({ Enter: start, w: write }).
 *
 * `afterMs` ignores keys for a moment after the screen opens, so a quick second
 * Enter does not skip it.
 */
export function useKeys(keys: Record<string, (() => void) | undefined>, afterMs = 0) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.isComposing) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    if (target.closest(TYPING)) return;
    // Enter on a button or link already presses it. On a chosen radio button it does nothing.
    if (event.key === "Enter" && target.closest("a, button:not([role=radio]), summary")) return;
    const action = keys[event.key] ?? keys[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    action();
  });
  useEffect(() => {
    const start = performance.now() + afterMs;
    const listener = (event: KeyboardEvent) => {
      if (performance.now() >= start) onKeyDown(event);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [afterMs]);
}
