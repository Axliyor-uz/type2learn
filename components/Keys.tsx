import { cx } from "@/lib/cx";

/** Key caps: <Keys keys={["Ctrl", ";"]} />. Screen readers get aria-keyshortcuts. */
export function Keys({ keys, className }: { keys: string[]; className?: string }) {
  return (
    <span aria-hidden className={cx("inline-flex gap-1", className)}>
      {keys.map((key) => (
        <kbd
          key={key}
          className="inline-grid h-6 min-w-6 place-items-center rounded-[5px] border border-b-[3px] border-line bg-ink px-1.5 font-sans text-xs font-medium leading-none text-paper-soft"
        >
          {key}
        </kbd>
      ))}
    </span>
  );
}
