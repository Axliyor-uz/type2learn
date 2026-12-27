import { describe, expect, it } from "vitest";
import { checkText } from "@/lib/answer";
import { cleanText, decodeSubtitles, readSubtitles, type MovieLine } from "@/lib/subtitles";

const lines = (source: string): MovieLine[] => {
  const read = readSubtitles(source);
  if ("problem" in read) throw new Error(read.problem);
  return read.lines;
};
const problem = (source: string) => (readSubtitles(source) as { problem: string }).problem;
const texts = (source: string) => lines(source).map(({ text }) => text);
/** An .srt file with these texts, two seconds for each. */
const srt = (...subtitles: string[]) =>
  subtitles.map((text, i) => `${i + 1}\n00:00:${10 + i * 2},000 --> 00:00:${11 + i * 2},500\n${text}\n`).join("\n");

describe("an .srt file", () => {
  it("gives one line for each subtitle, with its rows joined", () => {
    expect(lines("1\n00:00:05,370 --> 00:00:07,060\nThe train\nis late.\n\n2\n01:02:03,5 --> 01:02:04,050\nAgain?\n")).toEqual([
      { start: 5370, end: 7060, text: "The train is late." },
      { start: 3_723_500, end: 3_724_050, text: "Again?" },
    ]);
  });

  it("can have a BOM, Windows rows, and places after the time", () => {
    const file = "\uFEFF1\r\n00:00:01,000 --> 00:00:02,000 X1:10 X2:20\r\nGood\r\nmorning.\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nHi.\r\n";
    expect(texts(file)).toEqual(["Good morning.", "Hi."]);
  });

  it("can have no empty row between two subtitles, or one inside", () => {
    expect(texts("1\n00:00:01,000 --> 00:00:02,000\nOne\n2\n00:00:03,000 --> 00:00:04,000\nTwo\n\nand a half\n\n3\n00:00:05,000 --> 00:00:06,000\n10\n\n4\n00:00:07,000 --> 00:00:08,000\nEnd")).toEqual([
      "One", "Two and a half", "10", "End",
    ]);
  });

  it("becomes ordered, without two lines at the same moment", () => {
    const file = [
      "1\n00:00:10,000 --> 00:00:14,000\nLater.",
      "2\n00:00:01,000 --> 00:00:05,000\nWe talk",
      "3\n00:00:01,000 --> 00:00:06,000\ntogether.",
      "4\n00:00:04,500 --> 00:00:07,000\nStop!",
      "5\n00:00:10,000 --> 00:00:14,000\nLater.",
    ].join("\n\n");
    expect(lines(file)).toEqual([
      { start: 1000, end: 4500, text: "We talk together." },
      { start: 4500, end: 7000, text: "Stop!" },
      { start: 10_000, end: 14_000, text: "Later." },
    ]);
  });

  it("gives a line a short time when it ends before it starts", () => {
    expect(lines("1\n00:00:05,000 --> 00:00:04,000\nOops.")).toEqual([{ start: 5000, end: 7000, text: "Oops." }]);
  });
});

describe("a .vtt file", () => {
  it("has names, notes and styles that are not text", () => {
    const file = [
      "WEBVTT - My film", "STYLE\n::cue { color: red }", "NOTE\nA note for nobody", "intro\n00:01.500 --> 00:03.000 align:start\n<v Anna>Tea &amp; <c.loud>cake</c>?</v>",
      "NOTE one more", "00:00:04.000 --> 00:00:05.000\nYes,<00:00:04.500> please.",
    ].join("\n\n");
    expect(lines(file)).toEqual([
      { start: 1500, end: 3000, text: "Tea & cake?" },
      { start: 4000, end: 5000, text: "Yes, please." },
    ]);
  });
});

describe("a plain text", () => {
  it("has lines that end where the next one starts", () => {
    expect(lines("My film\n\n0:05 Good evening.\n0:08 [music]\n0:30 Who is\nthere?\n1:02:33 It is me.")).toEqual([
      { start: 5000, end: 8000, text: "Good evening." },
      { start: 30_000, end: 3_753_000, text: "Who is there?" },
      { start: 3_753_000, end: 3_758_000, text: "It is me." },
    ]);
  });

  it("can have the times in their own rows", () => {
    expect(texts("0:05\nWhen is it?\n0:08\n10:30 is too late.\n0:09\nOh.")).toEqual(["When is it?", "10:30 is too late.", "Oh."]);
    expect(texts("[00:05] Hello.\n(00:06) - Bye.")).toEqual(["Hello.", "Bye."]);
  });
});

