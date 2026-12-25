import { Button } from "@/components/Button";

export interface StagePanelProps {
  title: string;
  children: React.ReactNode;
  /** The Enter key does the same. */
  main: { label: string; onPress: () => void };
  other?: { label: string; onPress: () => void };
}

/** The calm screen before the first step, and while the round is paused. */
export function StagePanel({ title, children, main, other }: StagePanelProps) {
  return (
    <section className="max-w-xl animate-open text-center">
      <h2 className="text-5xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-4 space-y-1 text-pretty text-lg text-paper-soft">{children}</div>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Button kind="main" shortcut="Enter" className="min-h-13 px-6 text-lg" onClick={main.onPress}>
          {main.label}
        </Button>
        {other && (
          <Button className="min-h-13" onClick={other.onPress}>
            {other.label}
          </Button>
        )}
      </div>
    </section>
  );
}
