"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { useVisibleArea } from "@/hooks/useVisibleArea";
import { cx } from "@/lib/cx";
import type { Outcome } from "@/lib/scoring";
import { Perch } from "../Perch";
import { showCurrentWord } from "./PhoneLine";

export interface PhoneFrameProps {
  /** For screen readers: the lesson and the mode. */
  title: string;
  /** In place of the bird, while nothing counts. */
  heading?: string;
  back: { href: string; label: string };
  count: number;
  index: number;
  outcomes: readonly Outcome[];
  combo: number;
  /** null while there is nothing to pause. */
  onPause: (() => void) | null;
  /** The start or the pause, in place of the step. */
  panel: React.ReactNode;
  /** What the learner sees and hears: the Uzbek and the audio, a movie, or the card with the answer. */
  stage: React.ReactNode;
  /** The card can be long. It never makes the letters of the line smaller. */
  card?: boolean;
  /** A movie goes from edge to edge, and it can be lower. */
  movie?: boolean;
  /** The movie stays on the screen while a panel is open. */
  beside?: boolean;
  /** When the phone lies on its side, the movie fills the screen, and the bar lies over it. */
  watching?: boolean;
  /** With `watching`: the bar is away, so only the movie is on the screen. */
  quiet?: boolean;
  /** A short text under the stage: what to fix, or a hint. It lies over a movie. */
  message: React.ReactNode;
  /** The line of the learner, with the text field. */
  line: React.ReactNode;
  buttons: React.ReactNode;
}

/** The sizes of the letters in the line, the best one first. */
const SIZES = [34, 30, 26, 24, 22, 20, 18, 17, 16, 15, 14];
/** Only a tablet has room for larger letters. */
const MOST_ON_A_PHONE = 26;
const TABLET = 600;
/** Easy to read. A movie gets smaller before the letters go under this size. */
const NICE = 20;
/** An iPhone zooms in when a visible text field has smaller letters. */
const LEAST_IN_A_FIELD = 16;
const LEAST_MOVIE = 140;
const LEAST_STAGE = 72;

/** Away from the notch and the round corners. */
export const SAFE_SIDES = "pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]";

/** The movie or the prompt is on the left, and the rest on the right. A panel has more to show than a line. */
const TWO_COLUMNS = "grid-cols-[min(55%,calc(var(--visible-height)*16/9))_minmax(0,1fr)]";
const TWO_WITH_PANEL = "grid-cols-[45%_minmax(0,1fr)]";

/**
 * The practice screen of a phone. It is exactly as high as the visible part of the screen, so
 * the buttons are always directly above the keyboard. The stage takes the space that is left.
 *
 * The stage and the text field are always at the same place in this tree. So a movie does not
 * load again, and the keyboard stays open.
 *
 * The parts that are measured have no transitions. With reduced motion every change of a size
 * is a very short one (globals.css), and then the old size would be measured.
 */
