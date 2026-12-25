import Link from "next/link";
import { cx } from "@/lib/cx";

/** "onCard" is the normal button for raised surfaces. */
type Kind = "main" | "normal" | "onCard";

const LOOK: Record<Kind, string> = {
  main: "bg-crest font-semibold text-ink hover:bg-crest-deep",
  normal: "bg-ink-raised font-medium text-paper hover:bg-ink-high",
  onCard: "bg-ink-high font-medium text-paper hover:bg-line",
};
const KEY_LOOK: Record<Kind, string> = {
  main: "border-ink/35",
  normal: "border-line bg-ink text-paper-soft",
  onCard: "border-line bg-ink text-paper-soft",
};

export interface ButtonProps {
  children: React.ReactNode;
  kind?: Kind;
  /** The key that does the same, shown on the button. */
  shortcut?: string;
  className?: string;
}

function look({ kind = "normal", className }: ButtonProps): string {
  return cx(
    "inline-flex min-h-11 items-center gap-3 rounded-lg px-4 py-2 transition-colors disabled:opacity-45",
    LOOK[kind],
    className,
  );
}

function Shortcut({ kind = "normal", shortcut }: ButtonProps) {
  if (!shortcut) return null;
  return (
    <kbd
      aria-hidden
      className={cx(
        "rounded-[5px] border border-b-[3px] px-1.5 py-0.5 font-sans text-xs font-medium",
        KEY_LOOK[kind],
      )}
    >
      {shortcut}
    </kbd>
  );
}

export function Button({
  onClick,
  onMouseDown,
  disabled,
  ...props
}: ButtonProps & {
  onClick: () => void;
  onMouseDown?: React.MouseEventHandler;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={look(props)}
      onClick={onClick}
      onMouseDown={onMouseDown}
      disabled={disabled}
      aria-keyshortcuts={props.shortcut}
    >
      {props.children}
      <Shortcut {...props} />
    </button>
  );
}

export function ButtonLink({ href, ...props }: ButtonProps & { href: string }) {
  return (
    <Link href={href} className={look(props)} aria-keyshortcuts={props.shortcut}>
      {props.children}
      <Shortcut {...props} />
    </Link>
  );
}
