/** The drawings of the grammar units. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DRAWINGS, GrammarPicture } from "@/components/pictures";
import { complete, type Question } from "@/lib/lesson-file";
import { loadLessons } from "@/lib/load-lessons";

const units = loadLessons().flatMap(({ title, learn }) => (learn ? [[title, learn] as const] : []));
const draw = (name: string | undefined, question: Question | null) =>
  renderToStaticMarkup(createElement(GrammarPicture, { name, question }));
const names = (svg: string, attribute: RegExp) => new Set([...svg.matchAll(attribute)].map(([, name]) => name));

describe("the drawings", () => {
  it("are exactly the ones that the units use", () => {
    expect([...DRAWINGS.keys()].sort()).toEqual(units.map(([, { picture }]) => picture!).sort());
  });

  it("draw nothing for a name from somebody else", () => {
    expect(draw("my-own-drawing", null)).toBe("");
    expect(draw(undefined, { sentence: "I ___ here.", options: ["am", "is"], right: "am" })).toBe("");
  });

  it.each(units)("of “%s” marks a part for every right answer, and not everything", (_, { picture, choose }) => {
    const parts = names(draw(picture, null), /data-part="([^"]+)"/g);
    expect(draw(picture, null)).not.toContain("data-marked");
    for (const question of choose) {
      const sentence = complete(question);
      const marked = names(draw(picture, question), /data-part="([^"]+)" data-marked="true"/g);
      expect([sentence, [...marked].sort()]).toEqual([sentence, [...DRAWINGS.get(picture!)!.partsOf(question.right, sentence)].sort()]);
      expect([sentence, marked.size > 0 && marked.size < parts.size]).toEqual([sentence, true]);
    }
  });

  it.each(units.filter(([, { picture }]) => picture !== "three-houses"))("of “%s” has no text that is too small", (_, { picture }) => {
    const sizes = [...draw(picture, null).matchAll(/font-size="([\d.]+)"/g)].map(([, size]) => Number(size));
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(14);
  });

  it.each(units)("of “%s” says in words what it shows", (_, { picture }) => {
    expect(DRAWINGS.get(picture!)!.about).toMatch(/^[A-Z“].{20,}\.$/);
  });
});
