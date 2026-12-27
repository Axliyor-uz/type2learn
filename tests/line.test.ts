import { describe, expect, it } from "vitest";
import { editLine, lineOf, placeAt, positionOf, type Place } from "@/lib/line";

/** A text field like the one of a phone: it changes its text itself, and then the rules look at it. */
function field(words: string[], open = words.map(() => true)) {
  let now = [...words];
  let cursor: Place = { word: Math.max(0, open.indexOf(true)), at: 0 };
  let chosen: { start: number; end: number } | null = null;
  let checks = 0;

  function change(typed: string, cut = 0) {
    const text = lineOf(now, cursor.word);
    const at = positionOf(now, cursor);
    const start = chosen ? chosen.start : at - cut;
    const end = chosen ? chosen.end : at;
    chosen = null;
    if (start < 0 || (typed === "" && start === end)) return;
    const after = text.slice(0, start) + typed + text.slice(end);
    const edit = editLine({ words: now, open, cursor, text: after, position: start + typed.length });
    now = edit.words;
    cursor = edit.cursor;
    if (edit.check) checks++;
  }

  const self = {
    /** One key after the other. */
    type(text: string) {
      for (const letter of text) change(letter);
      return self;
    },
    /** All at once: a suggestion of the keyboard, a paste or the voice. */
    insert(text: string) {
      change(text);
      return self;
    },
    /** Another text in place of the letters before the cursor. */
    correct(letters: number, text: string) {
      change(text, letters);
      return self;
    },
    backspace(times = 1) {
      for (let i = 0; i < times; i++) change("", 1);
      return self;
    },
    tap(word: number, at = now[word].length) {
      cursor = { word, at };
      return self;
    },
    choose(word: number) {
      const start = positionOf(now, { word, at: 0 });
      chosen = { start, end: start + now[word].length };
      cursor = { word, at: now[word].length };
      return self;
    },
    chooseAll() {
      chosen = { start: 0, end: lineOf(now, cursor.word).length };
      return self;
    },
    get words() {
      return now;
    },
    get cursor() {
      return cursor;
    },
    get checks() {
      return checks;
    },
  };
  return self;
}

const empty = (count: number) => Array<string>(count).fill("");

describe("the line as one text", () => {
  it("has two spaces for an empty word", () => {
    expect(lineOf(["Where", "", "you"])).toBe("Where  you");
  });

  it("ends with the last typed word, or with the word of the cursor", () => {
    expect(lineOf(["Where", "", ""])).toBe("Where");
    expect(lineOf(["Where", "", ""], 1)).toBe("Where ");
    expect(lineOf(["", "", ""], 2)).toBe("  ");
  });

  it("finds the same place again", () => {
    const words = ["Where", "", "did", ""];
    for (let word = 0; word < words.length; word++) {
      for (let at = 0; at <= words[word].length; at++) {
        expect(placeAt(words, positionOf(words, { word, at }))).toEqual({ word, at });
      }
    }
    expect(placeAt(words, 100)).toEqual({ word: 3, at: 0 });
  });
});

