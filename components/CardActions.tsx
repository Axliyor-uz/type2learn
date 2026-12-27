/**
 * The buttons at the end of a card with padding 6. On a phone they stay in sight at the bottom
 * while the card is on the screen. The card needs `phone:overflow-visible` for that.
 */
export function CardActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 flex flex-wrap gap-3 phone:sticky phone:bottom-0 phone:-mx-6 phone:-mb-6 phone:mt-3 phone:rounded-b-2xl phone:bg-ink-raised phone:px-6 phone:pb-[max(1rem,env(safe-area-inset-bottom))] phone:pt-3 phone:*:grow">
      {children}
    </div>
  );
}