export function PhoneFrame(props: PhoneFrameProps) {
  const { title, heading, back, count, index, outcomes, combo, onPause, panel, stage, message, line, buttons } = props;
  const { card = false, movie = false, watching = false, quiet = false } = props;
  const { width, keyboard, wide } = useVisibleArea();
  const bar = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  /** How high the stage wants to be. */
  const wish = useRef(0);
  const open = panel === null;
  const beside = !open && (props.beside ?? false);
  const whole = watching && wide;
  const hidden = quiet && whole;
  const columns = wide && open ? TWO_COLUMNS : wide && beside ? TWO_WITH_PANEL : "grid-cols-[minmax(0,1fr)]";

  // The largest letters that leave enough room for the stage.
  useLayoutEffect(() => {
    if (!open) return;
    const box = text.current!;
    const inside = content.current!;
    const { style } = box;
    style.maxHeight = "0px";
    delete inside.dataset.tight;
    const room = bottom.current!.offsetTop - bar.current!.offsetTop - bar.current!.offsetHeight;
    if (movie) wish.current = (width * 9) / 16;
    else if (!card) {
      // It fills its room, so its own height is to see only without one.
      inside.style.flex = "0 0 0px";
      wish.current = inside.scrollHeight + inside.parentElement!.lastElementChild!.clientHeight;
      inside.style.flex = "";
    }
    const least = wide ? 0 : Math.min(wish.current, movie ? LEAST_MOVIE : LEAST_STAGE);
    const isText = box.querySelector("[data-word]") === null;
    for (const size of SIZES) {
      if (size > MOST_ON_A_PHONE && width < TABLET) continue;
      if (isText && size < LEAST_IN_A_FIELD) break;
      style.fontSize = `${size}px`;
      if (box.scrollHeight <= room - (wide ? 0 : size > NICE ? wish.current : least)) break;
    }
    style.maxHeight = `${room - least}px`;
    if (!movie && inside.scrollHeight > inside.clientHeight) inside.dataset.tight = "";
    showCurrentWord(box);
  });

  return (
    <div
      data-phone-screen
      data-keyboard={keyboard || undefined}
      // In a panel nothing is typed, and there a card answers to a tap too.
      onMouseDown={open ? keepKeyboard : undefined}
      onTouchEnd={open ? keepKeyboard : undefined}
      style={{ top: "var(--visible-top, 0px)", height: "var(--visible-height, 100dvh)" }}
      className={cx(
        "group/screen fixed inset-x-0 touch-manipulation select-none overflow-hidden bg-ink transition-none",
        !whole && cx("grid pt-[env(safe-area-inset-top)]", SAFE_SIDES, columns),
        !whole && open && (wide ? "grid-rows-[auto_minmax(0,1fr)_auto]" : "grid-rows-[auto_minmax(0,1fr)_auto_auto]"),
        !whole && !open && (beside && !wide ? "grid-rows-[auto_auto_minmax(0,1fr)]" : "grid-rows-[auto_minmax(0,1fr)]"),
      )}
    >
      <h1 className="sr-only">{title}</h1>
      <div
        ref={bar}
        inert={hidden}
        className={cx(
          "flex h-11 items-center gap-1 px-1",
          whole
            ? cx("absolute inset-x-0 top-[env(safe-area-inset-top)] z-20 transition-opacity", SAFE_SIDES)
            : wide && (open || beside) && "col-start-2",
          hidden && "opacity-0",
        )}
      >
        <Link
          href={back.href}
          aria-label={back.label}
          className="grid size-11 shrink-0 place-items-center rounded-lg text-paper-soft active:bg-ink-raised"
        >
          <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-none stroke-current stroke-2">
            <path d="M12.500 4 6.500 10l6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        {/* The bird stands a little over the edge, and must not take the tap of the button. */}
        <div className="pointer-events-none min-w-0 flex-1">
          {heading ? (
            <p aria-hidden className="truncate font-semibold">
              {heading}
            </p>
          ) : (
            <Perch count={count} index={index} outcomes={outcomes} combo={combo} compact />
          )}
        </div>
        <button
          type="button"
          aria-label="Pause"
          onClick={onPause ?? undefined}
          className={cx(
            "grid size-11 shrink-0 place-items-center rounded-lg text-paper-soft active:bg-ink-raised",
            onPause === null && "invisible",
          )}
        >
          <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-current">
            <path d="M5 4h3.500v12H5zM11.500 4H15v12h-3.500z" />
          </svg>
        </button>
      </div>

      {/* In a pause a prompt is only hidden, so the typed words stay. */}
      <div
        className={cx(
          "min-h-0 flex-col transition-none",
          whole ? "absolute inset-0" : "relative",
          open || beside ? "flex" : "hidden",
          !whole && wide && (open || beside) && cx("col-start-1 row-start-1", open ? "row-span-3" : "row-span-2"),
          beside &&
            !wide &&
            (watching
              ? "h-[min(56.25vw,calc(var(--visible-height)*0.6))]"
              : "h-[min(56.25vw,max(140px,calc(var(--visible-height)*0.26)))]"),
        )}
      >
        <div
          ref={content}
          className={cx("group/stage min-h-0 flex-1 transition-none", !movie && "overflow-y-auto overscroll-contain")}
        >
          {stage}
        </div>
        <div className={cx("text-center", movie ? "pointer-events-none absolute inset-x-2 bottom-1 z-10" : "px-2")}>
          {open && message}
        </div>
      </div>
      {panel && <div className={cx("min-h-0", wide && beside && !whole && "col-start-2")}>{panel}</div>}
      <div
        ref={text}
        data-line
        className={cx(
          "transition-none **:transition-none",
          open
            ? cx("mx-3 self-end overflow-y-auto overscroll-contain", wide && "col-start-2")
            : // The field can get the focus here. It is near the top, so an iPhone does not move the page.
              "pointer-events-none absolute left-4 top-14 w-40 overflow-hidden opacity-0",
        )}
      >
        {line}
      </div>
      <div
        ref={bottom}
        className={cx(
          "px-2 pt-2 transition-none",
          keyboard ? "pb-1" : "pb-[max(0.75rem,env(safe-area-inset-bottom))]",
          !open && "hidden",
          open && wide && "col-start-2",
        )}
      >
        {buttons}
      </div>
    </div>
  );
}

/** Only these do something. A tap on everything else must not take the cursor out of the text. */
const PRESSABLE = "a, button, summary, input, [role=slider], [data-touch-area]";

/** The keyboard closes when the text field loses the focus. */
function keepKeyboard(event: React.SyntheticEvent) {
  const target = event.target as Element;
  if (target instanceof HTMLTextAreaElement) return;
  // The end of a scroll cannot be stopped.
  if (event.type === "touchend" && (target.closest(PRESSABLE) || !event.nativeEvent.cancelable)) return;
  event.preventDefault();
}
