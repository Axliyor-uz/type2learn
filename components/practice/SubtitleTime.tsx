import { Button } from "@/components/Button";
import { shiftText } from "@/lib/movies";

const MOVES = [-1000, -100, 100, 1000];

/** The correction for subtitles that are too early or too late. */
export function SubtitleTime({ shift, onMove, onTest }: { shift: number; onMove: (ms: number) => void; onTest: () => void }) {
  const buttons = (moves: number[]) =>
    moves.map((ms) => (
      <Button key={ms} size="sm" label={`${shiftText(ms)}: move the subtitles`} onClick={() => onMove(ms)}>
        {shiftText(ms)}
      </Button>
    ));
  return (
    <>
      <div role="group" aria-label="Time of the subtitles" className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span className="mr-1 text-sm text-paper-soft phone:mr-0 phone:w-full">Subtitles</span>
        {buttons(MOVES.filter((ms) => ms < 0))}
        <output className="w-16 text-sm font-semibold tabular-nums phone:w-11">{shiftText(shift)}</output>
        {buttons(MOVES.filter((ms) => ms > 0))}
        <Button size="sm" onClick={onTest}>
          Play this line
        </Button>
      </div>
      <p className="mt-2 text-pretty text-sm text-paper-soft">
        Does the movie stop before the end of the line? Press +. Does it stop too late? Press −.
      </p>
    </>
  );
}
