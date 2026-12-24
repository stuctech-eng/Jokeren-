export const SUITS = ["harten", "ruiten", "klaveren", "schoppen"] as const;
export type Suit = (typeof SUITS)[number];

// 11 = boer, 12 = vrouw, 13 = heer, 14 = aas. De aas is alleen hoog.
export const LOWEST_RANK = 2;
export const HIGHEST_RANK = 14;

export interface NormalCard {
  readonly id: string;
  readonly kind: "normal";
  readonly suit: Suit;
  readonly rank: number;
}

export interface JokerCard {
  readonly id: string;
  readonly kind: "joker";
}

export type Card = NormalCard | JokerCard;

export const DECK_COUNT = 2;
export const JOKER_COUNT = 2;
export const JOKER_PENALTY = 25;

export type Random = () => number;

export function isJoker(card: Card): card is JokerCard {
  return card.kind === "joker";
}

export function isNormal(card: Card): card is NormalCard {
  return card.kind === "normal";
}

export function createDeck(): Card[] {
  const cards: Card[] = [];
  for (let deck = 1; deck <= DECK_COUNT; deck += 1) {
    for (const suit of SUITS) {
      for (let rank = LOWEST_RANK; rank <= HIGHEST_RANK; rank += 1) {
        cards.push({ id: suit + "-" + rank + "-" + deck, kind: "normal", suit, rank });
      }
    }
  }
  for (let number = 1; number <= JOKER_COUNT; number += 1) {
    cards.push({ id: "joker-" + number, kind: "joker" });
  }
  return cards;
}

export function shuffle(cards: readonly Card[], random: Random): Card[] {
  const result = [...cards];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Zelfde startgetal geeft altijd dezelfde volgorde: nodig voor tests en vaste oefeningen.
export function createSeededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cardPenalty(card: Card): number {
  if (isJoker(card)) return JOKER_PENALTY;
  return Math.min(card.rank, 10);
}

export function handPenalty(cards: readonly Card[]): number {
  return cards.reduce((total, card) => total + cardPenalty(card), 0);
}
