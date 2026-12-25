import { HIGHEST_RANK, LOWEST_RANK, SUITS, isJoker, isNormal } from "./cards";
import type { Card, NormalCard, Suit } from "./cards";
import { failure, success } from "./result";
import type { Result } from "./result";

export const MIN_MELD_SIZE = 3;
export const MAX_SET_SIZE = SUITS.length;

// Dezelfde waarde, allemaal verschillende soorten.
export interface SetMeld {
  readonly type: "set";
  readonly rank: number;
  readonly cards: readonly Card[];
}

// Opeenvolgend in 1 soort. cards[i] staat op de plek van waarde startRank + i.
export interface RunMeld {
  readonly type: "run";
  readonly suit: Suit;
  readonly startRank: number;
  readonly cards: readonly Card[];
}

export type Meld = SetMeld | RunMeld;

export type MeldProposal = {
  readonly type: "set" | "run";
  readonly cards: readonly Card[];
};

export type LayOffSide = "start" | "end";

export function buildSet(cards: readonly Card[]): Result<SetMeld> {
  if (cards.length < MIN_MELD_SIZE) return failure("Een set heeft minstens 3 kaarten.");
  if (cards.length > MAX_SET_SIZE) return failure("Een set heeft maximaal 4 kaarten.");
  const normals = cards.filter(isNormal);
  if (normals.length === 0) return failure("Een set heeft minstens 1 gewone kaart nodig.");
  const rank = normals[0].rank;
  if (normals.some((card) => card.rank !== rank)) {
    return failure("Alle kaarten in een set moeten dezelfde waarde hebben.");
  }
  if (new Set(normals.map((card) => card.suit)).size !== normals.length) {
    return failure("In een set mag elke soort maar 1 keer voorkomen.");
  }
  return success({ type: "set", rank, cards: [...cards] });
}

// De volgorde van de kaarten bepaalt welke kaart een joker vervangt.
export function buildRun(cards: readonly Card[]): Result<RunMeld> {
  if (cards.length < MIN_MELD_SIZE) return failure("Een rijtje heeft minstens 3 kaarten.");
  const firstIndex = cards.findIndex(isNormal);
  if (firstIndex === -1) return failure("Een rijtje heeft minstens 1 gewone kaart nodig.");
  const first = cards[firstIndex] as NormalCard;
  const startRank = first.rank - firstIndex;
  if (startRank < LOWEST_RANK) return failure("Een rijtje begint op zijn laagst bij de 2.");
  if (startRank + cards.length - 1 > HIGHEST_RANK) return failure("Een rijtje stopt bij de aas.");
  for (let i = 0; i < cards.length; i += 1) {
    const card = cards[i];
    if (isJoker(card)) continue;
    if (card.suit !== first.suit) return failure("Een rijtje bestaat uit 1 soort.");
    if (card.rank !== startRank + i) return failure("De kaarten sluiten niet op elkaar aan.");
  }
  return success({ type: "run", suit: first.suit, startRank, cards: [...cards] });
}

export function buildMeld(proposal: MeldProposal): Result<Meld> {
  return proposal.type === "set" ? buildSet(proposal.cards) : buildRun(proposal.cards);
}

// side is alleen van belang voor een joker aan een rijtje; een gewone kaart past maar aan een kant.
export function addToMeld(meld: Meld, card: Card, side?: LayOffSide): Result<Meld> {
  if (meld.type === "set") return buildSet([...meld.cards, card]);
  if (isJoker(card)) {
    if (side === undefined) return failure("Kies aan welke kant de joker komt.");
    return buildRun(side === "start" ? [card, ...meld.cards] : [...meld.cards, card]);
  }
  if (card.suit !== meld.suit) return failure("Deze kaart heeft een andere soort dan het rijtje.");
  if (card.rank === meld.startRank - 1) return buildRun([card, ...meld.cards]);
  if (card.rank === meld.startRank + meld.cards.length) return buildRun([...meld.cards, card]);
  return failure("Deze kaart sluit niet aan op het rijtje.");
}

// Pakt kaarten uit een combinatie. Geeft terug wat blijft liggen; een rijtje kan in tweeen vallen.
export function removeFromMeld(meld: Meld, cardIds: readonly string[]): Result<readonly Meld[]> {
  if (meld.cards.some((card) => cardIds.includes(card.id) && isJoker(card))) {
    return failure("Een joker pak je alleen door hem te ruilen voor de echte kaart.");
  }
  const parts: Card[][] = [[]];
  for (const card of meld.cards) {
    if (!cardIds.includes(card.id)) parts[parts.length - 1].push(card);
    else if (meld.type === "run") parts.push([]);
  }
  const left: Meld[] = [];
  for (const cards of parts) {
    if (cards.length === 0) continue;
    const part = buildMeld({ type: meld.type, cards });
    if (!part.ok) return failure("Dat kan niet: wat op tafel blijft liggen, klopt dan niet meer.");
    left.push(part.value);
  }
  return success(left);
}

// In een set vervangt de joker elke soort die nog ontbreekt.
export function swapJoker(meld: Meld, card: Card): Result<{ readonly meld: Meld; readonly joker: Card }> {
  if (isJoker(card)) return failure("Je ruilt een joker met een gewone kaart.");
  const index =
    meld.type === "set" ? meld.cards.findIndex(isJoker) : card.rank - meld.startRank;
  const joker = meld.cards[index];
  if (joker === undefined || !isJoker(joker)) {
    return failure("Op die plek ligt geen joker.");
  }
  const cards = meld.cards.map((current, i) => (i === index ? card : current));
  const next = buildMeld({ type: meld.type, cards });
  if (!next.ok) return next;
  return success({ meld: next.value, joker });
}
