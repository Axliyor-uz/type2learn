import { plural } from "@/lib/format";
import type { PracticeState } from "@/lib/practice";

/** The line under the words: how to play, or what to fix. On a phone it is shorter, and it names no keys. */
export function noteFor(state: PracticeState, input: "words" | "text", phone = false): string {
  if (state.phase !== "fixing") {
    if (phone) return "";
    return input === "words" ? "Space: next word. Enter: check." : "Enter: check.";
  }
  const wrongWords = state.textMarks?.words.filter((word) => !word.ok) ?? [];
  const wrong = input === "words" ? state.marks.filter((mark) => mark === false).length : wrongWords.length;
  const missing = input === "text" && (state.textMarks?.gaps.length ?? 0) > 0;
  if (wrong > 0 && missing) return `Fix ${plural(wrong, "word")}. Something is also missing at the ‸ sign.`;
  if (input === "text" && wrong > 0 && wrongWords.every((word) => word.extra)) {
    return wrong === 1 ? "The red word is one too many. Take it out." : "The red words are too many. Take them out.";
  }
  if (wrong > 0) {
    return `Fix ${plural(wrong, "word")}.${phone ? "" : " Type it again, or use the arrow keys to change letters."}`;
  }
  if (missing) return "Your words are right, but something is missing at the ‸ sign.";
  return phone ? "Check it again." : "Press Enter to check again.";
}
