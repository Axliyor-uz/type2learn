"use client";

import Link from "next/link";
import { Keys } from "@/components/Keys";
import { cx } from "@/lib/cx";
import { clock } from "@/lib/format";
import { MODE_INFO } from "@/lib/modes";
import type { Outcome } from "@/lib/scoring";
import type { Mode } from "@/lib/types";
import { useSettings } from "@/store/settings";
import { Perch } from "./Perch";

export interface PracticeFrameProps {
  title: string;
  mode: Mode;
  back: { href: string; label: string };
  seconds: number;
  /** Write mode has no score and no combo. */
  score?: number;
  combo?: number;
  count: number;
  index: number;
  outcomes: readonly Outcome[];
  /** null while there is nothing to pause. Write mode has no pause. */
  onPause?: (() => void) | null;
  /** For a movie: everything is lower, and the page is exactly as high as the window. */
  compact?: boolean;
  /** While the learner only watches a movie, nothing counts: no time and no progress. */
  onlyTitle?: boolean;
  children: React.ReactNode;
  footer: React.ReactNode;
}

/** The dark, full screen frame around every practice round. */
export function PracticeFrame({
  title,
  mode,
  back,
  seconds,
  score,
  combo,
  count,
  index,
  outcomes,
  onPause,
  compact = false,
  onlyTitle = false,
  children,
  footer,
}: PracticeFrameProps) {
  return (
    <div className={cx("flex min-h-dvh flex-col", compact && "sm:h-dvh")}>
      <header className={cx("mx-auto w-full max-w-6xl px-5 sm:px-8", compact ? "pt-3" : "pt-5")}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-64 items-center gap-4">
            <BackLink {...back} />
            <h1 className="flex min-w-0 gap-2.5 font-semibold">
              {/* Names of imported exercises can be long. */}
              <span className="truncate">{title}</span>{" "}
              <span className="shrink-0 font-normal text-paper-soft">{MODE_INFO[mode].name}</span>
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {!onlyTitle && <Fact label="Time" value={clock(seconds)} />}
            {score !== undefined && <Fact label="Score" value={String(score)} />}
            {combo !== undefined && <Fact label="Combo" value={String(combo)} strong={combo > 1} />}
            <div className="flex gap-2">
              {onPause !== undefined && (
                <HeaderButton
                  onPress={onPause ?? (() => {})}
                  shortcut="Escape"
                  className={onPause === null ? "invisible" : undefined}
                >
                  Pause <Keys keys={["Esc"]} />
                </HeaderButton>
              )}
              <SoundsButton />
            </div>
          </div>
        </div>
        {!onlyTitle && (
          <div className={compact ? undefined : "mt-3"}>
            <Perch count={count} index={index} outcomes={outcomes} combo={combo ?? outcomes.length} compact={compact} />
          </div>
        )}
      </header>
      <main
        className={cx(
          "mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-8",
          compact ? "min-h-0 pb-1 pt-3 sm:overflow-y-auto" : "pb-4 pt-6",
        )}
      >
        {children}
      </main>
      {/* Always visible on a computer. On a phone it would leave too little room. */}
      <footer
        className={cx(
          "mx-auto w-full max-w-6xl bg-ink px-3 sm:sticky sm:bottom-0 sm:px-6",
          compact ? "pb-2 pt-1" : "pb-5 pt-2",
        )}
      >
        {footer}
      </footer>
    </div>
  );
}

/** `short`: a phone shows only the arrow. */
export function BackLink({ href, label, short = false }: { href: string; label: string; short?: boolean }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-ink-raised px-3.5 text-sm font-medium text-paper-soft transition-colors hover:bg-ink-high hover:text-paper pointer-coarse:h-11"
    >
      <span aria-hidden>←</span>
      <span className={short ? "phone:sr-only" : undefined}>{label}</span>
    </Link>
  );
}

export function SoundsButton({ className }: { className?: string }) {
  const sounds = useSettings((settings) => settings.sounds);
  return (
    <HeaderButton pressed={sounds} onPress={() => useSettings.setState({ sounds: !sounds })} className={className}>
      Sounds {sounds ? "on" : "off"}
    </HeaderButton>
  );
}

function HeaderButton({
  pressed,
  shortcut,
  className,
  onPress,
  children,
}: {
  pressed?: boolean;
  shortcut?: string;
  className?: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      // A click must not take the cursor out of the text.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
      className={cx(
        "inline-flex h-10 items-center gap-2.5 whitespace-nowrap rounded-lg bg-ink-raised px-3.5 font-medium text-paper-soft transition-colors hover:bg-ink-high hover:text-paper",
        className,
      )}
    >
      {children}
    </button>
  );
}

function Fact({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <p className="text-paper-soft">
      {label}{" "}
      <span className={cx("ml-0.5 text-base font-semibold tabular-nums", strong ? "text-crest" : "text-paper")}>
        {value}
      </span>
    </p>
  );
}

/** The line under the words: how to play, or what to fix. */
export function Note({
  problem,
  compact = false,
  children,
}: {
  problem: boolean;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cx(
        "min-h-6 text-center text-sm",
        compact ? "mt-6" : "mt-14",
        problem ? "animate-shake font-medium text-bad" : "text-paper-faint",
      )}
    >
      {typeof children === "string" && children.includes("‸") ? <WithSign text={children} /> : children}
    </div>
  );
}

/** Makes the ‸ sign large enough to see. */
export function WithSign({ text }: { text: string }) {
  const [before, after] = text.split("‸");
  return (
    <>
      {before}
      <span className="font-lesson text-2xl font-bold leading-none">‸</span>
      {after}
    </>
  );
}
