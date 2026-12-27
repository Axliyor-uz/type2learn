"use client";

import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { MobileNav } from "@astryxdesign/core/MobileNav";
import { SideNav } from "@astryxdesign/core/SideNav";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useKeys } from "@/hooks/useKeys";
import { APP_NAME } from "@/lib/app";
import { AccountMenu } from "./AccountMenu";
import { Hoopoe } from "./Hoopoe";
import { PageList, PAGES } from "./PageList";
import { TabBar } from "./TabBar";

/** A list on the left on wide screens, a menu button at the top on small ones, and a bar at the bottom on phones. */
export function Nav() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useKeys(Object.fromEntries(PAGES.map(({ href }, i) => [String(i + 1), () => router.push(href)])));

  return (
    <>
      <div className="sticky top-0 hidden h-dvh border-r border-line/50 lg:block">
        <SideNav header={<Logo />} footer={<AccountMenu />} className="h-full">
          <PageList />
        </SideNav>
      </div>
      <header className="flex items-center gap-3 px-5 pt-4 lg:hidden">
        <Logo />
        <div className="ml-auto flex items-center gap-2">
          <AccountMenu compact />
          <IconButton
            label="Open the menu"
            icon={<Icon icon="menu" />}
            variant="ghost"
            onClick={() => setOpen(true)}
            className="max-sm:hidden"
          />
        </div>
      </header>
      <MobileNav isOpen={open} onOpenChange={setOpen} label="Pages">
        <PageList onChoose={() => setOpen(false)} />
      </MobileNav>
      <TabBar />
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
