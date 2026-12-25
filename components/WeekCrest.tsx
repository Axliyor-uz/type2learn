import { addDays, dayDate } from "@/lib/day";
import { cx } from "@/lib/cx";
import type { DayKey } from "@/lib/types";
import { FEATHERS, featherTip, Hoopoe } from "./Hoopoe";

const weekday = (day: DayKey, weekday: "short" | "long") =>
  dayDate(day).toLocaleDateString("en-GB", { weekday });

/**
 * The last seven days as Safar's feathers. The back feather is the oldest day,
 * the front one is today, and a day with practice has ink on its tip.
 */
export function WeekCrest({
  practised,
  today,
  className,
}: {
  practised: ReadonlySet<DayKey>;
  today: DayKey;
  className?: string;
}) {
  const days = Array.from({ length: FEATHERS }, (_, i) => addDays(today, -i));
  const names = days.filter((day) => practised.has(day)).reverse().map((day) => weekday(day, "long"));
  return (
    <Hoopoe
      crest={1}
      ink={days.map((day) => practised.has(day))}
      className={className}
      label={
        names.length > 0
          ? `Practice in the last seven days: ${names.join(", ")}.`
          : "No practice in the last seven days."
      }
    >
      {days.map((day, i) => {
        const { x, y } = featherTip(i, 7);
        const done = practised.has(day);
        return (
          <text
            key={day}
            x={x}
            y={y}
            fontSize="7.500"
            textAnchor={i < 2 ? "start" : i === 2 ? "middle" : "end"}
            dominantBaseline="middle"
            className={cx(done ? "fill-paper" : "fill-paper-faint", (done || i === 0) && "font-semibold")}
          >
            {i === 0 ? "Today" : weekday(day, "short")}
          </text>
        );
      })}
    </Hoopoe>
  );
}