describe("typing a line", () => {
  it("goes to the next word with a space", () => {
    const line = field(empty(3)).type("Where did");
    expect(line.words).toEqual(["Where", "did", ""]);
    expect(line.cursor).toEqual({ word: 1, at: 3 });
  });

  it("does not count a second space", () => {
    expect(field(empty(3)).type("Where  did").words).toEqual(["Where", "did", ""]);
    expect(field(empty(3)).type("  Where").words).toEqual(["Where", "", ""]);
  });

  it("checks after the last word", () => {
    const line = field(empty(2)).type("Thank you");
    expect(line.checks).toBe(0);
    line.type(" ");
    expect(line.checks).toBe(1);
    expect(line.words).toEqual(["Thank", "you"]);
    expect(line.cursor).toEqual({ word: 1, at: 3 });
  });

  it("checks although another word is still empty", () => {
    expect(field(empty(3)).tap(2).type("me ").checks).toBe(1);
  });

  it("takes a whole word with its space from the keyboard", () => {
    const line = field(empty(3)).type("Whe").correct(3, "Where ").insert("did ");
    expect(line.words).toEqual(["Where", "did", ""]);
    expect(line.cursor).toEqual({ word: 2, at: 0 });
  });

  it("takes words with a space in front, as swiping does", () => {
    const line = field(empty(3)).insert("Where").insert(" did").insert(" you");
    expect(line.words).toEqual(["Where", "did", "you"]);
    expect(line.checks).toBe(0);
  });

  it("puts many words from the voice in their places", () => {
    const line = field(empty(4)).insert("where did you go");
    expect(line.words).toEqual(["where", "did", "you", "go"]);
    expect(line.cursor).toEqual({ word: 3, at: 2 });
  });

  it("leaves out words when there is no place for them", () => {
    const line = field(empty(2)).insert("one two three four");
    expect(line.words).toEqual(["one", "two"]);
    expect(field(["one", "two"]).tap(1).insert(" three").words).toEqual(["one", "two"]);
  });

  it("goes back from an empty word, and then deletes letters", () => {
    const line = field(empty(3)).type("Where ").backspace();
    expect(line.words).toEqual(["Where", "", ""]);
    expect(line.cursor).toEqual({ word: 0, at: 5 });
    expect(line.backspace(2).words).toEqual(["Whe", "", ""]);
  });

  it("never moves the other words", () => {
    const line = field(["Where", "did", "you"]).tap(1).backspace(3);
    expect(line.words).toEqual(["Where", "", "you"]);
    line.backspace();
    expect(line.words).toEqual(["Where", "", "you"]);
    expect(line.cursor).toEqual({ word: 0, at: 5 });
    expect(line.tap(1).type("do").words).toEqual(["Where", "do", "you"]);
  });

  it("does not join two words", () => {
    const line = field(["Where", "did"]).tap(1, 0).backspace();
    expect(line.words).toEqual(["Where", "did"]);
    expect(line.cursor).toEqual({ word: 0, at: 5 });
  });

  it("writes in the middle of a word", () => {
    const line = field(["Whre", "did"]).tap(0, 2).type("e");
    expect(line.words).toEqual(["Where", "did"]);
    expect(line.cursor).toEqual({ word: 0, at: 3 });
    expect(line.backspace().words).toEqual(["Whre", "did"]);
  });

  it("makes two words with a space, when the next place is free", () => {
    const line = field(["Wheredid", "", ""]).tap(0, 5).type(" ");
    expect(line.words).toEqual(["Where", "did", ""]);
    expect(line.cursor).toEqual({ word: 1, at: 0 });
  });

  it("only goes on when the next place is not free", () => {
    const line = field(["Wheredid", "you"]).tap(0, 5).type(" ");
    expect(line.words).toEqual(["Wheredid", "you"]);
    expect(line.cursor).toEqual({ word: 1, at: 3 });
  });

  it("starts at a later word", () => {
    const line = field(empty(4)).tap(2).type("you");
    expect(line.words).toEqual(["", "", "you", ""]);
    expect(line.tap(0).type("Where").words).toEqual(["Where", "", "you", ""]);
  });

  it("deletes everything that is chosen", () => {
    const line = field(["Where", "did", "you"]).chooseAll().backspace();
    expect(line.words).toEqual(["", "", ""]);
    expect(line.cursor).toEqual({ word: 0, at: 0 });
    expect(field(["Where", "did"]).chooseAll().type("a").words).toEqual(["a", ""]);
  });
});

describe("fixing words", () => {
  const words = ["Where", "dit", "you", "puts", "it"];
  const open = [false, true, false, true, false];

  it("writes over the chosen word and goes to the next wrong one", () => {
    const line = field(words, open).choose(1).type("did ");
    expect(line.words).toEqual(["Where", "did", "you", "puts", "it"]);
    expect(line.cursor).toEqual({ word: 3, at: 4 });
    line.choose(3).type("put");
    expect(line.words[3]).toBe("put");
    expect(line.checks).toBe(0);
    expect(line.type(" ").checks).toBe(1);
  });

  it("keeps a chosen word after a space", () => {
    const line = field(words, open).choose(1).type(" ");
    expect(line.words).toEqual(words);
    expect(line.cursor.word).toBe(3);
  });

  it("deletes a chosen word", () => {
    const line = field(words, open).choose(1).backspace();
    expect(line.words).toEqual(["Where", "", "you", "puts", "it"]);
    expect(line.cursor).toEqual({ word: 1, at: 0 });
    // There is no open word before it.
    expect(line.backspace().cursor).toEqual({ word: 1, at: 0 });
    expect(line.words[0]).toBe("Where");
  });

  it("goes back only to a word that is not right yet", () => {
    const line = field(words, open).choose(3).backspace(2);
    expect(line.words[3]).toBe("");
    expect(line.cursor).toEqual({ word: 1, at: 3 });
  });

  it("does not change a right word", () => {
    expect(field(words, open).tap(2).type("x").words).toEqual(words);
    expect(field(words, open).tap(2).backspace().words).toEqual(words);
    expect(field(words, open).chooseAll().backspace().words).toEqual(["Where", "", "you", "", "it"]);
    expect(field(words, open).chooseAll().type("do").words).toEqual(["Where", "do", "you", "", "it"]);
  });

  it("puts more words only in the places that are open", () => {
    expect(field(words, open).choose(1).insert("did put").words).toEqual(["Where", "did", "you", "put", "it"]);
  });

  it("takes a word with its space from the keyboard", () => {
    const line = field(words, open).choose(1).insert("did ");
    expect(line.words[1]).toBe("did");
    expect(line.cursor.word).toBe(3);
  });
});
