/**
 * The one text field of the phone screen, for the levels with one place for each word.
 * The field holds the whole line as a normal text. A space ends a word, so two spaces are an
 * empty word: "Where  you" has nothing in the second place.
 *
 * A phone changes a text in many ways: letters, whole words, a word with a space, or a long
 * text from the voice. Often it does not say how. So these rules only compare the text before
 * and after.
 */

/** Which word of the line, and after how many letters. */
export interface Place {
  word: number;
  at: number;
}

/** The line as one text. It goes at least to the word with the cursor. */
export function lineOf(words: readonly string[], cursorWord = 0): string {
  const last = Math.max(cursorWord, words.findLastIndex((word) => word !== ""));
  return words.slice(0, last + 1).join(" ");
}

/** The position in the text of the line. */
export function positionOf(words: readonly string[], { word, at }: Place): number {
  return words.slice(0, word).reduce((sum, before) => sum + before.length + 1, at);
}

/** The space after a word belongs to this word. */
export function placeAt(words: readonly string[], position: number): Place {
  let start = 0;
  for (let word = 0; word < words.length; word++) {
    const end = start + words[word].length;
    if (position <= end) return { word, at: Math.max(0, position - start) };
    start = end + 1;
  }
  const last = words.length - 1;
  return { word: last, at: words[last].length };
}

export interface LineChange {
  words: readonly string[];
  /** Right words are closed. Nothing changes them. */
  open: readonly boolean[];
  /** Where the cursor was. */
  cursor: Place;
  /** The text of the field now, and where the cursor is in it. */
  text: string;
  position: number;
}

export interface LineEdit {
  words: string[];
  cursor: Place;
  /** The cursor went to another word: after a space, or back from an empty word. */
  moved: boolean;
  /** Space after the last word checks the line. */
  check: boolean;
}

/** What the learner wanted, when the text of the field changed. */
export function editLine({ words, open, cursor, text, position }: LineChange): LineEdit {
  const before = lineOf(words, cursor.word);
  const { start, end, typed } = difference(before, text, position);
  const from = placeAt(words, start);
  const to = placeAt(words, end);
  const next = [...words];
  const nextOpen = (word: number) => open.findIndex((isOpen, i) => i > word && isOpen);
  const stay: LineEdit = { words: next, cursor, moved: false, check: false };

  /** To the next word that is not right yet. After the last one, the line is checked. */
  const goOn = (word: number, here: Place): LineEdit => {
    const target = nextOpen(word);
    if (target === -1) return { words: next, cursor: here, moved: false, check: true };
    return { words: next, cursor: { word: target, at: next[target].length }, moved: true, check: false };
  };

  // Only a space between two words was deleted. The words keep their places.
  if (typed === "" && start < end && before.slice(start, end).trim() === "") {
    const target = open.findLastIndex((isOpen, i) => i < to.word && isOpen);
    return target === -1 ? stay : { ...stay, cursor: { word: target, at: words[target].length }, moved: true };
  }

  const first = open.findIndex((isOpen, i) => i >= from.word && i <= to.word && isOpen);
  if (first === -1) return stay;
  const at = first === from.word ? from.at : 0;

  if (typed !== "" && typed.trim() === "") {
    // In an empty word, it is usually a second space by accident.
    if (words[first] === "") return stay;
    const target = nextOpen(first);
    if (start === end && at > 0 && at < words[first].length && target !== -1 && words[target] === "") {
      // A space in the middle makes two words, when the next place is free.
      next[target] = words[first].slice(at);
      next[first] = words[first].slice(0, at);
      return { words: next, cursor: { word: target, at: 0 }, moved: false, check: false };
    }
    // A chosen word stays, although a normal text field would put the space in its place.
    return goOn(first, { word: first, at });
  }

  for (let i = first; i <= to.word; i++) {
    if (open[i]) next[i] = words[i].slice(0, i === from.word ? from.at : 0) + words[i].slice(i === to.word ? to.at : words[i].length);
  }
  if (typed === "") return { ...stay, cursor: { word: first, at } };

  // More words at once go to the next places. What does not fit is left out.
  const parts = typed.trim().split(/\s+/);
  let word = first;
  let here = at;
  if (/^\s/.test(typed) && next[first] !== "") {
    const target = nextOpen(first);
    if (target === -1) return { ...stay, cursor: { word: first, at: here } };
    word = target;
    next[word] = parts[0];
    here = parts[0].length;
  } else {
    next[word] = next[word].slice(0, at) + parts[0] + next[word].slice(at);
    here = at + parts[0].length;
  }
  for (const part of parts.slice(1)) {
    const target = nextOpen(word);
    if (target === -1) break;
    word = target;
    next[word] = part;
    here = part.length;
  }
  const last = { word, at: here };
  return /\s$/.test(typed) ? goOn(word, last) : { ...stay, cursor: last };
}

/** Which part of the old text went away, and what came in its place. */
function difference(before: string, after: string, position: number): { start: number; end: number; typed: string } {
  const shorter = Math.min(before.length, after.length);
  // The new letters are in front of the cursor, so the text after it is the old one.
  let tail = after.length - position;
  if (tail > shorter || before.slice(before.length - tail) !== after.slice(position)) {
    tail = 0;
    while (tail < shorter && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  }
  let start = 0;
  while (start < shorter - tail && before[start] === after[start]) start++;
  return { start, end: before.length - tail, typed: after.slice(start, after.length - tail) };
}
