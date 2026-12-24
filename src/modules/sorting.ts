import { SUITS, isJoker } from "../engine";
import type { Card } from "../engine";

export type SortMode = "suit" | "rank";

// Rood en zwart wisselen elkaar af, zodat de groepen goed te onderscheiden zijn.
const SUIT_ORDER = [SUITS[0], SUITS[2], SUITS[1], SUITS[3]];

export function sortHand(cards: readonly Card[], mode: SortMode): Card[] {
  return [...cards].sort((a, b) => {
    if (isJoker(a) || isJoker(b)) return Number(isJoker(a)) - Number(isJoker(b));
    const bySuit = SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit);
    const byRank = a.rank - b.rank;
    return mode === "suit" ? bySuit || byRank : byRank || bySuit;
  });
}
