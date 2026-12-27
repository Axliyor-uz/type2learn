// First: it says in which order the style layers win.
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Commissioner, Gentium_Book_Plus } from "next/font/google";
import { AppSetup } from "@/components/AppSetup";
import { DesignSystem } from "@/components/DesignSystem";
import { LessonsProvider } from "@/components/LessonsProvider";
import { APP_NAME, APP_TAGLINE } from "@/lib/app";
import { loadLessons } from "@/lib/load-lessons";

const commissioner = Commissioner({
  subsets: ["latin"],
  variable: "--font-commissioner",
});

// Gentium has every phonetic symbol, so IPA never falls back to another font.
const gentium = Gentium_Book_Plus({
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-gentium",
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: `${APP_TAGLINE} English practice for Uzbek speakers.`,
};

export const viewport: Viewport = {
  themeColor: "#121a26",
  colorScheme: "dark",
  // The page also goes under the notch of a phone. The styles keep the texts and buttons out of there.
  viewportFit: "cover",
  // On Android the keyboard makes the page lower. It does not lie over the bottom of it.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${commissioner.variable} ${gentium.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <DesignSystem>
          <AppSetup />
          <LessonsProvider files={loadLessons()}>{children}</LessonsProvider>
        </DesignSystem>
      </body>
    </html>
  );
}
