"use client";

import { Card } from "@astryxdesign/core/Card";
import { Button } from "./Button";

export interface Removed {
  text: string;
  undo: () => void;
}

/** Says what was removed, and brings it back. It stays until it is closed. */
export function UndoBar({ removed, onClose }: { removed: Removed | null; onClose: () => void }) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom),calc(var(--bottom-bar)+0.75rem))] z-10 flex justify-center px-5"
    >
      {removed && (
        <Card padding={0} elevation="high" className="pointer-events-auto animate-open bg-ink-high">
          <div className="flex items-center gap-1 py-1.5 pl-5 pr-2 *:shrink-0 pointer-coarse:gap-2">
            <p className="mr-3 min-w-0 shrink! break-words text-sm">{removed.text}</p>
            <Button
              size="sm"
              onClick={() => {
                removed.undo();
                onClose();
              }}
            >
              Undo
            </Button>
            <Button kind="quiet" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
