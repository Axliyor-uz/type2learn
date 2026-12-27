"use client";

import { useRef, type Ref } from "react";
import { useTouch } from "@/hooks/useTouch";
import { Button } from "./Button";

export interface FileInputProps {
  ref: Ref<HTMLInputElement>;
  label: string;
  /** What the browser shows first in its window. Without it, all files. */
  accept?: string;
  onFile: (file: File) => void;
}

/** The hidden part of a file button. Its click() opens the window of the browser. */
export function FileInput({ ref, label, accept, onFile }: FileInputProps) {
  // Some phones show subtitles in grey, and then nobody can open them. The app checks every file.
  const touch = useTouch();
  return (
    <input
      ref={ref}
      type="file"
      accept={touch ? undefined : accept}
      aria-label={label}
      className="hidden"
      onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        // Without this, the same file could not be chosen two times.
        event.currentTarget.value = "";
        if (file) onFile(file);
      }}
    />
  );
}

/** Opens a file from the computer: a JSON file, or what `accept` says. */
export function FileButton({
  children,
  accept = ".json,application/json",
  onFile,
}: {
  children: string;
  accept?: string;
  onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button onClick={() => input.current?.click()}>{children}</Button>
      <FileInput ref={input} label={children} accept={accept} onFile={onFile} />
    </>
  );
}
