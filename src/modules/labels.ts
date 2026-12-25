import { buildRun, isJoker, isNormal } from "../engine";
import type { Card, MeldProposal, Suit } from "../engine";

const FACES: Record<number, { short: string; name: string }> = {
  11: { short: "B", name: "boer" },
  12: { short: "V", name: "vrouw" },
  13: { short: "H", name: "heer" },
  14: { short: "A", name: "aas" }
};

const PLURALS: Record<number, string> = {
  2: "twee\u00ebn",
  3: "drie\u00ebn",
  4: "vieren",
  5: "vijven",
  6: "zessen",
  7: "zevens",
  8: "achten",
  9: "negens",
  10: "tienen",
  11: "boeren",
  12: "vrouwen",
  13: "heren",
  14: "azen"
};

export function rankShort(rank: number): string {
  return FACES[rank]?.short ?? String(rank);
}

export function rankName(rank: number): string {
  return FACES[rank]?.name ?? String(rank);
}

export function rankPlural(rank: number): string {
  return PLURALS[rank];
}

export function placeName(suit: Suit, rank: number): string {
  return suit + " " + rankName(rank);
}

export function cardName(card: Card): string {
  return isJoker(card) ? "joker" : placeName(card.suit, card.rank);
}

// Verwacht een geldige combinatie.
export function describeMeld(meld: MeldProposal): string {
  const jokerIndex = meld.cards.findIndex(isJoker);
  if (meld.type === "set") {
    const rank = meld.cards.filter(isNormal)[0].rank;
    const text = meld.cards.length + " " + rankPlural(rank) + " van verschillende soorten.";
    return jokerIndex === -1 ? text : text + " De joker telt als een soort die nog ontbreekt.";
  }
  const run = buildRun(meld.cards);
  if (!run.ok) throw new Error(run.reason);
  const { suit, startRank, cards } = run.value;
  const text =
    placeName(suit, startRank) + " tot en met " + placeName(suit, startRank + cards.length - 1) + ".";
  const upper = text[0].toUpperCase() + text.slice(1);
  if (jokerIndex === -1) return upper;
  return upper + " De joker is hier " + placeName(suit, startRank + jokerIndex) + ".";
}

export function joinNames(names: readonly string[]): string {
  return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " en " + names[names.length - 1];
}
