import { describe, expect, it } from "vitest";
import {
  checkText,
  checkWords,
  hintText,
  isFullHint,
  moveMarks,
  nextWord,
  normalizeWord,
  splitWords,
} from "@/lib/answer";

const right = (typed: string, answers: string | string[], contractions = false) =>
  checkText(typed, [answers].flat(), { contractions }).correct;
const marks = (typed: string, answer: string, contractions = false) =>
  checkText(typed, [answer], { contractions }).words.map((word) => [typed.slice(word.start, word.end), word.ok]);

describe("normalizeWord", () => {
  it("ignores capital letters and punctuation", () => {
    expect(normalizeWord("Team.")).toBe("team");
    expect(normalizeWord("“Hello,”")).toBe("hello");
    expect(normalizeWord("...")).toBe("");
  });

  it("treats every kind of apostrophe as the same one", () => {
    for (const typed of ["don't", "don’t", "don‘t", "donʼt", "don`t", "don´t"]) {
      expect(normalizeWord(typed)).toBe("don't");
    }
  });

  it("keeps apostrophes inside a word, because they change the meaning", () => {
    expect(normalizeWord("it's")).not.toBe(normalizeWord("its"));
    expect(normalizeWord("we're")).not.toBe(normalizeWord("were"));
  });
});

describe("splitWords", () => {
  it("keeps punctuation apart from the word", () => {
    expect(splitWords("Well, I’m “ready”.")).toEqual([
      { before: "", text: "Well", after: ",", key: "well" },
      { before: "", text: "I’m", after: "", key: "i'm" },
      { before: "“", text: "ready", after: "”.", key: "ready" },
    ]);
  });

  it("does not make a slot for a lone dash", () => {
    const words = splitWords("Safar – a bird");
    expect(words.map((word) => word.text)).toEqual(["Safar", "a", "bird"]);
    expect(words[0].after).toBe(" –");
  });

  it("keeps a word with a hyphen in one piece", () => {
    expect(splitWords("a part-time job").map((word) => word.text)).toEqual(["a", "part-time", "job"]);
  });

  it("returns nothing for an empty sentence", () => {
    expect(splitWords("  ")).toEqual([]);
  });
});

describe("checkWords", () => {
  const answer = splitWords("I worked in a small team.");

  it("accepts any capital letters and punctuation", () => {
    expect(checkWords(["i", "WORKED", "in,", "a", "Small", "team"], answer)).toEqual(
      Array(6).fill(true),
    );
  });

  it("marks only the wrong words", () => {
    expect(checkWords(["I", "work", "in", "the", "small", "team"], answer)).toEqual([
      true, false, true, false, true, true,
    ]);
  });

  it("marks empty and missing words as wrong", () => {
    expect(checkWords(["I", "", "in"], answer)).toEqual([true, false, true, false, false, false]);
  });
});

describe("checkText", () => {
  it("accepts the right sentence with other capital letters, spaces and punctuation", () => {
    expect(right("  i worked  in a small TEAM ", "I worked in a small team.")).toBe(true);
    expect(right("I don’t know", "I don't know.")).toBe(true);
  });

  it("never accepts an empty answer", () => {
    expect(right("", "team")).toBe(false);
    expect(right(" ... ", "team")).toBe(false);
  });

  it("marks only the wrong words, with their place in the text", () => {
    expect(marks("I work in the small team", "I worked in a small team.")).toEqual([
      ["I", true], ["work", false], ["in", true], ["the", false], ["small", true], ["team", true],
    ]);
  });

  it("keeps the words after a missing word correct", () => {
    const check = checkText("I worked in small team", ["I worked in a small team."]);
    expect(check.correct).toBe(false);
    expect(check.words.every((word) => word.ok)).toBe(true);
    expect(check.missing).toBe(1);
    expect(check.found).toEqual([true, true, true, false, true, true]);
  });

  it("marks an extra word as wrong", () => {
    expect(marks("I am worked in a small team", "I worked in a small team.")).toEqual([
      ["I", true], ["am", false], ["worked", true], ["in", true], ["a", true], ["small", true], ["team", true],
    ]);
  });

  it("knows if a wrong word is too many or only wrong", () => {
    const extra = (typed: string, answer: string, contractions = false) =>
      checkText(typed, [answer], { contractions }).words.filter((word) => !word.ok).map((word) => word.extra);
    expect(extra("I am worked in a very small team", "I worked in a small team.")).toEqual([true, true]);
    expect(extra("I work in the small team", "I worked in a small team.")).toEqual([false, false]);
    expect(extra("I'm worked in a small team", "I worked in a small team.", true)).toEqual([false]); // half of it is right
  });

  it("sees two words in the wrong order", () => {
    expect(right("I early wake up", "I wake up early.")).toBe(false);
  });

  it("uses the closest accepted answer", () => {
    const answers = ["I wake up early on weekdays.", "On weekdays, I wake up early."];
    const check = checkText("On weekday I wake up early", answers);
    expect(check.answer).toBe(answers[1]);
    expect(check.words.filter((word) => !word.ok)).toHaveLength(1);
    expect(right("on weekdays i wake up early", answers)).toBe(true);
  });

  it("accepts a hyphen, a space or nothing in words like check-in", () => {
    for (const typed of ["the check-in desk", "the check in desk", "the checkin desk"]) {
      expect(right(typed, "the check-in desk")).toBe(true);
    }
    expect(right("a part time job", "a part-time job")).toBe(true);
    expect(right("a part-time job", "a part time job")).toBe(true);
  });

  it("keeps short and full forms apart in dictation", () => {
    expect(right("I am ready", "I'm ready.")).toBe(false);
  });

  it("accepts short and full forms in translation", () => {
    const same: [string, string][] = [
      ["I am ready", "I'm ready."],
      ["I'm ready", "I am ready."],
      ["It has been a year", "It's been a year."],
      ["It is late", "It's late."],
      ["Let us start", "Let's start."],
      ["I would like tea", "I'd like tea."],
      ["We do not know", "We don't know."],
      ["I cannot swim", "I can't swim."],
      ["I can not swim", "I cannot swim."],
      ["She will not come", "She won't come."],
      ["They have left", "They've left."],
    ];
    for (const [typed, answer] of same) expect([typed, right(typed, answer, true)]).toEqual([typed, true]);
    expect(right("I was ready", "I'm ready.", true)).toBe(false);
    expect(right("Its late", "It's late.", true)).toBe(false);
  });

  it("marks the whole short form when one half is wrong", () => {
    const check = checkText("I'm go home", ["I will go home."], { contractions: true });
    expect(check.words.map((word) => word.ok)).toEqual([false, true, true]);
  });

  it("knows no special words", () => {
    // "constructor" is also a name inside JavaScript, so it is easy to get wrong.
    for (const contractions of [true, false]) {
      expect(marks("the constructor makes objects", "The constructor makes an object.", contractions)).toEqual([
        ["the", true], ["constructor", true], ["makes", true], ["objects", false],
      ]);
      expect(right("the constructer", "The constructor.", contractions)).toBe(false);
    }
  });

  it("needs an accepted answer", () => {
    expect(() => checkText("team", [])).toThrow();
  });
});

