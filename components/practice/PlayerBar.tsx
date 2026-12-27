"use client";

import { Keys } from "@/components/Keys";
import { Timeline } from "@/components/Timeline";
import { cx } from "@/lib/cx";
import { movieClock } from "@/lib/format";
import type { Volume } from "@/lib/volume";

/** What Page Up, Page Down and the arrow keys move, in seconds. */
export const JUMP_SECONDS = 10;

export interface PlayerBarProps {
  /** In Watch, nothing is typed. */
  watching: boolean;
  playing: boolean;
  /** All times are milliseconds. */
  now: number;
  end: number;
  finished: readonly { start: number; end: number }[];
  volume: Volume;
  subtitles: boolean;
  fullScreen: boolean;
  onPlay: () => void;
  onJumpBy: (seconds: number) => void;
  onJumpTo: (ms: number) => void;
  onVolume: (volume: Volume) => void;
  onSubtitles: () => void;
  /** null: this browser has no full screen for a page. */
  onFullScreen: (() => void) | null;
  /** To the other way: Watch or Practise. */
  onChange: () => void;
  /** After every click or drag, so the cursor can go back to the text. */
  onDone: () => void;
}

/** The bar under the movie, in Watch and in Practise. */
export function PlayerBar(props: PlayerBarProps) {
  const { watching, playing, now, end, finished, volume, subtitles, fullScreen, onDone } = props;
  const time = (ms: number) => movieClock(Math.floor(ms / 1000));
  const press = (action: () => void) => () => {
    action();
    onDone();
  };
  const loud = volume.muted ? 0 : volume.volume;
  return (
    <div role="group" aria-label="Movie player" className="shrink-0">
      <Timeline
        length={end}
        finished={finished}
        keepCursor={!watching}
        handles={[
          {
            label: "Place in the movie",
            at: now,
            onLetGo: (ms) => {
              props.onJumpTo(ms);
              onDone();
            },
          },
        ]}
      />
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <BarButton label={playing ? "Pause" : "Play"} hint={watching ? "Space" : undefined} onPress={press(props.onPlay)}>
          <PlayIcon playing={playing} className="size-4" />
        </BarButton>
        <BarButton
          label={`Back ${JUMP_SECONDS} seconds`}
          hint={watching ? "←" : "Page Up"}
          onPress={press(() => props.onJumpBy(-JUMP_SECONDS))}
        >
          −{JUMP_SECONDS} s {!watching && <Keys keys={["Page Up"]} />}
        </BarButton>
        <BarButton
          label={`Forward ${JUMP_SECONDS} seconds`}
          hint={watching ? "→" : "Page Down"}
          onPress={press(() => props.onJumpBy(JUMP_SECONDS))}
        >
          +{JUMP_SECONDS} s {!watching && <Keys keys={["Page Down"]} />}
        </BarButton>
        <BarButton
          label="Mute"
          pressed={volume.muted}
          hint={watching ? "M" : undefined}
          onPress={press(() => props.onVolume({ ...volume, muted: !volume.muted }))}
        >
          <SoundIcon on={loud > 0} />
        </BarButton>
        <input
          type="range"
          aria-label="Volume"
          min={0}
          max={100}
          step={5}
          value={loud}
          onChange={(event) => props.onVolume({ volume: Number(event.target.value), muted: false })}
          onPointerUp={(event) => {
            // The arrow keys belong to the movie again.
            event.currentTarget.blur();
            onDone();
          }}
          className="mx-1 h-1 w-20 cursor-pointer accent-crest"
        />
        <p className="ml-1 text-sm tabular-nums text-paper-soft">
          <span className="font-semibold text-paper">{time(now)}</span> / {time(end)}
        </p>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {watching && (
            <>
              <BarButton label="Subtitles" pressed={subtitles} hint="C" onPress={press(props.onSubtitles)}>
                Subtitles {subtitles ? "on" : "off"}
              </BarButton>
              {props.onFullScreen && (
                <BarButton label={fullScreen ? "Leave full screen" : "Full screen"} hint="F" onPress={press(props.onFullScreen)}>
                  {fullScreen ? "Leave full screen" : "Full screen"}
                </BarButton>
              )}
            </>
          )}
          <BarButton
            label={watching ? "Practise from here" : "Watch"}
            shortcut={watching ? "Enter" : "Control+Enter"}
            strong={watching}
            onPress={press(props.onChange)}
          >
            {watching ? "Practise from here" : "Watch"} <Keys keys={watching ? ["Enter"] : ["Ctrl", "Enter"]} />
          </BarButton>
        </div>
      </div>
    </div>
  );
}

export function PlayIcon({ playing, className }: { playing: boolean; className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={cx("fill-current", className)}>
      {playing ? <path d="M4 3h4v14H4zM12 3h4v14h-4z" /> : <path d="M5 2.5v15l12-7.5z" />}
    </svg>
  );
}

export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-current stroke-2">
      <path d="M3 7.5h3L10 4v12l-4-3.500H3z" className="fill-current" strokeLinejoin="round" />
      {on ? <path d="M13 7.500q2 2.500 0 5m2.500-7.500q4 5 0 10" /> : <path d="m13 7.500 5 5m0-5-5 5" />}
    </svg>
  );
}

function BarButton({
  label,
  hint,
  shortcut,
  pressed,
  strong = false,
  onPress,
  children,
}: {
  label: string;
  /** The key that does the same, for the tooltip. */
  hint?: string;
  shortcut?: string;
  pressed?: boolean;
  strong?: boolean;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      title={hint ? `${label} (${hint})` : undefined}
      // A click must not take the cursor out of the text.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
      className={cx(
        "inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium tabular-nums transition-colors",
        strong ? "bg-crest text-ink hover:bg-crest-deep" : "bg-ink-raised text-paper-soft hover:bg-ink-high hover:text-paper",
      )}
    >
      {children}
    </button>
  );
}

const WATCH_KEYS: [string[], string][] = [
  [["Space"], "Play or pause"],
  [["←", "→"], `${JUMP_SECONDS} seconds`],
  [["↑", "↓"], "Volume"],
  [["M"], "Mute"],
  [["F"], "Full screen"],
  [["C"], "Subtitles"],
];

/** The keys of Watch, in the place of the line. */
export function WatchKeys() {
  return (
    <ul className="flex shrink-0 flex-wrap items-center justify-center gap-x-6 gap-y-1 pt-3 text-sm text-paper-soft pointer-coarse:hidden">
      {WATCH_KEYS.map(([keys, text]) => (
        <li key={text} className="inline-flex items-center gap-2">
          <Keys keys={keys} /> {text}
        </li>
      ))}
    </ul>
  );
}
