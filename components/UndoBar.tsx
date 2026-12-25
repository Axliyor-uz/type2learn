"use client";

export interface Removed {
  text: string;
  undo: () => void;
}

/** Says what was removed, and brings it back. It stays until it is closed. */
export function UndoBar({ removed, onClose }: { removed: Removed | null; onClose: () => void }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-10 flex justify-center px-5">
      {removed && (
        <div className="pointer-events-auto flex animate-open items-center gap-1 rounded-xl bg-paper py-1.5 pl-5 pr-2 text-ink shadow-xl shadow-ink">
          <p className="mr-3 text-sm">{removed.text}</p>
          <button
            type="button"
            onClick={() => {
              removed.undo();
              onClose();
            }}
            className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-ink/10"
          >
            Undo
          </button>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-ink/10">
            Close
          </button>
        </div>
      )}
    </div>
  );
}
