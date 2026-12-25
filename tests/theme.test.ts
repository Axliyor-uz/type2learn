import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { quillcrestTheme } from "@/theme/source";

describe("the theme for the Astryx components", () => {
  it("has the colours of the app, also in the built file", () => {
    const styles = readFileSync("app/globals.css", "utf8");
    const built = readFileSync("theme/quillcrest.css", "utf8").toLowerCase();
    const colour = (name: string) => new RegExp(`--color-${name}: (#[0-9a-f]{6});`).exec(styles)![1];
    const tokens = quillcrestTheme.tokens as Record<string, unknown>;
    for (const [token, name] of [
      ["--color-accent", "crest"],
      ["--color-on-accent", "ink"],
      ["--color-background-body", "ink"],
      ["--color-background-card", "ink-raised"],
      ["--color-border", "line"],
      ["--color-text-primary", "paper"],
      ["--color-text-secondary", "paper-soft"],
      ["--color-text-success", "good"],
      ["--color-text-error", "bad"],
      ["--focus-outline-color", "nib"],
    ]) {
      expect(tokens[token], token).toBe(colour(name));
      expect(built).toContain(`${token}: ${colour(name)};`);
    }
  });
});
