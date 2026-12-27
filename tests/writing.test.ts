import { describe, expect, it } from "vitest";
import type { WritingEntry } from "@/lib/progress";
import {
  checkSentence, chooseWords, findExpression, findForm, itemsIn, markExpression, markForm, markItems, sameWord,
  taskOf, usesExpression,
} from "@/lib/writing";
import { exampleItem, exampleLesson } from "./example";

const uses = (sentence: string, expression: string, forms?: string[]) =>
  usesExpression(sentence, { expression, forms });

describe("sameWord", () => {
  it("knows other forms of a word", () => {
    const pairs = [
      ["worked", "work"], ["works", "work"], ["working", "work"], ["used", "use"],
      ["using", "use"], ["studies", "study"], ["studied", "study"], ["planned", "plan"],
      ["running", "run"], ["went", "go"], ["woken", "wake"], ["woke", "wake"], ["met", "meet"],
      ["had", "have"], ["is", "are"], ["matches", "match"], ["user's", "user"], ["froze", "freeze"],
      ["children", "child"], ["people", "person"], ["shelves", "shelf"], ["leaves", "leave"], ["leaves", "leaf"],
      ["better", "good"], ["worst", "bad"],
    ];
    for (const [a, b] of pairs) expect([a, b, sameWord(a, b)]).toEqual([a, b, true]);
  });

  it("does not mix different words", () => {
    for (const [a, b] of [["team", "time"], ["earl", "early"], ["thing", "the"], ["use", "us"], ["worker", "work"]]) {
      expect([a, b, sameWord(a, b)]).toEqual([a, b, false]);
    }
  });
});

describe("usesExpression", () => {
  it("finds the expression in other forms", () => {
    expect(uses("Yesterday I woke up early.", "wake up early")).toBe(true);
    expect(uses("She is going for a run now", "go for a run")).toBe(true);
    expect(uses("We met the deadline!", "meet the deadline")).toBe(true);
  });

  it("allows other small words and a few words in between", () => {
    expect(uses("He had his usual light breakfast.", "a light breakfast")).toBe(true);
    expect(uses("I faced the same big challenge.", "face a challenge")).toBe(true);
    expect(uses("She handed in her essay late.", "hand in my essay")).toBe(true);
    expect(uses("I found a part time job.", "a part-time job")).toBe(true);
  });

  it("does not find words that are missing, far apart or in another order", () => {
    expect(uses("I wake up at six.", "wake up early")).toBe(false);
    expect(uses("Early in the morning I wake up.", "wake up early")).toBe(false);
    expect(uses("Real friends always help me when I talk to users.", "real users")).toBe(false);
  });

  it("accepts the other forms from the lesson file", () => {
    expect(uses("My CV lists my abilities.", "skill")).toBe(false);
    expect(uses("My CV lists my abilities.", "skill", ["ability"])).toBe(true);
  });

  it("does not need the “to” in front of a verb", () => {
    expect(uses("I handed in my essay.", "to hand in")).toBe(true);
    expect(uses("I went to bed late.", "go to bed")).toBe(true);
    expect(uses("I went home late.", "go to bed")).toBe(false);
  });

  it("says where the words are", () => {
    expect(findExpression("Yesterday I woke up very early", "wake up early")).toEqual([2, 3, 5]);
  });
});

describe("markExpression", () => {
  const marked = (sentence: string, expression: string, forms?: string[]) =>
    markExpression(sentence, { expression, forms })
      .map(({ text, used }) => (used ? `[${text}]` : text))
      .join("");

  it("marks the words and keeps everything else", () => {
    expect(marked("Yesterday I “woke” up very early!", "wake up early")).toBe("Yesterday I “[woke]” [up] very [early]!");
    expect(marked("I found a part-time job – near home.", "a part-time job")).toBe("I found a [part]-[time] [job] – near home.");
    expect(marked("We work step-by-step, as a team.", "work as a team")).toBe("We [work] step-by-step, [as] a [team].");
  });

  it("marks other forms, and nothing when the expression is not there", () => {
    expect(marked("My abilities are on my CV.", "skill", ["ability"])).toBe("My [abilities] are on my CV.");
    expect(marked("I like tea.", "skill")).toBe("I like tea.");
  });
});

