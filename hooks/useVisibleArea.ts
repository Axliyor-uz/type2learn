"use client";

import { useSyncExternalStore } from "react";

export interface VisibleArea {
  width: number;
  height: number;
  /** The keyboard of the phone is open. */
  keyboard: boolean;
  /** Much more wide than high, so two things fit next to each other. */
  wide: boolean;
}

/** Narrower than this, two columns have no room for four buttons. */
const TWO_COLUMNS = 560;

function areaOf(width: number, height: number): VisibleArea {
  const { width: a, height: b } = window.screen;
  // Without the keyboard, only the bars of the browser are missing. That is never a third.
  const whole = width > Math.min(a, b) + 1 ? Math.min(a, b) : Math.max(a, b);
  return { width, height, keyboard: height < whole * 0.65, wide: width >= TWO_COLUMNS && width > height * 1.3 };
}

/** The newest one, while a part of the page wants to know it. */
let area: VisibleArea | null = null;
const readers = new Set<() => void>();
let listeners: AbortController | null = null;

function look() {
  const view = window.visualViewport;
  // Two fingers make the page larger. The layout stays as it is.
  if (view && Math.abs(view.scale - 1) > 0.01) return;
  const width = Math.round(view?.width ?? window.innerWidth);
  const height = Math.round(view?.height ?? window.innerHeight);
  const { style } = document.documentElement;
  style.setProperty("--visible-top", `${Math.max(0, Math.round(view?.offsetTop ?? 0))}px`);
  style.setProperty("--visible-height", `${height}px`);
  if (area?.width === width && area.height === height) return;
  area = areaOf(width, height);
  for (const tell of readers) tell();
}

function subscribe(tell: () => void) {
  readers.add(tell);
  if (!listeners) {
    listeners = new AbortController();
    const { signal } = listeners;
    window.visualViewport?.addEventListener("resize", look, { signal });
    window.visualViewport?.addEventListener("scroll", look, { signal });
    window.addEventListener("resize", look, { signal });
    look();
  }
  return () => {
    readers.delete(tell);
    if (readers.size > 0) return;
    listeners?.abort();
    listeners = null;
    area = null;
    document.documentElement.style.removeProperty("--visible-top");
    document.documentElement.style.removeProperty("--visible-height");
  };
}

/**
 * Follows the part of the screen that is really visible, and writes it to --visible-top and
 * --visible-height. On Android the keyboard makes the page lower, but on an iPhone it only
 * covers the page, and the browser can push the page up. visualViewport knows both.
 */
export function useVisibleArea(): VisibleArea {
  return useSyncExternalStore(subscribe, () => (area ??= areaOf(window.innerWidth, window.innerHeight)));
}
