import { Button } from "@/components/Button";
import { Keys } from "@/components/Keys";
import type { Shortcut } from "@/lib/shortcuts";
import { SoundWave } from "./SoundWave";

const KEYS: Record<Shortcut, { caps: string[]; aria: string }> = {
  replay: { caps: ["Ctrl", "'"], aria: "Control+'" },
  hint: { caps: ["Ctrl", "Shift", ";"], aria: "Control+Shift+;" },
  answer: { caps: ["Ctrl", ";"], aria: "Control+;" },
};

export interface BarAction {
  shortcut: Shortcut;
  label: string;
  disabled?: boolean;
  /** Why it is disabled, for the tooltip. */
  title?: string;
  /** Shows the moving sound wave. */
  speaking?: boolean;
  onPress: () => void;
}

/** A click on a button must not take the cursor out of the text. */
function keepCursor(event: React.MouseEvent) {
  event.preventDefault();
}

/** The keys and what they do. Every one is also a button. */
export function ShortcutBar({
  actions,
  main,
}: {
  actions: BarAction[];
  main: { label: string; onPress: () => void };
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {actions.map(({ shortcut, label, disabled, title, speaking, onPress }) => (
        <button
          key={shortcut}
          type="button"
          aria-keyshortcuts={KEYS[shortcut].aria}
          disabled={disabled}
          title={disabled ? title : undefined}
          onMouseDown={keepCursor}
          onClick={onPress}
          className="inline-flex h-11 items-center gap-2.5 rounded-lg px-3 text-sm text-paper-soft transition-colors hover:bg-ink-raised hover:text-paper disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-paper-soft"
        >
          <Keys keys={KEYS[shortcut].caps} />
          {label}
          {speaking && <SoundWave active className="h-4 w-5 text-crest" />}
        </button>
      ))}
      <Button kind="main" shortcut="Enter" className="ml-auto" onMouseDown={keepCursor} onClick={main.onPress}>
        {main.label}
      </Button>
    </div>
  );
}
