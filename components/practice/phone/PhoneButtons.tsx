import { cx } from "@/lib/cx";
import { SoundWave } from "../SoundWave";

export interface PhoneButton {
  /** One word. */
  label: string;
  /** For screen readers, when one word does not say enough. */
  about?: string;
  /** The button that is pressed most. */
  again?: boolean;
  disabled?: boolean;
  /** Shows the moving sound wave. */
  speaking?: boolean;
  onPress: () => void;
}

/** The row for the thumb, directly above the keyboard. The main button is at the right end. */
export function PhoneButtons({ actions, main }: { actions: readonly PhoneButton[]; main: Omit<PhoneButton, "again"> }) {
  return (
    <div className="flex gap-2">
      {actions.map((action) => (
        <Press key={action.again ? "again" : action.label} {...action} />
      ))}
      <Press {...main} main />
    </div>
  );
}

function Press({ label, about, again, disabled, speaking, main = false, onPress }: PhoneButton & { main?: boolean }) {
  return (
    <button
      type="button"
      aria-label={about}
      disabled={disabled}
      onClick={onPress}
      className={cx(
        "inline-flex h-13 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-[0.9375rem] font-semibold transition-colors disabled:opacity-45",
        main || again ? "basis-4" : "basis-0",
        main
          ? "bg-crest text-ink active:bg-crest-deep"
          : again
            ? "bg-ink-high text-paper active:bg-line"
            : "bg-ink-raised text-paper-soft active:bg-ink-high",
      )}
    >
      {again &&
        (speaking ? (
          <SoundWave active className="h-4 w-4.5 text-crest" />
        ) : (
          <svg aria-hidden viewBox="0 0 20 20" className="size-4.5 shrink-0 fill-none stroke-crest stroke-2">
            <path d="M4 10a6 6 0 1 0 2-4.500L4 7.500M4 3.500v4h4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ))}
      {label}
    </button>
  );
}
