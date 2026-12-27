import { cx } from "@/lib/cx";
import { AudioButton, type AudioButtonProps } from "../AudioButton";
import { WithSign } from "../PracticeFrame";

/**
 * What a lesson gives before the answer: the Uzbek text, the audio, or both. With too little
 * room only the most important one stays: "Again" also plays the audio.
 */
export function PhonePrompt({ uzbek, about, audio }: {
  uzbek: string | null;
  about: string | null;
  /** null while it cannot play. */
  audio: Pick<AudioButtonProps, "reading" | "onPress"> | null;
}) {
  return (
    <div className="flex min-h-full animate-open flex-col items-center justify-center gap-2.5 px-4 py-2 text-center">
      {audio && (
        <AudioButton
          {...audio}
          size={about ? "large" : "normal"}
          className={cx(
            "bg-ink-raised active:bg-ink-high",
            about ? "group-data-keyboard/screen:size-20" : "group-data-tight/stage:hidden",
          )}
        />
      )}
      {uzbek && (
        <p lang="uz" className="max-w-2xl text-balance text-xl leading-snug">
          {uzbek}
        </p>
      )}
      {about && <p className="text-sm text-paper-soft group-data-tight/stage:hidden">{about}</p>}
    </div>
  );
}

/** A short text between the stage and the line. */
export function PhoneMessage({ problem = false, children }: { problem?: boolean; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div
      className={cx(
        "mb-1.5 inline-block max-w-full rounded-lg bg-ink-high px-3 py-1 align-bottom text-sm",
        problem ? "animate-shake font-medium text-bad" : "text-paper",
      )}
    >
      {typeof children === "string" && children.includes("‸") ? <WithSign text={children} /> : children}
    </div>
  );
}

/** The letters of a hint: "br·····" */
export function HintLetters({ children }: { children: string }) {
  return <span className="font-lesson text-xl leading-tight text-nib">{children}</span>;
}
