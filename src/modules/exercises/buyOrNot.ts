import { assignmentForRound, findWayOut, isNormal, shuffle } from "../../engine";
import type { Card, MeldProposal, NormalCard, Random } from "../../engine";
import { pickRound, plantWayOut, retry, shuffledDeck, takeRandom } from "./dealing";

const HAND_BEFORE_DRAW = 13;

export interface BuyOrNotQuestion {
  readonly round: number;
  readonly hand: readonly Card[];
  readonly offered: Card;
  // null als je met de aangeboden kaart nog niet kunt uitkomen.
  readonly solution: readonly MeldProposal[] | null;
}

// Lijkt op de kaart die je zoekt: zelfde waarde, of dichtbij in dezelfde soort.
export function looksUseful(card: Card, wanted: NormalCard): boolean {
  if (!isNormal(card)) return false;
  if (card.rank === wanted.rank) return true;
  return card.suit === wanted.suit && Math.abs(card.rank - wanted.rank) <= 2;
}

export function createBuyOrNot(random: Random): BuyOrNotQuestion {
  const helps = random() < 0.5;
  const round = pickRound(random);
  const assignment = assignmentForRound(round);
  return retry(() => {
    const deck = shuffledDeck(random);
    const planted = plantWayOut(deck, round, random);
    if (planted === null) return null;
    const wanted = shuffle(planted.filter(isNormal), random)[0];
    const kept = planted.filter((card) => card.id !== wanted.id);
    const hand = shuffle([...kept, ...takeRandom(deck, HAND_BEFORE_DRAW - kept.length)], random);
    if (findWayOut(hand, assignment) !== null) return null;
    const offered = helps ? wanted : deck.find((card) => looksUseful(card, wanted));
    if (offered === undefined) return null;
    const solution = findWayOut([...hand, offered], assignment);
    return (solution !== null) === helps ? { round, hand, offered, solution } : null;
  });
}
