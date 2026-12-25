"use client";

import { useSyncExternalStore } from "react";
import { dayKey } from "@/lib/day";
import type { DayKey } from "@/lib/types";

function subscribe(listener: () => void) {
  const timer = setInterval(listener, 30_000);
  document.addEventListener("visibilitychange", listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
  };
}

/** Today's date. It also changes when the page stays open over midnight. */
export function useToday(): DayKey {
  return useSyncExternalStore(subscribe, () => dayKey(), () => "");
}
