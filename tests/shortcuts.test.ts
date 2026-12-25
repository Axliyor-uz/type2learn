import { describe, expect, it } from "vitest";
import { shortcutOf } from "@/lib/shortcuts";

const press = (key: string, code: string, held: string[] = []) =>
  shortcutOf({
    key, code,
    ctrlKey: held.includes("ctrl"), shiftKey: held.includes("shift"),
    altKey: held.includes("alt"), metaKey: held.includes("meta"),
  });

describe("shortcuts", () => {
  it("work on a normal English keyboard", () => {
    expect(press("'", "Quote", ["ctrl"])).toBe("replay");
    expect(press(";", "Semicolon", ["ctrl"])).toBe("answer");
    expect(press(":", "Semicolon", ["ctrl", "shift"])).toBe("hint");
  });

  it("work with a Russian layout", () => {
    expect(press("э", "Quote", ["ctrl"])).toBe("replay");
    expect(press("ж", "Semicolon", ["ctrl"])).toBe("answer");
    expect(press("Ж", "Semicolon", ["ctrl", "shift"])).toBe("hint");
  });

  it("work when ; is on another key", () => {
    expect(press(";", "Comma", ["ctrl", "shift"])).toBe("answer");
  });

  it("never catch normal typing", () => {
    expect(press("'", "Quote")).toBeNull();
    expect(press('"', "Quote", ["shift"])).toBeNull();
    expect(press(";", "Semicolon")).toBeNull();
    expect(press("a", "KeyA", ["ctrl"])).toBeNull();
    expect(press('"', "Quote", ["ctrl", "shift"])).toBeNull();
    // AltGr on Windows
    expect(press("ʼ", "Quote", ["ctrl", "alt"])).toBeNull();
    expect(press(";", "Semicolon", ["ctrl", "meta"])).toBeNull();
  });
});
