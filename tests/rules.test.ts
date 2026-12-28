/** The page with the grammar rules, with the real rules and lessons. */
import { describe, expect, it } from "vitest";
import rules from "@/data/grammar-rules.json";
import { allLessons } from "@/lib/lessons";
import { loadLessons } from "@/lib/load-lessons";
import { findRules, groupRules, RULE_GROUPS, ruleCards } from "@/lib/rules";
import { exampleLesson } from "./example";

const cards = ruleCards(rules, allLessons(loadLessons(), []));
const found = (search: string) => findRules(cards, search).map(({ number }) => number);

describe("the rules", () => {
  it("open a unit that teaches them, and have a sentence of this unit", () => {
    // Learn of a unit about words is made from its items.
    const right = cards.filter(({ lesson, example }) => example && (lesson?.topic === "words" || lesson?.learn));
    expect(right.map(({ number }) => number)).toEqual(Array.from({ length: 200 }, (_, i) => i + 1));
  });

  it("are in 10 groups of 20", () => {
    const groups = groupRules(cards);
    expect(groups.map(({ title }) => title)).toEqual(RULE_GROUPS);
    expect(groups.map((group) => group.cards.length)).toEqual(RULE_GROUPS.map(() => 20));
    expect(groups[1]).toMatchObject({ title: "Tenses", first: 21, last: 40 });
    expect(groups.flatMap((group) => group.cards)).toEqual(cards);
  });

  it("still open when an own exercise has the id of the unit", () => {
    const own = ruleCards(rules, [exampleLesson("it-was-built", ["deadline"], true)]);
    expect(own[56]).toMatchObject({ number: 57, unit: "it-was-built", lesson: { imported: true }, example: undefined });
    expect(own[0].lesson).toBeUndefined();
  });
});

describe("the search", () => {
  it("shows everything when nothing is written", () => {
    expect(found("")).toHaveLength(200);
    expect(found("  … ")).toHaveLength(200);
  });

  it("finds a number, and not every number with this digit", () => {
    expect(found("57")).toEqual([57]);
    expect(found(" 5. ")).toEqual([5]);
  });

  it("finds a name, also when it is not finished", () => {
    expect(found("PASSIVE voi")).toEqual([57]);
    expect(found("non defining")).toEqual([117]);
    expect(found("reported")).toEqual([109, 110]);
  });

  it("finds a form, with or without its dots", () => {
    expect(found("not only … but also")).toEqual([77]);
    expect(found("not only but also")).toEqual([77]);
    expect(found("had my hair cut")).toEqual([59]);
  });

  it("finds a word in the sentence, with every kind of apostrophe", () => {
    expect(found("madrasa")).toEqual([57]);
    expect(found("let's walk")).toEqual(found("let’s walk"));
    expect(found("let's walk")).toContain(169);
  });

  it("finds nothing for words that are not next to each other, or not there", () => {
    expect(found("voice passive")).toEqual([]);
    expect(found("xyz")).toEqual([]);
    expect(groupRules(findRules(cards, "xyz"))).toEqual([]);
  });
});
