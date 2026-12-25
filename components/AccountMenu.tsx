"use client";

import { Avatar } from "@astryxdesign/core/Avatar";
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from "@astryxdesign/core/DropdownMenu";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { cx } from "@/lib/cx";
import { signIn, signOut, startAccount, useAccount } from "@/store/account";
import { Button, ButtonLink } from "./Button";

/** Who is signed in, on every page with the menu. `compact` shows only the picture. */
export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { status, account } = useAccount();
  useEffect(startAccount, []);

  if (status === "starting") return <Skeleton width={compact ? 44 : "100%"} height={44} />;
  if (!account) {
    // Without Firebase, or when it did not start, the page says what to do.
    if (status !== "out") {
      return (
        <ButtonLink href="/account" className={cx(!compact && "w-full")}>
          Account
        </ButtonLink>
      );
    }
    return (
      <Button
        className={cx(!compact && "w-full")}
        onClick={async () => {
          if (!(await signIn())) router.push("/account");
        }}
      >
        Sign in
      </Button>
    );
  }

  return (
    <DropdownMenu
      placement={compact ? "below" : "above"}
      alignment={compact ? "end" : "start"}
      menuWidth={232}
      renderTrigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={`Account: ${account.name}`}
          className={cx(
            "flex items-center gap-3 rounded-lg text-left transition-colors hover:bg-ink-raised aria-expanded:bg-ink-raised",
            compact ? "p-1" : "w-full p-2",
          )}
        >
          <Avatar src={account.photo ?? undefined} name={account.name} size="md" tooltip={false} />
          {!compact && (
            <span className="min-w-0">
              <span className="block truncate text-[0.9375rem] font-semibold">{account.name}</span>
              <span className="block truncate text-xs text-paper-soft">{account.email}</span>
            </span>
          )}
        </button>
      )}
    >
      <DropdownMenuItem label="Account and saving" onClick={() => router.push("/account")} />
      <DropdownMenuItem label="Use another account" onClick={() => void signIn().then((ok) => ok || router.push("/account"))} />
      <DropdownMenuDivider />
      <DropdownMenuItem label="Sign out" onClick={() => void signOut()} />
    </DropdownMenu>
  );
}
