export type Shortcut = "replay" | "hint" | "answer";

type Key = Pick<KeyboardEvent, "ctrlKey" | "altKey" | "metaKey" | "shiftKey" | "code" | "key">;

/**
 * Ctrl+' replays, Ctrl+Shift+; gives a hint, Ctrl+; shows the answer.
 *
 * `code` is the place on the keyboard, so this also works with a Russian or
 * Uzbek layout. AltGr counts as Ctrl+Alt on Windows and types normal letters,
 * so anything with Alt is left alone.
 */
export function shortcutOf(event: Key): Shortcut | null {
  if (!event.ctrlKey || event.altKey || event.metaKey) return null;
  if (event.code === "Semicolon") return event.shiftKey ? "hint" : "answer";
  if (event.shiftKey && event.key !== ";") return null;
  if (event.code === "Quote" || event.key === "'") return "replay";
  if (event.key === ";") return "answer";
  return null;
}
