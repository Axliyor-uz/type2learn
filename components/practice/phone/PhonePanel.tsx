"use client";

import { Button } from "@/components/Button";
import { clock } from "@/lib/format";
import { useSettings } from "@/store/settings";

interface PanelButton {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}

export interface PhonePanelProps {
  /** Without it, the top of the screen says enough. */
  title?: string;
  /** A smaller text over the title. */
  over?: string;
  children: React.ReactNode;
  /** At the bottom, where the thumb is. */
  main: PanelButton;
  others?: readonly PanelButton[];
}

/** The calm screen before the first step, and while the round is paused. */
export function PhonePanel({ title, over, children, main, others = [] }: PhonePanelProps) {
  return (
    <section className="flex h-full animate-open flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 text-center">
        <div className="flex min-h-full flex-col items-center justify-center py-2">
          {over && <p className="text-balance break-words text-paper-soft">{over}</p>}
          {title && <h2 className="mb-3 text-balance text-4xl font-semibold tracking-tight">{title}</h2>}
          <div className="w-full max-w-md space-y-1 text-pretty text-lg leading-snug text-paper-soft">{children}</div>
        </div>
      </div>
      {/* Two short buttons are next to each other. The main one is always the last. */}
      <div className="mx-auto flex w-full max-w-md flex-wrap gap-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        {others.map(({ label, disabled, onPress }) => (
          <Button key={label} size="lg" className="flex-1 basis-auto" disabled={disabled} onClick={onPress}>
            {label}
          </Button>
        ))}
        <Button kind="main" size="lg" className="flex-1 basis-auto text-lg" disabled={main.disabled} onClick={main.onPress}>
          {main.label}
        </Button>
      </div>
    </section>
  );
}

/** What is over the words on a computer. On a phone it is in the pause, so the step has more room. */
export function PauseFacts({ name, seconds, score, combo }: { name: string; seconds: number; score?: number; combo?: number }) {
  const sounds = useSettings((settings) => settings.sounds);
  const facts = [
    { label: "Time", value: clock(seconds) },
    ...(score === undefined ? [] : [{ label: "Score", value: String(score) }]),
    ...(combo === undefined ? [] : [{ label: "Combo", value: String(combo) }]),
  ];
  return (
    <>
      <p className="text-balance break-words">{name}</p>
      <dl className="flex justify-center gap-8 pb-5 pt-5">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm">{label}</dt>
            <dd className="text-3xl font-semibold tabular-nums text-paper">{value}</dd>
          </div>
        ))}
      </dl>
      <Button onClick={() => useSettings.setState({ sounds: !sounds })}>{`Sounds ${sounds ? "on" : "off"}`}</Button>
    </>
  );
}
