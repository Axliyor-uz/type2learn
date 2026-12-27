/** The drawings of the grammar units. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DRAWINGS, GrammarPicture } from "@/components/pictures";
import { loadLessons } from "@/lib/load-lessons";

const units = loadLessons().flatMap(({ title, learn }) => (learn ? [[title, learn] as const] : []));
const draw = (name: string | undefined, answer: string | null) => renderToStaticMarkup(createElement(GrammarPicture, { name, answer }));
const names = (svg: string, attribute: RegExp) => new Set([...svg.matchAll(attribute)].map(([, name]) => name));

describe("the drawings", () => {
  it("are exactly the ones that the units use", () => {
    expect([...DRAWINGS.keys()].sort()).toEqual(units.map(([, { picture }]) => picture!).sort());
  });

  it("draw nothing for a name from somebody else", () => {
    expect(draw("my-own-drawing", null)).toBe("");
    expect(draw(undefined, "am")).toBe("");
  });

  it.each(units)("of “%s” marks a part for every right answer, and not everything", (_, { picture, choose }) => {
    const parts = names(draw(picture, null), /data-part="([^"]+)"/g);
    expect(draw(picture, null)).not.toContain("data-marked");
    for (const { right } of choose) {
      const marked = names(draw(picture, right), /data-part="([^"]+)" data-marked="true"/g);
      expect([right, [...marked].sort()]).toEqual([right, [...new Set(DRAWINGS.get(picture!)!.partsOf(right))].sort()]);
      expect([right, marked.size > 0 && marked.size < parts.size]).toEqual([right, true]);
    }
  });

  it.each(units)("of “%s” says in words what it shows", (_, { picture }) => {
    expect(DRAWINGS.get(picture!)!.about).toMatch(/^[A-Z“].{20,}\.$/);
  });
});
