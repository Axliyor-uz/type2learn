"use client";

import { useEffect, useState } from "react";
import { useKeys } from "@/hooks/useKeys";
import { cx } from "@/lib/cx";
import { copyText } from "@/lib/files";
import { Button } from "./Button";
import { OnTouch } from "./OnTouch";

const SHOWN_MS = 2500;

export interface CopyButtonProps {
  text: string;
  children: string;
  /** Keys do nothing while the cursor is in a text box. */
  showKey?: boolean;
  /** One of many on the page, so it is small and has no key. */
  small?: boolean;
}

/** Copies a text for another app, and says so. The C key does the same. */
export function CopyButton({ text, children, showKey = false, small = false }: CopyButtonProps) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const copied = result === "copied";

  const copy = async () => setResult((await copyText(text)) ? "copied" : "failed");
  useKeys({ c: small ? undefined : copy });

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setResult(null), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <div>
      <Button
        kind={small ? "normal" : "main"}
        size={small ? "sm" : undefined}
        shortcut={showKey ? "C" : undefined}
        onClick={copy}
        // Both texts are in one place, so the button keeps its size.
        content={
          <span className="grid text-center *:[grid-area:1/1]">
            <span className={cx(copied && "opacity-0")}>{children}</span>
            <span aria-hidden className={cx(!copied && "opacity-0")}>
              Copied
            </span>
          </span>
        }
      >
        {children}
      </Button>
      <p role="status" className={result === "failed" ? "mt-2 text-sm text-bad" : "sr-only"}>
        {copied && "Copied"}
        {result === "failed" && (
          <>
            The browser did not copy it.{" "}
            <OnTouch say="Hold your finger on the text, select it, and copy it.">Select the text and press Ctrl + C.</OnTouch>
          </>
        )}
      </p>
    </div>
  );
}
