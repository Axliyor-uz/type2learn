/**
 * The most important button of a page, on a phone: always in sight at the bottom, where the
 * thumb is. It is the last thing in the page. On a computer the button has its own place.
 */
export function ThumbBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 hidden bg-linear-to-t from-ink from-75% to-transparent px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-6 *:w-full phone:block sm:-mx-8 sm:px-8">
      {children}
    </div>
  );
}
