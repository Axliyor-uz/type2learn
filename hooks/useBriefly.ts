"use client";

import { useEffect, useState, type DOMAttributes } from "react";

export interface Briefly {
  shown: boolean;
  /** Every `show` starts the time again. */
  show: () => void;
  hide: () => void;
  /** For the thing itself: it does not go away under a finger. */
  touch: Pick<DOMAttributes<Element>, "onPointerDown" | "onPointerUp" | "onPointerCancel">;
}

/** Something that goes away by itself. */
export function useBriefly(ms: number): Briefly {
  const [since, setSince] = useState<number | "held" | null>(null);
  useEffect(() => {
    if (typeof since !== "number") return;
    const timer = setTimeout(() => setSince(null), ms);
    return () => clearTimeout(timer);
  }, [since, ms]);
  const show = () => setSince(performance.now());
  return {
    shown: since !== null,
    show,
    hide: () => setSince(null),
    touch: { onPointerDown: () => setSince("held"), onPointerUp: show, onPointerCancel: show },
  };
}
