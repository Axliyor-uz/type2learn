/**
 * The most important button of a page, on a phone: always in sight at the bottom, where the
 * thumb is. It is the last thing in the page. On a computer the button has its own place.
 */
export function ThumbBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-(--bottom-bar) z-10 -mx-5 mt-auto hidden bg-linear-to-t from-ink from-75% to-transparent px-5 pb-[max(0.75rem,calc(env(safe-area-inset-bottom)-var(--bottom-bar)))] pt-6 *:w-full phone:block sm:-mx-8 sm:px-8">
      {children}
    </div>
  );
}
