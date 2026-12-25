import Link from "next/link";

const LOOK = "rounded-lg px-3 py-2 font-medium transition-colors hover:bg-ink-raised hover:text-paper";

export interface SmallButtonProps {
  /** Says what it is about, because a list has many buttons with the same text. */
  label: string;
  children: string;
}

/** A quiet button for the rows of a list. */
export function SmallButton({ label, onClick, children }: SmallButtonProps & { onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={LOOK}>
      {children}
    </button>
  );
}

export function SmallLink({ label, href, children }: SmallButtonProps & { href: string }) {
  return (
    <Link href={href} aria-label={label} className={LOOK}>
      {children}
    </Link>
  );
}
