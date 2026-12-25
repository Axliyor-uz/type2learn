"use client";

import { useEffect } from "react";
import { useLoadSavedData } from "@/store/hydration";
import { useSettings } from "@/store/settings";

/** Loads saved data and applies the motion setting. Draws nothing. */
export function AppSetup() {
  useLoadSavedData();
  const motion = useSettings((settings) => settings.motion);
  useEffect(() => {
    if (motion === "system") delete document.documentElement.dataset.motion;
    else document.documentElement.dataset.motion = motion;
  }, [motion]);
  return null;
}