describe("what is not speech", () => {
  it.each([
    ["{\\an8}<i>We are</i> <font color=\"#fff\">here.</font>", "We are here."],
    ["[door closes]\nWho is it?", "Who is it?"],
    ["Come in. (sighs\nloudly) Sit down.", "Come in. Sit down."],
    ["Hello [laughs], John", "Hello, John"],
    ["♪ la la\nla la ♪", ""],
    ["♪ la la ♪\n- Turn it off!", "Turn it off!"],
    ["JOHN: Good morning.", "Good morning."],
    ["OLD MAN 2 (on radio):\nCan you hear me?", "Can you hear me?"],
    ["McCOY'S SISTER: No.", "No."],
    ["[ANNA]: Yes.", "Yes."],
    ["(whispering):\nBe quiet.", "Be quiet."],
    ["- Tea?\n- No, thanks.", "Tea? No, thanks."],
    ["-Tea? -No, thanks.", "Tea? No, thanks."],
    [">> ANNA: Look.", "Look."],
    ["Subtitles by Somebody", ""],
    ["Sync & corrections by somebody\nwww.example.com", ""],
    ["Downloaded from example-subs.org", ""],
  ])("is taken out of %j", (raw, text) => expect(cleanText(raw)).toBe(text));

  it.each([
    "Remember: never at 10:30.",
    "AT 10:30 we go.",
    "I <3 you.",
    "Sync your watches by noon.",
    "The answer is on page 5 (or 6",
    "A well-known T-shirt...",
    "...but why?",
  ])("does not change %j", (text) => expect(cleanText(text)).toBe(text));

  it("is left out, and so are lines without words", () => {
    expect(texts(srt("[wind]", "First.", "...", "♪ hm hm ♪", "Second."))).toEqual(["First.", "Second."]);
  });
});

describe("words without a space between them", () => {
  it.each([
    ["Well...okay", "Well... okay"],
    ["Well…okay", "Well… okay"],
    ["Stop—now", "Stop— now"],
    ["Wait--what?", "Wait-- what?"],
    ["He said...'no'", "He said... 'no'"],
    ["What?No!Never", "What? No! Never"],
    ["3...2...1", "3... 2... 1"],
  ])("get one in %j", (raw, text) => expect(cleanText(raw)).toBe(text));

  it("so the normal answer is right", () => {
    expect(checkText("well okay", [cleanText("Well...okay")]).correct).toBe(true);
  });
});

describe("a file that cannot be read", () => {
  it("says which line has the problem", () => {
    expect(problem("1\n00:00:01,000 --> 00:00:02,000\nOne\n\n2\n00:0O:03,000 --> 00:00:04,000\nTwo")).toContain("Line 6:");
    expect(problem("1\n00:00:01,000 --> 00:00:02,000\nOne\n\n2\n00:00:03,000 ->\nTwo")).toContain("Line 6:");
    expect(problem("\nOnce upon a time")).toContain("Line 2: there is no time");
    expect(problem("0:10 One\n0:20 Two\n0:15 Three")).toContain("Line 3: this time is earlier");
  });

  it("says when there is nothing in it", () => {
    expect(problem(" \n\n")).toContain("empty");
    expect(problem(srt("[wind]", "♪"))).toContain("nothing to type");
  });
});

describe("the encoding", () => {
  const bytes = (...values: number[]) => Uint8Array.from(values);
  it("is UTF-8, with or without a BOM", () => {
    expect(decodeSubtitles(new TextEncoder().encode("Café — ♪"))).toBe("Café — ♪");
    expect(decodeSubtitles(bytes(0xef, 0xbb, 0xbf, 0x31))).toBe("1");
  });

  it("can be an old Windows one", () => {
    expect(decodeSubtitles(bytes(0x43, 0x61, 0x66, 0xe9, 0x20, 0x49, 0x92, 0x6d))).toBe("Café I’m");
    expect(decodeSubtitles(bytes(0xff, 0xfe, 0x48, 0x00, 0x69, 0x00))).toBe("Hi");
  });
});
