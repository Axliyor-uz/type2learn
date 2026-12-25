"use client";

import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import Link from "next/link";
import { quillcrestTheme } from "@/theme/quillcrest.js";

/** Gives the Astryx components the look of this app, and Next.js links. */
export function DesignSystem({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={quillcrestTheme} mode="dark">
      <LinkProvider component={Link}>{children}</LinkProvider>
    </Theme>
  );
}
