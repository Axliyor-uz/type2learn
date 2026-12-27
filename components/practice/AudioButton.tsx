import { cx } from "@/lib/cx";
import type { Reading } from "@/lib/speech";
import { SoundWave } from "./SoundWave";

export interface AudioButtonProps {
  /** The reading that plays now, or the last one. */
  reading: Reading | null;
  /** "large" is the only thing to look at in Level 3. */
  size?: "normal" | "large";
  className?: string;
  onPress: () => void;
}

/** Shows which reading it is, 2/3 for example. A press plays all of them again. */
export function AudioButton({ reading, size = "normal", className, onPress }: AudioButtonProps) {
  const speaking = reading?.speaking ?? false;
  const count = reading && `${reading.number}/${reading.of}`;
  return (
    <button
      type="button"
      aria-label={`Play the audio again${reading ? `. Reading ${reading.number} of ${reading.of}` : ""}`}
      // A click must not take the cursor out of the text.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
      className={cx(
        "inline-flex items-center rounded-full text-crest transition-colors",
        size === "large"
          ? "size-28 flex-col justify-center gap-2 bg-ink-raised hover:bg-ink-high"
          : "h-10 gap-3 px-4 pointer-coarse:h-11",
        className,
      )}
    >
      <SoundWave active={speaking} className={size === "large" ? "h-9 w-11" : "h-4 w-5"} />
      <span className={cx("font-semibold tabular-nums", size === "large" ? "text-base leading-none" : "text-sm")}>
        {count}
      </span>
    </button>
  );
}
