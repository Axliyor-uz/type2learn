import Link from "next/link";
import { cx } from "@/lib/cx";

export interface ModeLinkProps {
  href: string;
  name: string;
  short: string;
  /** For example "3 of 12", or empty when it was never started. */
  status: string;
  /** How long the line under it is, from 0 to 1. */
  share: number;
  /** It was left in the middle, so the line is grey. */
  open?: boolean;
}

/** Learn or one mode in a card. The line under it shows how far it is. */
export function ModeLink({ href, name, short, status, share, open = false }: ModeLinkProps) {
  return (
    <Link href={href} className="block rounded-lg px-2 pb-2 pt-1.5 transition-colors hover:bg-ink-high">
      <span className="flex items-baseline gap-2">
        <span className="font-medium">{name}</span>
        <span className="text-sm text-paper-faint">{short}</span>
        <span className="ml-auto text-sm tabular-nums text-paper-soft">
          {status || <span className="sr-only">Not started</span>}
        </span>
      </span>
      <span aria-hidden className="mt-1.5 block h-[3px] rounded-full bg-ink-high">
        <span
          className={cx("block h-full rounded-full transition-[width] duration-500", open ? "bg-paper-soft" : "bg-crest")}
          style={{ width: `${share * 100}%` }}
        />
      </span>
    </Link>
  );
}
