import { assignmentForRound, findWayOut, shuffle } from "../../engine";
import type { Card, Random } from "../../engine";
import { adviseDiscard } from "../advice/discardAdvice";
import type { DiscardAdvice, DiscardOption } from "../advice/discardAdvice";
import { cardName } from "../labels";
import { pickRound, plantWayOut, retry, shuffledDeck, takeRandom } from "./dealing";

const HAND_AFTER_DRAW = 14;
// Bij een kansloze hand valt er weinig te leren.
const MIN_CHANCE = 0.08;
const QUICK_SAMPLES = 60;

export interface WhatToDiscardQuestion {
  readonly round: number;
  readonly hand: readonly Card[];
  readonly advice: DiscardAdvice;
}

// almost: even goed om uit te komen, maar je houdt meer punten over.
export type DiscardGrade = "right" | "almost" | "wrong";

export interface WhatToDiscardResult {
  readonly chosen: DiscardOption;
  readonly grade: DiscardGrade;
  readonly message: string;
  readonly alsoGood: readonly string[];
}

export function createWhatToDiscard(random: Random, fixedRound?: number): WhatToDiscardQuestion {
  const round = fixedRound ?? pickRound(random);
  const hand = retry(() => {
    const deck = shuffledDeck(random);
    const planted = plantWayOut(deck, round, random);
    if (planted === null) return null;
    // Bij lange opdrachten missen er soms 2 kaarten, anders altijd 1.
    const missing = planted.length > 4 && random() < 0.5 ? 2 : 1;
    const kept = shuffle(planted, random).slice(missing);
    const cards = shuffle([...kept, ...takeRandom(deck, HAND_AFTER_DRAW - kept.length)], random);
    if (findWayOut(cards, assignmentForRound(round)) !== null) return null;
    return adviseDiscard(cards, round, random, QUICK_SAMPLES).best.chance >= MIN_CHANCE ? cards : null;
  });
  return { round, hand, advice: adviseDiscard(hand, round, random) };
}

export function checkWhatToDiscard(question: WhatToDiscardQuestion, card: Card): WhatToDiscardResult {
  const { best, options } = question.advice;
  const chosen = options.find((option) => option.card.id === card.id);
  if (chosen === undefined) throw new Error("Deze kaart zit niet in de hand.");
  const shown = [cardName(chosen.card), cardName(best.card)];
  const goodNames = options.filter((option) => option.good).map((option) => cardName(option.card));
  const alsoGood = [...new Set(goodNames)].filter((name) => !shown.includes(name));
  let message = "Die kun je het beste missen.";
  if (chosen.good && chosen !== best) message = "Een goede keuze. Het scheelt bijna niets met de beste.";
  let grade: DiscardGrade = "right";
  if (!chosen.good && chosen.keepsChance) {
    grade = "almost";
    message =
      "Voor het uitkomen maakt het bijna niets uit. Alleen als een ander eerder uit is, houd je meer punten over.";
  } else if (!chosen.good) {
    grade = "wrong";
    message = "Deze kaart kun je nog gebruiken om uit te komen.";
  }
  return { chosen, grade, message, alsoGood };
}
