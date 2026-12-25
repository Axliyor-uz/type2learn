"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { useKeys } from "@/hooks/useKeys";
import { useToday } from "@/hooks/useToday";
import { APP_NAME } from "@/lib/app";
import { cx } from "@/lib/cx";
import { plural } from "@/lib/format";
import { knownCards, stepsById } from "@/lib/progress";
import { dueCards } from "@/lib/review";
import { useProgress } from "@/store/progress";
import { Hoopoe } from "./Hoopoe";
import { useLessons } from "./LessonsProvider";

const PAGES = [
  { href: "/", label: "Home" },
  { href: "/lessons", label: "Lessons" },
  { href: "/review", label: "Review" },
  { href: "/writing", label: "My writing" },
  { href: "/stats", label: "Stats" },
  { href: "/import", label: "Import exercise" },
  { href: "/settings", label: "Settings" },
];

/** A list on the left on wide screens, a row at the top on small ones. */
export function Nav() {
  const path = usePathname();
  const router = useRouter();
  const today = useToday();
  const lessons = useLessons();
  const steps = useMemo(() => stepsById(lessons), [lessons]);
  const due = useProgress((progress) => dueCards(knownCards(progress, steps), today).length);
  useKeys(Object.fromEntries(PAGES.map(({ href }, i) => [String(i + 1), () => router.push(href)])));

  return (
    <header className="px-5 pt-5 lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-line/50 lg:px-4 lg:pt-8">
      <Link href="/" className="inline-flex items-end gap-2.5 rounded-lg lg:px-2">
        <Hoopoe crest={1} ink={3} className="h-11 w-auto" />
        <span className="pb-0.5 text-xl font-semibold tracking-tight">{APP_NAME}</span>
      </Link>
      <nav aria-label="Pages" className="-mx-3 mt-4 lg:mx-0 lg:mt-8">
        <ul className="flex flex-wrap gap-1 lg:flex-col">
          {PAGES.map(({ href, label }, i) => {
            const current = path === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  aria-keyshortcuts={String(i + 1)}
                  className={cx(
                    "flex h-10 items-center gap-2 rounded-lg px-3 text-[0.9375rem] transition-colors",
                    current
                      ? "bg-ink-raised font-semibold text-paper"
                      : "text-paper-soft hover:bg-ink-raised hover:text-paper",
                  )}
                >
                  {label}
                  {href === "/review" && due > 0 && (
                    <span className="rounded-full bg-crest px-2 py-0.5 text-xs font-semibold tabular-nums text-ink">
                      <span aria-hidden>{due}</span>
                      <span className="sr-only">{plural(due, "review")} due</span>
                    </span>
                  )}
                  <span aria-hidden className="ml-auto hidden text-xs tabular-nums text-paper-faint lg:inline">
                    {i + 1}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
