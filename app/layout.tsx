import type { Metadata, Viewport } from "next";
import { Commissioner, Gentium_Book_Plus } from "next/font/google";
import { AppSetup } from "@/components/AppSetup";
import { LessonsProvider } from "@/components/LessonsProvider";
import { APP_NAME, APP_TAGLINE } from "@/lib/app";
import { loadLessons } from "@/lib/load-lessons";
import "./globals.css";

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

export const viewport: Viewport = { themeColor: "#121a26", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${commissioner.variable} ${gentium.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <AppSetup />
        <LessonsProvider files={loadLessons()}>{children}</LessonsProvider>
      </body>
    </html>
  );
}
