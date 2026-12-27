"use client";

import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { MobileNav } from "@astryxdesign/core/MobileNav";
import { SideNav, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useKeys } from "@/hooks/useKeys";
import { useToday } from "@/hooks/useToday";
import { APP_NAME } from "@/lib/app";
import { plural } from "@/lib/format";
import { knownCards, stepsById } from "@/lib/progress";
import { dueCards } from "@/lib/review";
import { useProgress } from "@/store/progress";
import { AccountMenu } from "./AccountMenu";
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
  // At the end, so the numbers of the other pages stay.
  { href: "/movies", label: "Movies" },
];

/** A list on the left on wide screens, a menu button at the top on small ones. */
export function Nav() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useKeys(Object.fromEntries(PAGES.map(({ href }, i) => [String(i + 1), () => router.push(href)])));

  return (
    <>
      <div className="sticky top-0 hidden h-dvh border-r border-line/50 lg:block">
        <SideNav header={<Logo />} footer={<AccountMenu />} className="h-full">
          <Pages />
        </SideNav>
      </div>
      <header className="flex items-center gap-3 px-5 pt-4 lg:hidden">
        <Logo />
        <div className="ml-auto flex items-center gap-2">
          <AccountMenu compact />
          <IconButton label="Open the menu" icon={<Icon icon="menu" />} variant="ghost" onClick={() => setOpen(true)} />
        </div>
      </header>
      <MobileNav isOpen={open} onOpenChange={setOpen} label="Pages">
        <Pages onChoose={() => setOpen(false)} />
      </MobileNav>
    </>
  );
}

function Logo() {
  return (
    <Link href="/" className="inline-flex items-end gap-2.5 rounded-lg lg:px-2 lg:pb-6 lg:pt-5">
      <Hoopoe crest={1} ink={3} className="h-11 w-auto" />
      <span className="pb-0.5 text-xl font-semibold tracking-tight">{APP_NAME}</span>
    </Link>
  );
}

function Pages({ onChoose }: { onChoose?: () => void }) {
  const path = usePathname();
  const today = useToday();
  const lessons = useLessons();
  const steps = useMemo(() => stepsById(lessons), [lessons]);
  const due = useProgress((progress) => dueCards(knownCards(progress, steps), today).length);
  return (
    <SideNavSection title="Pages" isHeaderHidden>
      {PAGES.map(({ href, label }, i) => (
        <SideNavItem
          key={href}
          size="md"
          label={label}
          href={href}
          isSelected={path === href}
          onClick={onChoose}
          aria-keyshortcuts={String(i + 1)}
          endContent={
            <>
              {href === "/review" && due > 0 && (
                <span className="mr-2 rounded-full bg-crest px-2 py-0.5 text-xs font-semibold tabular-nums text-ink">
                  <span aria-hidden>{due}</span>
                  <span className="sr-only">{plural(due, "review")} due</span>
                </span>
              )}
              <span aria-hidden className="hidden text-xs tabular-nums text-paper-faint lg:inline pointer-coarse:hidden">
                {i + 1}
              </span>
            </>
          }
        />
      ))}
    </SideNavSection>
  );
}
