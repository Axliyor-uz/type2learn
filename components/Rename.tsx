"use client";

import { TextInput } from "@astryxdesign/core/TextInput";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

export const NOT_SAVED = "This browser could not save it, so nothing changed. Its storage is full or turned off.";

export interface RenameProps {
  title: string;
  /** The answer is false when the browser could not save it. */
  onSave: (title: string) => boolean;
  onClose: () => void;
}

/** A field for a new name, in place of the old one in a list. */
export function Rename({ title: before, onSave, onClose }: RenameProps) {
  const [title, setTitle] = useState(before);
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const name = title.trim();
  useEffect(() => field.current?.select(), []);

  function save() {
    if (name === "") return;
    if (onSave(name)) onClose();
    else setFailed(true);
  }

  return (
    <div className="flex w-full flex-wrap gap-3">
      <TextInput
        ref={field}
        label="New name"
        isLabelHidden
        value={title}
        onChange={setTitle}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") {
            event.preventDefault();
            save();
          } else if (event.key === "Escape") {
            onClose();
          }
        }}
        autoComplete="off"
        containerClassName="min-w-0 flex-1 basis-72"
      />
      <Button kind="main" shortcut="Enter" onClick={save} disabled={name === ""}>
        Save
      </Button>
      <Button shortcut="Esc" onClick={onClose}>
        Cancel
      </Button>
      {failed && (
        <p role="alert" className="w-full text-sm text-bad">
          {NOT_SAVED}
        </p>
      )}
    </div>
  );
}
