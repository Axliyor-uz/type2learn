"use client";

import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { useTyping } from "@/hooks/useVisibleArea";
import { cx } from "@/lib/cx";
import { plural } from "@/lib/format";
import { PageList, PAGES, useDue } from "./PageList";

const ICONS = {
  home: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z",
  lessons: "M12 7C10 5.5 7 5 4 5.5v12.5c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5.5C17 5 14 5.5 12 7zm0 0v12.5",
  movies: "M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm5 4v6l5-3z",
  review: "M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9m0-5v5h-5",
  more: "M5.5 12h.01M12 12h.01M18.5 12h.01",
};

const TABS: { href: string; label: string; icon: keyof typeof ICONS }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/lessons", label: "Lessons", icon: "lessons" },
  { href: "/movies", label: "Movies", icon: "movies" },
  { href: "/review", label: "Review", icon: "review" },
];
const MORE = [
  ...PAGES.filter(({ href }) => !TABS.some((tab) => tab.href === href)),
  // On a computer it is a button of its own.
  { href: "/account", label: "Account" },
];

/** The pages at the bottom of a narrow screen, where the thumb is. */
export function TabBar() {
  const path = usePathname();
  const due = useDue();
  const typing = useTyping();
  const [open, setOpen] = useState(false);
  const more = useRef<HTMLButtonElement>(null);
  const look = (active: boolean) =>
    cx(
      "relative flex h-15 min-w-0 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium active:bg-ink-raised",
      active ? "text-crest" : "text-paper-soft",
    );
  return (
    <>
      <nav
        data-tab-bar
        aria-label="Pages"
        // The text that is written needs this room more.
        hidden={typing}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 gap-2 border-t border-line/60 bg-ink px-2 pb-[env(safe-area-inset-bottom)] sm:hidden [&[hidden]]:hidden"
      >
        {TABS.map(({ href, label, icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={look(path === href)}>
            <TabIcon name={icon} />
            {label}
            {href === "/review" && due > 0 && (
              <span className="absolute left-1/2 top-1 ml-2 min-w-5 rounded-full bg-crest px-1 text-center font-semibold tabular-nums text-ink">
                <span aria-hidden>{due > 99 ? "99+" : due}</span>
                <span className="sr-only">, {plural(due, "review")} due</span>
              </span>
            )}
          </Link>
        ))}
        <button
          ref={more}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className={look(MORE.some(({ href }) => href === path))}
        >
          <TabIcon name="more" />
          More
        </button>
      </nav>
      <BottomSheet isOpen={open} onOpenChange={setOpen} label="More pages" height="hug" finalFocusRef={more}>
        <div className="pb-[env(safe-area-inset-bottom)]">
          <PageList pages={MORE} onChoose={() => setOpen(false)} />
        </div>
      </BottomSheet>
    </>
  );
}

function TabIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} strokeWidth={name === "more" ? 3 : 1.75} />
    </svg>
  );
}
