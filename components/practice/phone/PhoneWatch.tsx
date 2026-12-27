"use client";

import { Button } from "@/components/Button";
import type { Briefly } from "@/hooks/useBriefly";
import { useVisibleArea } from "@/hooks/useVisibleArea";
import { cx } from "@/lib/cx";
import { JUMP_SECONDS, PlayIcon, SoundIcon } from "../PlayerBar";
import { SAFE_SIDES } from "./PhoneFrame";
import { MoviePlace, PlayerButton } from "./PhoneMovie";

export interface WatchProps {
  playing: boolean;
  /** All times are milliseconds. */
  now: number;
  end: number;
  finished: readonly { start: number; end: number }[];
  /** A page cannot change the volume of an iPhone, so there is only this. */
  muted: boolean;
  subtitles: boolean;
  fullScreen: boolean;
  onPlay: () => void;
  onJumpBy: (seconds: number) => void;
  onJumpTo: (ms: number) => void;
  onMute: () => void;
  onSubtitles: () => void;
  /** null: this browser has no full screen for a page. An iPhone has none. */
  onFullScreen: (() => void) | null;
  onPractise: () => void;
}

/** Watch, while the phone stands: large controls under the movie. */
export function WatchPanel(props: WatchProps) {
  const { wide } = useVisibleArea();
  if (wide) return null;
  return (
    <div role="group" aria-label="Movie player" className="mx-auto flex h-full max-w-md animate-open flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        <div className="flex min-h-full flex-col justify-between gap-3 pb-1">
          <MoviePlace {...props} long />
          <PlayButtons {...props} />
          <div className="flex flex-wrap justify-center gap-2">
            <Options {...props} />
          </div>
        </div>
      </div>
      <div className="px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        <Button kind="main" size="lg" className="w-full text-lg" onClick={props.onPractise}>
          Practise from here
        </Button>
      </div>
    </div>
  );
}

export interface WatchOverMovieProps extends WatchProps {
  /** The controls. While the phone stands, they are under the movie, and not here. */
  shown: boolean;
  /** The line that is spoken now, or "". */
  subtitle: string;
  touch: Briefly["touch"];
}

/** What lies over the movie in Watch: the subtitles, and the controls while the phone lies on its side. */
export function WatchOverMovie({ shown, subtitle, touch, ...props }: WatchOverMovieProps) {
  const { wide } = useVisibleArea();
  if (!wide || !shown) {
    return (
      <p
        className={cx(
          "pointer-events-none absolute inset-x-4",
          wide ? "bottom-[max(0.75rem,env(safe-area-inset-bottom))] text-2xl" : "bottom-2 text-lg",
        )}
      >
        <Spoken>{subtitle}</Spoken>
      </p>
    );
  }
  return (
    <div
      role="group"
      aria-label="Movie player"
      {...touch}
      // A tap between the buttons goes to the movie, and closes them.
      className={cx(
        "pointer-events-none absolute inset-0 flex animate-open flex-col bg-ink/55 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-11 *:shrink-0",
        SAFE_SIDES,
      )}
    >
      <div className="grid flex-1 place-items-center">
        <PlayButtons {...props} />
      </div>
      {/* It has its own place, so the buttons do not move with every line. */}
      {props.subtitles && (
        <p className="flex h-16 flex-col justify-end px-4 text-xl">
          <Spoken>{subtitle}</Spoken>
        </p>
      )}
      <div className="pointer-events-auto px-4">
        <MoviePlace {...props} />
      </div>
      <div className="mt-2 flex gap-2 px-3 *:pointer-events-auto">
        <Options {...props} />
        <Button kind="main" className="ml-auto" onClick={props.onPractise}>
          Practise from here
        </Button>
      </div>
    </div>
  );
}

function Spoken({ children }: { children: string }) {
  return (
    <span className="block text-balance text-center font-lesson leading-normal">
      {children && <span className="box-decoration-clone rounded bg-ink/85 px-2 py-0.5">{children}</span>}
    </span>
  );
}

function PlayButtons({ playing, onPlay, onJumpBy }: WatchProps) {
  return (
    <div className="flex items-center justify-center gap-6 *:pointer-events-auto">
      <PlayerButton size="round" label={`Back ${JUMP_SECONDS} seconds`} onPress={() => onJumpBy(-JUMP_SECONDS)}>
        −{JUMP_SECONDS} s
      </PlayerButton>
      <PlayerButton size="large" label={playing ? "Pause" : "Play"} onPress={onPlay}>
        <PlayIcon playing={playing} className="size-8" />
      </PlayerButton>
      <PlayerButton size="round" label={`Forward ${JUMP_SECONDS} seconds`} onPress={() => onJumpBy(JUMP_SECONDS)}>
        +{JUMP_SECONDS} s
      </PlayerButton>
    </div>
  );
}

function Options({ muted, subtitles, fullScreen, onMute, onSubtitles, onFullScreen }: WatchProps) {
  return (
    <>
      <PlayerButton label="Subtitles" pressed={subtitles} onPress={onSubtitles}>
        Subtitles {subtitles ? "on" : "off"}
      </PlayerButton>
      <PlayerButton label="Mute" pressed={muted} onPress={onMute}>
        <SoundIcon on={!muted} />
        {muted ? "No sound" : "Mute"}
      </PlayerButton>
      {onFullScreen && (
        <PlayerButton label={fullScreen ? "Leave full screen" : "Full screen"} onPress={onFullScreen}>
          {fullScreen ? "Leave full screen" : "Full screen"}
        </PlayerButton>
      )}
    </>
  );
}
