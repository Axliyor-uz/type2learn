import { SoundWave } from "@/components/practice/SoundWave";
import { cx } from "@/lib/cx";
import type { Learn } from "@/lib/lesson-file";
import { Marked } from "./Marked";

/** The rule without long words about it: examples with their Uzbek, and the forms. */
export function Rule({
  learn: { examples, table },
  speaking,
  onListen,
}: {
  learn: Learn;
  /** The number of the example that the voice reads now. */
  speaking: number | null;
  onListen: (index: number) => void;
}) {
  return (
    <div className="min-w-0">
      <ul className="-mx-3 -mt-2 space-y-1">
        {examples.map(({ english, uzbek }, i) => (
          <li key={i}>
            <button
              type="button"
              aria-keyshortcuts={String(i + 1)}
              onClick={() => onListen(i)}
              className="flex w-full items-center gap-4 rounded-lg px-3 py-2 text-left transition-colors hover:bg-ink-raised"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-pretty font-lesson text-2xl leading-snug phone:text-xl">
                  <Marked text={english} />
                </span>
                <span lang="uz" className="mt-0.5 block text-pretty text-paper-soft">
                  {uzbek}
                </span>
              </span>
              <SoundWave active={speaking === i} className={cx("h-4 w-5 shrink-0", speaking === i ? "text-crest" : "text-paper-faint")} />
            </button>
          </li>
        ))}
      </ul>
      {table && (
        <table className="mt-5 w-full border-t border-line">
          <tbody className="divide-y divide-line">
            {table.map((row, i) => (
              <tr key={i} className="align-baseline">
                {row.map((cell, j) => (
                  <td key={j} className={cx("py-2 pr-4 last:pr-0", j === 0 ? "text-paper-soft" : "font-lesson text-xl")}>
                    <Marked text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
