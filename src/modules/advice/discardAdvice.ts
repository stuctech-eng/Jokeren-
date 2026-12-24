import { assignmentForRound, cardPenalty } from "../../engine";
import type { Card, Random } from "../../engine";
import { dealFutures, playOn, samplesFor } from "./playOn";
import { slotOf, tallyOf } from "./tally";

// Kleinere verschillen zijn niet betekenisvol genoeg om een keuze fout te noemen.
// Bij een kleine kans telt een klein verschil zwaarder, vandaar ook een deel van de beste kans.
const CHANCE_MARGIN = 0.03;
const CHANCE_MARGIN_SHARE = 0.15;
const VALUE_MARGIN = 3;

export interface DiscardOption {
  readonly card: Card;
  // Kans om binnen TURNS_AHEAD beurten uit te komen.
  readonly chance: number;
  // Gemiddeld aantal punten dat je na die beurten nog in je hand hebt.
  readonly points: number;
  // Valt de kans binnen de marge van de beste kans?
  readonly keepsChance: boolean;
  readonly good: boolean;
}

export interface DiscardAdvice {
  readonly best: DiscardOption;
  readonly options: readonly DiscardOption[];
}

// Weegt kans en punten samen: 1% meer kans telt even zwaar als 1 punt minder. Lager is beter.
function weigh(result: { readonly chance: number; readonly points: number }): number {
  return result.points - result.chance * 100;
}

// Speelt voor elke mogelijke kaart dezelfde reeksen verder, zodat de keuzes eerlijk te vergelijken zijn.
// Er wordt alleen van de stapel gepakt; tegenstanders tellen niet mee.
export function adviseDiscard(
  hand: readonly Card[],
  round: number,
  random: Random,
  samples = samplesFor(round)
): DiscardAdvice {
  const assignment = assignmentForRound(round);
  const futures = dealFutures(hand, samples, random);

  const bySlot = new Map<number, { chance: number; points: number }>();
  for (const card of hand) {
    const slot = slotOf(card);
    if (bySlot.has(slot)) continue;
    const kept = tallyOf(hand);
    kept[slot] -= 1;
    let outs = 0;
    let points = 0;
    for (const draws of futures) {
      const result = playOn(kept, draws, assignment);
      if (result.out) outs += 1;
      points += result.points;
    }
    bySlot.set(slot, { chance: outs / samples, points: points / samples });
  }

  const results = hand.map((card) => ({ card, ...bySlot.get(slotOf(card))! }));
  const topChance = Math.max(...results.map((result) => result.chance));
  const lowestChance = topChance - Math.min(CHANCE_MARGIN, topChance * CHANCE_MARGIN_SHARE);
  const contenders = results.filter((result) => result.chance >= lowestChance);
  const leader = contenders.reduce((a, b) => (weigh(b) < weigh(a) ? b : a));
  const options = results.map((result) => {
    const keepsChance = contenders.includes(result);
    // Een kaart die net zo duur is als de beste keuze is ook goed: het verschil in punten
    // komt dan alleen door de vaste speelwijze in de beurten erna.
    const cheapEnough =
      weigh(result) <= weigh(leader) + VALUE_MARGIN ||
      cardPenalty(result.card) >= cardPenalty(leader.card);
    return { ...result, keepsChance, good: keepsChance && cheapEnough };
  });
  const best = options[results.indexOf(leader)];
  return { best, options };
}
