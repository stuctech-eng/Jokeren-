import { assignmentForRound, findSureWayOut, isNormal, shuffle } from "../../engine";
import type { Card, MeldProposal, NormalCard, Random } from "../../engine";
import { pickRound, plantWayOut, retry, shuffledDeck, takeRandom } from "./dealing";

const HAND_BEFORE_DRAW = 13;
// Bij spel 7 moet alles passen: de kaart die je daarna van de stapel pakt, gooi je weg.
const HAND_AFTER_BUYING = 14;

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
    const planted = plantWayOut(deck, round, random, HAND_AFTER_BUYING);
    if (planted === null) return null;
    const wanted = shuffle(planted.filter(isNormal), random)[0];
    const kept = planted.filter((card) => card.id !== wanted.id);
    const hand = shuffle([...kept, ...takeRandom(deck, HAND_BEFORE_DRAW - kept.length)], random);
    if (findSureWayOut(hand, assignment) !== null) return null;
    const offered = helps ? wanted : deck.find((card) => looksUseful(card, wanted));
    if (offered === undefined) return null;
    const solution = findSureWayOut([...hand, offered], assignment);
    return (solution !== null) === helps ? { round, hand, offered, solution } : null;
  });
}
