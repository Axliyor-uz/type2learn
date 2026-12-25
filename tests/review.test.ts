import { describe, expect, it } from "vitest";
import {
  addMistake,
  dueCards,
  isDue,
  reviewCard,
  saveCard,
  unsaveCard,
  upcoming,
  type ReviewCard,
} from "@/lib/review";

const today = "2026-12-01";
const id = "daily-routine/early";

describe("schedule", () => {
  it("brings a card back after 1, 3, 7, 14 and 30 days", () => {
    let card = addMistake(undefined, id, today);
    const due: (string | null)[] = [card.due];
    while (card.due) {
      card = reviewCard(card, true, card.due);
      due.push(card.due);
    }
    // 1 day, then +3, +7, +14, +30, and then it is learned.
    expect(due).toEqual([
      "2026-12-02", "2026-12-05", "2026-12-12", "2026-12-26", "2027-01-25", null,
    ]);
  });

  it("counts from the day of the review, not from the day it was planned", () => {
    const card = addMistake(undefined, id, today);
    expect(reviewCard(card, true, "2026-12-10").due).toBe("2026-12-13");
  });

  it("starts again after a wrong answer", () => {
    let card = addMistake(undefined, id, today);
    card = reviewCard(card, true, "2026-12-02");
    card = reviewCard(card, true, "2026-12-05");
    expect(card.step).toBe(2);
    card = reviewCard(card, false, "2026-12-12");
    expect(card).toMatchObject({ step: 0, due: "2026-12-13", mistake: true, addedOn: today });
  });

  it("brings a learned card back after a new mistake", () => {
    const learned: ReviewCard = {
      itemId: id, step: 4, due: null, mistake: true, saved: true, addedOn: today,
    };
    expect(addMistake(learned, id, "2027-03-01")).toMatchObject({
      step: 0, due: "2027-03-02", saved: true,
    });
  });
});

describe("saved words", () => {
  it("come back the next day", () => {
    expect(saveCard(undefined, id, today)).toEqual({
      itemId: id, step: 0, due: "2026-12-02", saved: true, mistake: false, addedOn: today,
    });
  });

  it("keep their place when they are in review already", () => {
    const card = reviewCard(addMistake(undefined, id, today), true, "2026-12-02");
    expect(saveCard(card, id, "2026-12-03")).toEqual({ ...card, saved: true });
  });

  it("stay in review after you remove them, if they were also a mistake", () => {
    expect(unsaveCard(saveCard(undefined, id, today))).toBeNull();
    const both = saveCard(addMistake(undefined, id, today), id, today);
    expect(unsaveCard(both)).toMatchObject({ saved: false, mistake: true });
  });
});

describe("lists", () => {
  const card = (itemId: string, due: string | null): ReviewCard => ({
    itemId, due, step: 0, mistake: true, saved: false, addedOn: today,
  });
  const cards = [
    card("a", "2026-12-02"), card("b", "2026-12-01"), card("c", null),
    card("d", "2026-11-20"), card("e", "2026-12-02"), card("f", "2026-12-08"),
  ];

  it("shows cards that are due today or late, oldest first", () => {
    expect(dueCards(cards, today).map((c) => c.itemId)).toEqual(["d", "b"]);
    expect(isDue(card("x", null), today)).toBe(false);
  });

  it("counts the next days", () => {
    expect(upcoming(cards, today)).toEqual([
      { day: "2026-12-02", inDays: 1, count: 2 },
      { day: "2026-12-08", inDays: 7, count: 1 },
    ]);
  });
});
