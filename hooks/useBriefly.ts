"use client";

import { useEffect, useState } from "react";

/** Something that goes away by itself. Every `show` starts the time again. */
export function useBriefly(ms: number): { shown: boolean; show: () => void; hide: () => void } {
  const [since, setSince] = useState<number | null>(null);
  useEffect(() => {
    if (since === null) return;
    const timer = setTimeout(() => setSince(null), ms);
    return () => clearTimeout(timer);
  }, [since, ms]);
  return { shown: since !== null, show: () => setSince(performance.now()), hide: () => setSince(null) };
}