describe("missing words", () => {
  const gaps = (typed: string, answer: string) => checkText(typed, [answer]).gaps;

  it("says where something is missing", () => {
    expect(gaps("I worked in small team", "I worked in a small team.")).toEqual([11]); // after "in"
    expect(gaps("worked in a small team", "I worked in a small team.")).toEqual([0]);
    expect(gaps("I worked in a", "I worked in a small team.")).toEqual([13]); // one place, two words
    expect(gaps("I worked in the small team", "I worked in a small team.")).toEqual([]);
  });
});

describe("moveMarks", () => {
  const before = "I work in smol team";
  const marks = { ...checkText(before, ["I worked in a small team."]) };
  const after = (text: string) => {
    const moved = moveMarks(marks, before, text);
    return {
      words: moved.words.map((word) => `${text.slice(word.start, word.end)}:${word.ok ? "ok" : "wrong"}`),
      gaps: moved.gaps,
    };
  };

  it("drops only the mark of the word that changes", () => {
    expect(after(before).words).toEqual(["I:ok", "work:wrong", "in:ok", "smol:wrong", "team:ok"]);
    expect(after("I worked in smol team").words).toEqual(["I:ok", "in:ok", "smol:wrong", "team:ok"]);
    expect(after("I  in smol team").words).toEqual(["I:ok", "in:ok", "smol:wrong", "team:ok"]);
    expect(after("I work in small team").words).toEqual(["I:ok", "work:wrong", "in:ok", "team:ok"]);
  });

  it("keeps the words around a new word", () => {
    expect(after("I work in a smol team").words).toEqual(["I:ok", "work:wrong", "in:ok", "smol:wrong", "team:ok"]);
    expect(after("I work in smol teams").words).toEqual(["I:ok", "work:wrong", "in:ok", "smol:wrong"]);
  });

  it("moves the sign for a missing word, and removes it when a word comes in", () => {
    const text = "I work in small team";
    const check = checkText(text, ["I worked in a small team."]);
    expect(check.gaps).toEqual([9]);
    expect(moveMarks(check, text, "I worked in small team").gaps).toEqual([11]);
    expect(moveMarks(check, text, "I work in a small team").gaps).toEqual([]);
  });

  it("removes everything when the text is replaced", () => {
    expect(after("")).toEqual({ words: [], gaps: [] });
  });
});

describe("hints", () => {
  const next = (typed: string, answer: string) => {
    const check = checkText(typed, [answer]);
    return splitWords(check.answer)[nextWord(check)].text;
  };

  it("helps with the first word that is not right yet", () => {
    expect(next("", "I worked in a small team.")).toBe("I");
    expect(next("I wor", "I worked in a small team.")).toBe("worked");
    expect(next("I worked in", "I worked in a small team.")).toBe("a");
    expect(next("I worked in the small team", "I worked in a small team.")).toBe("a");
    expect(next("I worked in a small team", "I worked in a small team.")).toBe("team");
  });

  it("shows half of the letters first, then the whole word", () => {
    expect(hintText("worked", 1)).toBe("wor···");
    expect(hintText("team", 1)).toBe("te··");
    expect(hintText("the", 1)).toBe("th·");
    expect(hintText("worked", 2)).toBe("worked");
  });

  it("shows very short words at once", () => {
    expect(hintText("in", 1)).toBe("in");
    expect(isFullHint("in", 1)).toBe(true);
    expect(isFullHint("worked", 1)).toBe(false);
  });
});
