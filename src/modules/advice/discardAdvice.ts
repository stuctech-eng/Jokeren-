import { ASSIGNMENTS, assignmentForRound, cardPenalty, createDeck, shuffle } from "../../engine";
import type { Assignment, Card, Random } from "../../engine";
import {
  JOKER_SLOT, RANKS, SLOT_COUNT, SUIT_COUNT, canGoOut, leastLeftover, presentInWindow, slotOf,
  slotPenalty, suitsAtRank, tallyOf, tallyPenalty
} from "./tally";
import type { Tally } from "./tally";

export const TURNS_AHEAD = 5;
const SAMPLES = 1000;
// Spel 7 kost per potje veel meer rekenwerk.
const SAMPLES_ALL = 500;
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

// Hoe nuttig is een kaart voor de opdracht? Hoger is nuttiger.
function usefulness(tally: Tally, slot: number, assignment: Assignment): number {
  if (slot === JOKER_SLOT) return 1000;
  if (tally[slot] > 1) return 0;
  const suit = Math.floor(slot / RANKS);
  const rank = slot % RANKS;
  if (assignment.kind === "meld" && assignment.type === "set") return suitsAtRank(tally, rank) * 10;
  const size = assignment.kind === "meld" ? assignment.size : 3;
  let most = 0;
  let windows = 0;
  for (let start = Math.max(0, rank - size + 1); start <= rank && start + size <= RANKS; start += 1) {
    const present = presentInWindow(tally, suit, start, size);
    if (present > most) {
      most = present;
      windows = 0;
    }
    if (present === most) windows += 1;
  }
  const inRun = most * 10 + windows;
  return assignment.kind === "all" ? Math.max(inRun, suitsAtRank(tally, rank) * 10 + 2) : inRun;
}

// Vaste speelwijze voor de beurten na de eerste keuze: gooi weg wat het minst helpt,
// en bij gelijke waarde de duurste kaart.
export function chooseDiscardSlot(tally: Tally, assignment: Assignment): number {
  const candidates =
    assignment.kind === "all" ? leastLeftover(tally, "cards")?.slots ?? [] : null;
  let worst = -1;
  let lowest = Infinity;
  for (let slot = 0; slot < SLOT_COUNT; slot += 1) {
    if (tally[slot] === 0) continue;
    if (candidates !== null && candidates.length > 0 && !candidates.includes(slot)) continue;
    const value = usefulness(tally, slot, assignment) - slotPenalty(slot) / 100;
    if (value < lowest) {
      lowest = value;
      worst = slot;
    }
  }
  return worst;
}

// Punten die overblijven als je nu uitkomt, alles neerlegt wat past en de duurste losse kaart weggooit.
function pointsAfterGoingOut(tally: Tally, assignment: Assignment): number {
  if (assignment.kind === "all") return 0;
  let fewest = tallyPenalty(tally);
  const consider = (slots: readonly number[]): void => {
    const jokers = slots.filter((slot) => tally[slot] === 0).length;
    if (jokers === slots.length || jokers > tally[JOKER_SLOT]) return;
    const rest = tally.slice();
    for (const slot of slots) if (tally[slot] > 0) rest[slot] -= 1;
    rest[JOKER_SLOT] -= jokers;
    const left = leastLeftover(rest, "points");
    if (left === null) return;
    const dearest = left.slots.reduce((most, slot) => Math.max(most, slotPenalty(slot)), 0);
    fewest = Math.min(fewest, left.cost - dearest);
  };
  if (assignment.type === "set") {
    for (let rank = 0; rank < RANKS; rank += 1) {
      const slots = [0, 1, 2, 3].map((suit) => suit * RANKS + rank);
      consider(slots);
      if (assignment.size === 3) slots.forEach((_, i) => consider(slots.filter((__, j) => j !== i)));
    }
    return fewest;
  }
  for (let suit = 0; suit < SUIT_COUNT; suit += 1) {
    for (let start = 0; start + assignment.size <= RANKS; start += 1) {
      for (let size = assignment.size; start + size <= RANKS; size += 1) {
        const missing = size - presentInWindow(tally, suit, start, size);
        if (missing > tally[JOKER_SLOT]) break;
        consider(Array.from({ length: size }, (_, i) => suit * RANKS + start + i));
      }
    }
  }
  return fewest;
}

function playOn(
  kept: Tally,
  draws: readonly number[],
  assignment: Assignment
): { readonly out: boolean; readonly points: number } {
  const tally = kept.slice();
  for (const draw of draws) {
    tally[draw] += 1;
    if (canGoOut(tally, assignment)) return { out: true, points: pointsAfterGoingOut(tally, assignment) };
    tally[chooseDiscardSlot(tally, assignment)] -= 1;
  }
  return { out: false, points: tallyPenalty(tally) };
}

// Speelt voor elke mogelijke kaart dezelfde reeksen verder, zodat de keuzes eerlijk te vergelijken zijn.
// Er wordt alleen van de stapel gepakt; tegenstanders tellen niet mee.
export function adviseDiscard(
  hand: readonly Card[],
  round: number,
  random: Random,
  samples = round === ASSIGNMENTS.length ? SAMPLES_ALL : SAMPLES
): DiscardAdvice {
  const assignment = assignmentForRound(round);
  const known = new Set(hand.map((card) => card.id));
  const unseen = createDeck().filter((card) => !known.has(card.id)).map(slotOf);
  const futures = Array.from({ length: samples }, () => shuffle(unseen, random).slice(0, TURNS_AHEAD));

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
