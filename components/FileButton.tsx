"use client";

import { useRef } from "react";
import { Button } from "./Button";

/** Opens a JSON file from the computer. */
export function FileButton({ children, onFile }: { children: string; onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button onClick={() => input.current?.click()}>{children}</Button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label={children}
        className="hidden"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          // Without this, the same file could not be chosen two times.
          event.currentTarget.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}
