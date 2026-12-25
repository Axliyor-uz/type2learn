import { Nav } from "@/components/Nav";

/** Every page except the practice screen, which has no navigation. */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only z-20 rounded-lg bg-crest px-4 py-2 font-medium text-ink focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
      >
        Skip to the page
      </a>
      <Nav />
      <main id="content" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8 lg:px-12 lg:pt-12">
        {children}
      </main>
    </div>
  );
}
