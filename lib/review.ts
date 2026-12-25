/** Spaced repetition. Pure functions, no React and no browser APIs. */
import { addDays, daysBetween } from "./day";
import type { DayKey } from "./types";

/** Days to wait before each review. */
export const INTERVALS = [1, 3, 7, 14, 30] as const;

export interface ReviewCard {
  /** The id of a step. */
  itemId: string;
  /** Which interval the card is waiting for: 0 to 4. */
  step: number;
  /** The day it comes back, or null when all reviews are done. */
  due: DayKey | null;
  /** It is here because of a mistake. */
  mistake: boolean;
  /** It is here because the learner saved it. */
  saved: boolean;
  addedOn: DayKey;
}

function firstStep(today: DayKey): Pick<ReviewCard, "step" | "due"> {
  return { step: 0, due: addDays(today, INTERVALS[0]) };
}

/** A mistake always starts the card again from the first interval. */
export function addMistake(
  card: ReviewCard | undefined,
  itemId: string,
  today: DayKey,
): ReviewCard {
  return {
    itemId,
    saved: card?.saved ?? false,
    addedOn: card?.addedOn ?? today,
    mistake: true,
    ...firstStep(today),
  };
}

/** Saving a word that is already in review keeps its place there. */
export function saveCard(
  card: ReviewCard | undefined,
  itemId: string,
  today: DayKey,
): ReviewCard {
  if (card && card.due !== null) return { ...card, saved: true };
  return {
    itemId,
    saved: true,
    mistake: false,
    addedOn: card?.addedOn ?? today,
    ...firstStep(today),
  };
}

/** Returns null when nothing keeps the card in review any more. */
export function unsaveCard(card: ReviewCard): ReviewCard | null {
  return card.mistake ? { ...card, saved: false } : null;
}

/** After a review: wait longer when it was right, start again when it was not. */
export function reviewCard(card: ReviewCard, passed: boolean, today: DayKey): ReviewCard {
  if (!passed) return addMistake(card, card.itemId, today);
  const step = card.step + 1;
  if (step >= INTERVALS.length) return { ...card, due: null };
  return { ...card, step, due: addDays(today, INTERVALS[step]) };
}

export function isDue(card: ReviewCard, today: DayKey): boolean {
  return card.due !== null && card.due <= today;
}

/** Cards to review today, the ones that waited longest first. */
export function dueCards(cards: readonly ReviewCard[], today: DayKey): ReviewCard[] {
  return cards
    .filter((card) => isDue(card, today))
    .sort((a, b) => (a.due! < b.due! ? -1 : a.due! > b.due! ? 1 : 0));
}

/** How many cards come back on each of the next days. */
export function upcoming(
  cards: readonly ReviewCard[],
  today: DayKey,
): { day: DayKey; inDays: number; count: number }[] {
  const counts = new Map<DayKey, number>();
  for (const card of cards) {
    if (card.due !== null && card.due > today) {
      counts.set(card.due, (counts.get(card.due) ?? 0) + 1);
    }
  }
  return [...counts]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, count]) => ({ day, inDays: daysBetween(today, day), count }));
}
