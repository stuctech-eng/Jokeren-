import { cardPenalty, createDeck, handPenalty, isJoker, isNormal, shuffle, HIGHEST_RANK } from "../../engine";
import type { Card, Random } from "../../engine";
import { takeRandom } from "./dealing";

const JOKER_CHANCE = 0.3;
const OPTION_COUNT = 4;

export interface CountPointsQuestion {
  readonly hand: readonly Card[];
  readonly answer: number;
  readonly options: readonly number[];
  // Per kaart de punten, in dezelfde volgorde als hand.
  readonly points: readonly number[];
}

export function createCountPoints(random: Random): CountPointsQuestion {
  const deck = shuffle(createDeck(), random);
  const joker = random() < JOKER_CHANCE ? deck.filter(isJoker).slice(0, 1) : [];
  const size = 3 + Math.floor(random() * 4);
  const hand = shuffle([...joker, ...takeRandom(deck, size - joker.length)], random);
  const answer = handPenalty(hand);

  // Eerst fouten die mensen echt maken: aas als 11 of 1, joker als 10.
  const aces = hand.filter((card) => isNormal(card) && card.rank === HIGHEST_RANK).length;
  const likely = [answer + aces, answer - 9 * aces, answer - 15 * joker.length];
  const near = shuffle([answer + 10, answer - 10, answer + 2, answer - 2, answer + 5, answer - 5], random);
  const wrong = [...new Set([...likely, ...near])].filter((value) => value > 0 && value !== answer);
  const options = [answer, ...wrong.slice(0, OPTION_COUNT - 1)].sort((a, b) => a - b);
  return { hand, answer, options, points: hand.map(cardPenalty) };
}
