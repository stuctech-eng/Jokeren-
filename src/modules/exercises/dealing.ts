import {
  ASSIGNMENTS, HIGHEST_RANK, LOWEST_RANK, SUITS, assignmentForRound, createDeck, isJoker, shuffle
} from "../../engine";
import type { Card, MeldProposal, Random, Suit } from "../../engine";

const JOKER_CHANCE = 0.2;
const FULL_HAND = 13;
// Verdelingen van 13 kaarten; voor 14 komt er 1 kaart bij de laatste combinatie.
const FULL_HAND_SPLITS = [[3, 3, 3, 4], [3, 3, 7], [4, 4, 5], [3, 4, 6], [3, 5, 5]];
const MAX_ATTEMPTS = 5000;

export function pick<T>(items: readonly T[], random: Random): T {
  return items[Math.floor(random() * items.length)];
}

export function pickRound(random: Random): number {
  return 1 + Math.floor(random() * ASSIGNMENTS.length);
}

// Probeert net zo lang tot er een vraag uitkomt die aan alle eisen voldoet.
export function retry<T>(attempt: () => T | null): T {
  for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
    const result = attempt();
    if (result !== null) return result;
  }
  throw new Error("Er kon geen vraag worden gemaakt.");
}

export function take(deck: Card[], match: (card: Card) => boolean): Card | null {
  const index = deck.findIndex(match);
  return index === -1 ? null : deck.splice(index, 1)[0];
}

export function takeCard(deck: Card[], suit: Suit, rank: number): Card | null {
  return take(deck, (card) => !isJoker(card) && card.suit === suit && card.rank === rank);
}

export function takeRandom(deck: Card[], count: number): Card[] {
  const result: Card[] = [];
  while (result.length < count) {
    const card = take(deck, (candidate) => !isJoker(candidate));
    if (card === null) throw new Error("De kaarten zijn op.");
    result.push(card);
  }
  return result;
}

export function plantMeld(
  deck: Card[],
  type: "set" | "run",
  size: number,
  withJoker: boolean,
  random: Random
): MeldProposal | null {
  const suits = shuffle<Suit>(SUITS, random);
  const highestStart = type === "set" ? HIGHEST_RANK : HIGHEST_RANK - size + 1;
  const start = LOWEST_RANK + Math.floor(random() * (highestStart - LOWEST_RANK + 1));
  const jokerAt = withJoker ? Math.floor(random() * size) : -1;
  const cards: Card[] = [];
  for (let i = 0; i < size; i += 1) {
    const card =
      i === jokerAt
        ? take(deck, isJoker)
        : takeCard(deck, type === "set" ? suits[i] : suits[0], type === "set" ? start : start + i);
    if (card === null) return null;
    cards.push(card);
  }
  return { type, cards };
}

// Kaarten waarmee je in dit spel uit kunt komen; bij spel 7 zijn dat er fullHand.
export function plantWayOut(
  deck: Card[],
  round: number,
  random: Random,
  fullHand = FULL_HAND
): Card[] | null {
  const assignment = assignmentForRound(round);
  const withJoker = random() < JOKER_CHANCE;
  if (assignment.kind === "meld") {
    const meld = plantMeld(deck, assignment.type, assignment.size, withJoker, random);
    return meld === null ? null : [...meld.cards];
  }
  const cards: Card[] = [];
  const split = pick(FULL_HAND_SPLITS, random);
  const sizes = split.map((size, i) => (i === split.length - 1 ? size + fullHand - FULL_HAND : size));
  for (let i = 0; i < sizes.length; i += 1) {
    const type = sizes[i] <= 4 && random() < 0.5 ? "set" : "run";
    const meld = plantMeld(deck, type, sizes[i], withJoker && i === 0, random);
    if (meld === null) return null;
    cards.push(...meld.cards);
  }
  return cards;
}

export function shuffledDeck(random: Random): Card[] {
  return shuffle(createDeck(), random);
}
