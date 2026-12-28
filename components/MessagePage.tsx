import { Hoopoe } from "./Hoopoe";

export interface MessagePageProps {
  title: string;
  text?: string;
  /** How far the crest is open, from 0 to 1. */
  crest?: number;
  /** Buttons to other pages. */
  children: React.ReactNode;
}

/** A full page with the bird, for when there is nothing to practise here. */
export function MessagePage({ title, text, crest = 0, children }: MessagePageProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl animate-open flex-col items-center justify-center px-5 text-center">
      <Hoopoe crest={crest} ink={0} className="h-36 w-auto" />
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{title}</h1>
      {text && <p className="mt-2 text-paper-soft">{text}</p>}
      <div className="mt-7 flex flex-wrap justify-center gap-3">{children}</div>
    </main>
  );
}
