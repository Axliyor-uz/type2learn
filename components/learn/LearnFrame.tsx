import { Button } from "@/components/Button";
import { BackLink, SoundsButton } from "@/components/practice/PracticeFrame";
import { VoiceNotice } from "@/components/practice/VoiceNotice";
import type { useSpeaker } from "@/hooks/useSpeaker";

/** The screen around Learn. It looks like practice, but nothing counts here: no time, no score and no steps. */
export function LearnFrame({
  title,
  speaker,
  hint,
  main,
  children,
}: {
  title: string;
  speaker: Pick<ReturnType<typeof useSpeaker>, "status" | "failed">;
  /** What the keys do. Fingers do not see it. */
  hint: string;
  /** null: first the learner has to do something else. */
  main: { label: string; onPress: () => void } | null;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col phone:min-h-[calc(100dvh-env(safe-area-inset-top))]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-5 pt-5 phone:pt-3 sm:px-8">
        <div className="flex min-w-0 items-center gap-4 phone:gap-3">
          <BackLink href="/lessons" label="Lessons" short />
          <h1 className="flex min-w-0 gap-2.5 font-semibold">
            <span className="truncate">{title}</span> <span className="shrink-0 font-normal text-paper-soft">Learn</span>
          </h1>
        </div>
        <SoundsButton className="phone:hidden" />
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-4 pt-6 phone:pt-4 sm:px-8">
        {speaker.status === "none" && (
          <div className="mb-6">
            <VoiceNotice listenOnly={false} />
          </div>
        )}
        {children}
        {speaker.failed && (
          <p role="status" className="mt-4 text-center text-sm text-bad">
            The audio did not play. Try again, or choose another voice in Settings.
          </p>
        )}
      </main>
      <footer className="sticky bottom-0 z-10 mx-auto flex min-h-18 w-full max-w-6xl items-center justify-between gap-6 bg-ink px-5 pb-5 pt-2 phone:min-h-0 phone:bg-transparent phone:bg-linear-to-t phone:from-ink phone:from-75% phone:to-transparent phone:pb-[max(0.75rem,env(safe-area-inset-bottom))] phone:pt-6 sm:px-8">
        <p className="text-sm text-paper-faint phone:hidden pointer-coarse:invisible">{hint}</p>
        {main && (
          <Button kind="main" size="lg" shortcut="Enter" className="text-lg phone:w-full" onClick={main.onPress}>
            {main.label}
          </Button>
        )}
      </footer>
    </div>
  );
}
