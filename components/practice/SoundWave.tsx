import { cx } from "@/lib/cx";

const HEIGHTS = [45, 80, 100, 65, 35];

/** Five bars that move while the voice speaks. */
export function SoundWave({ active, className }: { active: boolean; className?: string }) {
  return (
    <span aria-hidden className={cx("inline-flex items-center gap-[12%]", className)}>
      {HEIGHTS.map((height, i) => (
        <span
          key={i}
          className={cx("w-[12%] rounded-full bg-current", active && "animate-wave")}
          style={{ height: `${active ? height : height * 0.45}%`, animationDelay: `${i * -170}ms` }}
        />
      ))}
    </span>
  );
}
