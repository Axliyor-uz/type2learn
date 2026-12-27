"use client";

import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { SelectableCardGroup } from "@astryxdesign/core/SelectableCardGroup";
import { useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { SmallButton } from "@/components/SmallButton";
import { Timeline } from "@/components/Timeline";
import { MODE_INFO, MOVIE_ABOUT } from "@/lib/modes";
import { lastMinutes, moveTime, partName, type Round } from "@/lib/movies";
import { aboutRound, EndingRound, goesOn, OtherFile, type MovieStartProps } from "../MovieStart";
import { JUMP_SECONDS } from "../PlayerBar";
import { clockOf } from "./PhoneMovie";
import { PhonePanel } from "./PhonePanel";

/** The screen before a round on a phone. The movie is over it, and the two ways to go on are always at the bottom. */
export function PhoneMovieStart({ movie, mode, file, choice, onBegin, onWatch, onAgain, onOpenFile, onShow }: MovieStartProps) {
  const { own, part, round } = choice;
  const about = <p>{MOVIE_ABOUT[mode]}</p>;
  return (
    <PhonePanel
      title={file ? undefined : MODE_INFO[mode].name}
      others={file ? [{ label: "Watch", onPress: onWatch }] : []}
      main={{
        label: !file ? "Open the movie file" : goesOn(choice) ? "Continue" : "Practise",
        disabled: file !== null && !round,
        onPress: onBegin,
      }}
    >
      <div className="flex flex-col items-center gap-3 text-base">
        {!own && about}
        <Choice
          label="What to practise"
          hideLabel
          value={own ? "times" : "part"}
          options={[
            { value: "part", label: partName(movie, part.part!) },
            { value: "times", label: "Choose the times" },
          ]}
          onChange={(value) => {
            choice.setOwn(value === "times");
            if (value === "times") onShow(choice.start);
          }}
        />
        {own && <Times movie={movie} choice={choice} onShow={onShow} />}
        <div>
          <p aria-live="polite">{aboutRound(choice)}</p>
          <EndingRound choice={choice} />
        </div>
        {file && goesOn(choice) && <Button onClick={onAgain}>Start this round again</Button>}
        {own && about}
        {file ? (
          <div className="flex max-w-full flex-col items-center text-sm">
            <OtherFile movie={movie} file={file} />
            <span className="max-w-full truncate">{file.name}</span>
            <SmallButton label="Open another file" onClick={onOpenFile}>
              Open another file
            </SmallButton>
          </div>
        ) : movie.file ? (
          <p>
            Open <b className="break-words font-semibold text-paper">{movie.file.name}</b>. It must be on this device, best as
            an .mp4 file. A browser forgets the file when the page is closed or loaded again.
          </p>
        ) : (
          <p>Open the movie file on this device, best as an .mp4 file. It stays here: nothing is sent.</p>
        )}
      </div>
    </PhonePanel>
  );
}

type Which = "start" | "stop";
type Two = Pick<Round, Which>;

/** The two times as large numbers. One of them is active, and the timeline and the buttons move it. */
function Times({ movie, choice, onShow }: Pick<MovieStartProps, "movie" | "choice" | "onShow">) {
  const { start, stop, end, finished, setTimes } = choice;
  const [active, setActive] = useState<Which>("start");
  /** The times before the finger came down. A time that was pushed away comes back with the finger. */
  const before = useRef<Two | null>(null);

  function choose(which: Which) {
    setActive(which);
    onShow(choice[which]);
  }
  function put(times: Two, which: Which) {
    before.current = null;
    setActive(which);
    setTimes(times);
    onShow(times[which]);
  }
  /** While the finger moves. */
  function drag(which: Which, ms: number) {
    before.current ??= { start, stop };
    const times = moveTime(before.current, which, ms, end);
    setTimes(times);
    onShow(times[which]);
  }
  function letGo(which: Which, ms: number) {
    put(moveTime(before.current ?? { start, stop }, which, ms, end), which);
  }
  function take(which: Which) {
    before.current = null;
    setActive(which);
  }
  const jump = (seconds: number) => moveTime({ start, stop }, active, choice[active] + seconds * 1000, end);

  return (
    <div className="@container w-full space-y-2">
      <SelectableCardGroup
        label="The time that you move"
        isLabelHidden
        value={active}
        onChange={(which) => choose(which as Which)}
        controlClassName="grid grid-cols-2 gap-2"
      >
        <TimeCard value="start" label="Start" at={start} />
        <TimeCard value="stop" label="Stop" at={stop} />
      </SelectableCardGroup>
      <Timeline
        length={end}
        finished={finished}
        active={active === "start" ? 0 : 1}
        handles={[
          {
            label: "Start of the round",
            at: start,
            onTake: () => take("start"),
            onMove: (ms) => drag("start", ms),
            onLetGo: (ms) => letGo("start", ms),
          },
          {
            label: "Stop of the round",
            at: stop,
            onTake: () => take("stop"),
            onMove: (ms) => drag("stop", ms),
            onLetGo: (ms) => letGo("stop", ms),
          },
        ]}
      />
      <div className="grid grid-cols-2 gap-2 @min-[25rem]:flex @min-[25rem]:*:flex-auto">
        {[-JUMP_SECONDS, JUMP_SECONDS].map((seconds) => (
          <Button
            key={seconds}
            label={`${seconds < 0 ? "−" : "+"}${JUMP_SECONDS} s: move the ${active}`}
            disabled={jump(seconds)[active] === choice[active]}
            onClick={() => put(jump(seconds), active)}
          >
            {`${seconds < 0 ? "−" : "+"}${JUMP_SECONDS} s`}
          </Button>
        ))}
        <Button onClick={() => put(lastMinutes(movie, end), "start")}>Last 20 minutes</Button>
        <Button onClick={() => put({ start, stop: end }, "start")}>To the end</Button>
      </div>
    </div>
  );
}

function TimeCard({ value, label, at }: { value: Which; label: string; at: number }) {
  return (
    <SelectableCard value={value} label={`${label}: ${clockOf(at)}`} padding={2} renderIndicator={() => null}>
      <span className="block text-sm text-paper-soft">{label}</span>
      <span className="block text-3xl font-semibold leading-tight tabular-nums text-paper">{clockOf(at)}</span>
    </SelectableCard>
  );
}
