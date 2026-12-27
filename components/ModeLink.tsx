import Link from "next/link";
import { cx } from "@/lib/cx";
import { MODE_INFO } from "@/lib/modes";
import type { Mode } from "@/lib/types";

export interface ModeLinkProps {
  href: string;
  mode: Mode;
  /** For example "3 of 12", or empty when it was never started. */
  status: string;
  /** How long the line under it is, from 0 to 1. */
  share: number;
  /** It was left in the middle, so the line is grey. */
  open?: boolean;
}

/** One mode in a card. The line under it shows how far it is. */
export function ModeLink({ href, mode, status, share, open = false }: ModeLinkProps) {
  return (
    <Link href={href} className="block rounded-lg px-2 pb-2 pt-1.5 transition-colors hover:bg-ink-high">
      <span className="flex items-baseline gap-2">
        <span className="font-medium">{MODE_INFO[mode].name}</span>
        <span className="text-sm text-paper-faint">{MODE_INFO[mode].short}</span>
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
