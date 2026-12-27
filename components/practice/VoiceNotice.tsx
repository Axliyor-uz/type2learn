"use client";

import { useState } from "react";
import { VoiceHelp } from "@/components/VoiceHelp";

/** Shown when the browser has no English voice. The game still works. */
export function VoiceNotice({ listenOnly }: { listenOnly: boolean }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <section
      aria-label="No English voice"
      className="mx-auto flex w-full max-w-3xl items-start gap-4 rounded-xl bg-ink-raised px-5 py-4 text-sm leading-relaxed"
    >
      <div className="flex-1">
        <p className="font-semibold text-paper">This browser has no English voice.</p>
        <p className="mt-0.5 text-paper-soft">
          {listenOnly
            ? "You can still practise: Level 3 shows the Uzbek text instead of the audio."
            : "You can still practise without audio."}
        </p>
        <details className="mt-2 text-paper-soft">
          <summary className="w-fit font-medium text-crest">How to get a voice</summary>
          <VoiceHelp />
        </details>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="rounded-md px-2 py-1 font-medium text-paper-soft hover:bg-ink-high hover:text-paper pointer-coarse:min-h-11 pointer-coarse:px-4"
      >
        Close
      </button>
    </section>
  );
}
