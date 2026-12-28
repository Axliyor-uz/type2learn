"use client";

import { SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { useToday } from "@/hooks/useToday";
import { plural } from "@/lib/format";
import { knownCards, stepsById } from "@/lib/progress";
import { dueCards } from "@/lib/review";
import { useProgress } from "@/store/progress";
import { useLessons } from "./LessonsProvider";

export interface Page {
  href: string;
  label: string;
}

/** Every page with the menu. The key of a page is its number in this list. */
export const PAGES: readonly Page[] = [
  { href: "/", label: "Home" },
  { href: "/lessons", label: "Lessons" },
  { href: "/review", label: "Review" },
  { href: "/writing", label: "My writing" },
  { href: "/stats", label: "Stats" },
  { href: "/import", label: "Import exercise" },
  { href: "/settings", label: "Settings" },
  // At the end, so the numbers of the other pages stay.
  { href: "/movies", label: "Movies" },
  { href: "/rules", label: "Grammar rules" },
];

/** How many words and sentences wait in Review today. */
export function useDue(): number {
  const today = useToday();
  const lessons = useLessons();
  const steps = useMemo(() => stepsById(lessons), [lessons]);
  return useProgress((progress) => dueCards(knownCards(progress, steps), today).length);
}

export function PageList({ pages = PAGES, onChoose }: { pages?: readonly Page[]; onChoose?: () => void }) {
  const path = usePathname();
  const due = useDue();
  return (
    <SideNavSection title="Pages" isHeaderHidden className="pointer-coarse:[&>div:last-child]:gap-2">
      {pages.map((page) => {
        const { href, label } = page;
        const number = PAGES.indexOf(page) + 1;
        return (
          <SideNavItem
            key={href}
            size="md"
            label={label}
            href={href}
            isSelected={path === href}
            onClick={onChoose}
            aria-keyshortcuts={number > 0 ? String(number) : undefined}
            endContent={
              <>
                {href === "/review" && due > 0 && (
                  <span className="mr-2 rounded-full bg-crest px-2 py-0.5 text-xs font-semibold tabular-nums text-ink">
                    <span aria-hidden>{due}</span>
                    <span className="sr-only">{plural(due, "review")} due</span>
                  </span>
                )}
                {number > 0 && (
                  <span aria-hidden className="hidden text-xs tabular-nums text-paper-faint lg:inline pointer-coarse:hidden">
                    {number}
                  </span>
                )}
              </>
            }
          />
        );
      })}
    </SideNavSection>
  );
}