describe("the items in a mixed sentence", () => {
  const items = [
    exampleItem({ word: "easy", partOfSpeech: "adjective" }),
    exampleItem({ word: "big", partOfSpeech: "adj." }),
    exampleItem({ word: "work", partOfSpeech: "verb" }),
    exampleItem({ word: "hand in", partOfSpeech: "phrasal verb" }),
    exampleItem({ word: "child", partOfSpeech: "noun" }),
    exampleItem({ word: "skill", partOfSpeech: "noun", formInSentence: "abilities" }),
  ];
  const found = (sentence: string) => itemsIn(sentence, items).map((item) => item.word).join();
  const marked = (sentence: string) =>
    markItems(sentence, itemsIn(sentence, items)).map(({ text, used }) => (used ? `[${text}]` : text)).join("");

  it("are found in every form, in the order of the sentence", () => {
    expect(found("The children handed their essays in.")).toBe("child,hand in");
    expect(found("It was easier than the biggest test.")).toBe("easy,big");
    expect(found("She has many abilities, and she worked hard.")).toBe("skill,work");
    // Not every word with -er belongs to the word before it.
    expect(found("The workers have two big hands.")).toBe("big");
  });

  it("have a colour", () => {
    expect(marked("The children handed in the easiest essay!")).toBe("The [children] [handed] [in] the [easiest] essay!");
    expect(marked("We like tea.")).toBe("We like tea.");
  });

  it("have exactly their own form in their own sentence", () => {
    const own = exampleItem({ word: "part-time job", sentence: "I have a part-time job.", formInSentence: "a part-time job" });
    expect(markItems(own.sentence, [own]).filter(({ used }) => used)).toEqual([{ text: "a part-time job", used: true }]);
  });

  it("are exact forms in grammar", () => {
    const forms = ["am", "she works", "an apple", "went", "is working"].map((word) => exampleItem({ word, formInSentence: word }));
    const exact = (sentence: string) => itemsIn(sentence, forms, "grammar").map((item) => item.word).join();
    expect(exact("I am at home, and she works.")).toBe("am,she works");
    expect(exact("He is at home, and they work here.")).toBe("");
    expect(exact("I went home with an apple.")).toBe("went,an apple");
    expect(exact("We go home with the apple.")).toBe("");
    // A short form has the same words.
    expect(exact("I'm tired, but she's still working.")).toBe("am,is working");
    expect(exact("She was working.")).toBe("");
    // The longer form is the one that the sentence shows.
    const longer = ["does", "does not"].map((word) => exampleItem({ word, formInSentence: word }));
    const longest = (sentence: string) => itemsIn(sentence, longer, "grammar").map((item) => item.word).join();
    expect(["She does not know.", "She doesn't know.", "Does she know?"].map(longest)).toEqual(["does not", "does not", "does"]);
    const colours = (sentence: string) =>
      markItems(sentence, itemsIn(sentence, forms, "grammar"), "grammar").map(({ text, used }) => (used ? `[${text}]` : text)).join("");
    expect(colours("Is he here? No, but she's working, and I am at home.")).toBe("Is he here? No, but [she's] [working], and I [am] at home.");
    expect(colours("I saw a dog and ate an apple.")).toBe("I saw a dog and ate [an] [apple].");
  });

  it("compare adjectives with the right spelling", () => {
    const forms = (word: string) => taskOf(exampleItem({ word, partOfSpeech: "adjective", formInSentence: word })).forms;
    expect(["cheap", "large", "easy", "big", "new", "thin"].map(forms)).toEqual([
      ["cheap", "cheaper", "cheapest"], ["large", "larger", "largest"], ["easy", "easier", "easiest"],
      ["big", "bigger", "biggest"], ["new", "newer", "newest"], ["thin", "thinner", "thinnest"],
    ]);
  });
});

describe("the word in a sentence from a lesson", () => {
  const marked = (sentence: string, form: string) =>
    markForm(sentence, form).map(({ text, used }) => (used ? `[${text}]` : text)).join("");

  it("is found without looking at capital letters and kinds of apostrophes", () => {
    expect(marked("Real users found two problems.", "real USERS")).toBe("[Real users] found two problems.");
    expect(marked("I don’t know (yet).", "don't")).toBe("I [don’t] know (yet).");
    expect(marked("Is it $5.00?", "$5.00")).toBe("Is it [$5.00]?");
  });

  it("is a whole word if possible, or a part of a word", () => {
    expect(marked("I am happy with the app.", "app")).toBe("I am happy with the [app].");
    expect(marked("I am happy.", "app")).toBe("I am h[app]y.");
    expect(findForm("I am happy.", "sad")).toBeNull();
  });
});

describe("chooseWords", () => {
  const lesson = exampleLesson("airport", ["passport", "gate", "luggage", "bag", "ticket"]);
  const entry = (expression: string, lessonId = "airport") => ({ expression, lessonId }) as WritingEntry;
  const words = (...writings: WritingEntry[]) => chooseWords(lesson, writings).map((item) => item.word);

  it("takes three words, and new ones in the next round", () => {
    expect(words()).toEqual(["passport", "gate", "luggage"]);
    const first = ["passport", "gate", "luggage"].map((word) => entry(word));
    expect(words(...first)).toEqual(["passport", "bag", "ticket"]);
    expect(words(...first, entry("bag"), entry("ticket"), entry("passport"))).toEqual(["gate", "luggage", "bag"]);
  });

  it("only counts sentences of this lesson, and never gives a word two times", () => {
    expect(words(entry("passport", "other"))).toContain("passport");
    expect(chooseWords(exampleLesson("x", ["bag", "bag"]), []).map((item) => item.word)).toEqual(["bag"]);
  });
});

describe("checkSentence", () => {
  const task = { expression: "wake up early" };

  it("accepts a new sentence with the expression", () => {
    expect(checkSentence("I woke up early on Sunday.", task)).toBeNull();
  });

  it("wants the exact form in grammar", () => {
    const went = taskOf(exampleItem({ word: "went", formInSentence: "went" }), "grammar");
    expect(checkSentence("We went to the park on Sunday.", went)).toBeNull();
    expect(checkSentence("We go to the park on Sunday.", went)).toBe("no-expression");
  });

  it("says what to fix", () => {
    expect(checkSentence("  ", task)).toBe("empty");
    expect(checkSentence("I like tea in the morning.", task)).toBe("no-expression");
    expect(checkSentence("Wake up early", task)).toBe("too-short");
    expect(checkSentence("i wake up early on weekdays", task, ["I wake up early on weekdays."])).toBe("copied");
  });
});
