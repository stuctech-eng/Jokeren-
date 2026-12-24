import {
  HIGHEST_RANK, JOKER_PENALTY, LOWEST_RANK, SUITS, cardPenalty, isJoker
} from "../../engine";
import type { Assignment, Card } from "../../engine";

// Snelle telweergave van een hand voor het doorrekenen van veel potjes.
// Plek = soort * RANKS + (waarde - 2); de laatste plek telt de jokers.
export const RANKS = HIGHEST_RANK - LOWEST_RANK + 1;
export const SUIT_COUNT = SUITS.length;
export const JOKER_SLOT = SUIT_COUNT * RANKS;
export const SLOT_COUNT = JOKER_SLOT + 1;

export type Tally = Int8Array;

const PENALTIES = Array.from({ length: SLOT_COUNT }, (_, slot) =>
  slot === JOKER_SLOT
    ? JOKER_PENALTY
    : cardPenalty({ id: "", kind: "normal", suit: SUITS[0], rank: LOWEST_RANK + (slot % RANKS) })
);
const ONES = PENALTIES.map(() => 1);

export function slotOf(card: Card): number {
  if (isJoker(card)) return JOKER_SLOT;
  return SUITS.indexOf(card.suit) * RANKS + card.rank - LOWEST_RANK;
}

export function tallyOf(cards: readonly Card[]): Tally {
  const tally = new Int8Array(SLOT_COUNT);
  for (const card of cards) tally[slotOf(card)] += 1;
  return tally;
}

export function slotPenalty(slot: number): number {
  return PENALTIES[slot];
}

export function tallyPenalty(tally: Tally): number {
  let total = 0;
  for (let slot = 0; slot < SLOT_COUNT; slot += 1) total += tally[slot] * PENALTIES[slot];
  return total;
}

export function suitsAtRank(tally: Tally, rank: number): number {
  let count = 0;
  for (let suit = 0; suit < SUIT_COUNT; suit += 1) if (tally[suit * RANKS + rank] > 0) count += 1;
  return count;
}

export function presentInWindow(tally: Tally, suit: number, start: number, size: number): number {
  let count = 0;
  for (let i = 0; i < size; i += 1) if (tally[suit * RANKS + start + i] > 0) count += 1;
  return count;
}

export interface Leftover {
  readonly cost: number;
  readonly slots: readonly number[];
}

// Verdeelt een hand zo dat de kaarten die overblijven samen het minst kosten.
// limit: zoek alleen naar iets dat goedkoper is dan deze grens.
export function leastLeftover(tally: Tally, by: "points" | "cards", limit = Infinity): Leftover | null {
  const costs = by === "points" ? PENALTIES : ONES;
  const work = tally.slice();
  const left: number[] = [];
  let best: Leftover | null = null;
  let bestCost = limit;

  const next = (rank: number, cost: number): void => {
    if (cost >= bestCost) return;
    let suit = 0;
    while (rank < RANKS && work[suit * RANKS + rank] === 0) {
      suit += 1;
      if (suit === SUIT_COUNT) {
        suit = 0;
        rank += 1;
      }
    }
    if (rank === RANKS) {
      const jokers = work[JOKER_SLOT];
      const total = cost + jokers * costs[JOKER_SLOT];
      if (total < bestCost) {
        bestCost = total;
        best = { cost: total, slots: [...left, ...Array<number>(jokers).fill(JOKER_SLOT)] };
      }
      return;
    }
    trySets(suit, rank, cost);
    for (let leading = 0; leading <= work[JOKER_SLOT] && leading <= rank; leading += 1) {
      work[JOKER_SLOT] -= leading;
      extendRun(suit, rank, rank, leading, cost);
      work[JOKER_SLOT] += leading;
    }
    const slot = suit * RANKS + rank;
    work[slot] -= 1;
    left.push(slot);
    next(rank, cost + costs[slot]);
    left.pop();
    work[slot] += 1;
  };

  const trySets = (suit: number, rank: number, cost: number): void => {
    const others: number[] = [];
    for (let other = suit + 1; other < SUIT_COUNT; other += 1) {
      if (work[other * RANKS + rank] > 0) others.push(other * RANKS + rank);
    }
    const first = suit * RANKS + rank;
    work[first] -= 1;
    for (let mask = (1 << others.length) - 1; mask >= 0; mask -= 1) {
      let size = 1;
      for (let i = 0; i < others.length; i += 1) if (mask & (1 << i)) size += 1;
      const available = work[JOKER_SLOT];
      for (let jokers = 0; jokers <= available; jokers += 1) {
        if (size + jokers < 3 || size + jokers > SUIT_COUNT) continue;
        for (let i = 0; i < others.length; i += 1) if (mask & (1 << i)) work[others[i]] -= 1;
        work[JOKER_SLOT] -= jokers;
        next(rank, cost);
        work[JOKER_SLOT] += jokers;
        for (let i = 0; i < others.length; i += 1) if (mask & (1 << i)) work[others[i]] += 1;
      }
    }
    work[first] += 1;
  };

  // from: laagste echte kaart; at: volgende plek; length: kaarten tot nu toe.
  const extendRun = (suit: number, from: number, at: number, length: number, cost: number): void => {
    if (length >= 3 && at > from) next(from, cost);
    if (at === RANKS) return;
    const slot = suit * RANKS + at;
    if (work[slot] > 0) {
      work[slot] -= 1;
      extendRun(suit, from, at + 1, length + 1, cost);
      work[slot] += 1;
    }
    if (at > from && work[JOKER_SLOT] > 0) {
      work[JOKER_SLOT] -= 1;
      extendRun(suit, from, at + 1, length + 1, cost);
      work[JOKER_SLOT] += 1;
    }
  };

  next(0, 0);
  return best;
}

// Hoeveel kaarten je nog mist voor de opdracht; bij spel 7 het aantal kaarten dat niet past.
export function cardsMissing(tally: Tally, assignment: Assignment): number {
  if (assignment.kind === "all") return leastLeftover(tally, "cards")?.cost ?? 0;
  const { size, type } = assignment;
  let most = 0;
  if (type === "set") {
    for (let rank = 0; rank < RANKS; rank += 1) most = Math.max(most, suitsAtRank(tally, rank));
  } else {
    for (let suit = 0; suit < SUIT_COUNT; suit += 1) {
      for (let start = 0; start + size <= RANKS; start += 1) {
        most = Math.max(most, presentInWindow(tally, suit, start, size));
      }
    }
  }
  return Math.max(0, size - most - tally[JOKER_SLOT]);
}

// Kun je met deze 14 kaarten uitkomen en er 1 overhouden om weg te gooien?
export function canGoOut(tally: Tally, assignment: Assignment): boolean {
  if (assignment.kind === "all") return leastLeftover(tally, "cards", 2) !== null;
  const jokers = tally[JOKER_SLOT];
  const { size, type } = assignment;
  if (type === "set") {
    for (let rank = 0; rank < RANKS; rank += 1) {
      const suits = suitsAtRank(tally, rank);
      if (suits > 0 && suits + jokers >= size) return true;
    }
    return false;
  }
  for (let suit = 0; suit < SUIT_COUNT; suit += 1) {
    for (let start = 0; start + size <= RANKS; start += 1) {
      const present = presentInWindow(tally, suit, start, size);
      if (present > 0 && present + jokers >= size) return true;
    }
  }
  return false;
}
