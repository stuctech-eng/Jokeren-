import { ASSIGNMENTS, createDeck, shuffle } from "../../engine";
import type { Assignment, Card, Random } from "../../engine";
import {
  JOKER_SLOT, RANKS, SLOT_COUNT, SUIT_COUNT, canGoOut, leastLeftover, presentInWindow, slotOf,
  slotPenalty, suitsAtRank, tallyPenalty
} from "./tally";
import type { Tally } from "./tally";

export const TURNS_AHEAD = 5;
const SAMPLES = 1000;
// Spel 7 kost per potje veel meer rekenwerk.
const SAMPLES_ALL = 500;

function slotsOf(tally: Tally): number[] {
  const slots: number[] = [];
  for (let slot = 0; slot < SLOT_COUNT; slot += 1) if (tally[slot] > 0) slots.push(slot);
  return slots;
}

export function samplesFor(round: number): number {
  return round === ASSIGNMENTS.length ? SAMPLES_ALL : SAMPLES;
}

// Reeksen kaarten die je van de stapel kunt pakken, zonder de kaarten die je al ziet.
export function dealFutures(seen: readonly Card[], samples: number, random: Random): number[][] {
  const known = new Set(seen.map((card) => card.id));
  const unseen = createDeck().filter((card) => !known.has(card.id)).map(slotOf);
  return Array.from({ length: samples }, () => shuffle(unseen, random).slice(0, TURNS_AHEAD));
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

// Punten die overblijven nadat je bent uitgekomen en de duurste losse kaart hebt weggegooid.
// De beurt van uitkomen leg je alleen de opdracht neer. Heb je daarna nog een beurt (playsOn),
// dan gaat ook de rest neer die past, en mag de opdracht zelf langer worden.
function pointsAfterGoingOut(tally: Tally, assignment: Assignment, playsOn: boolean): number {
  if (assignment.kind === "all") return 0;
  let fewest = tallyPenalty(tally);
  const consider = (slots: readonly number[]): void => {
    const jokers = slots.filter((slot) => tally[slot] === 0).length;
    if (jokers === slots.length || jokers > tally[JOKER_SLOT]) return;
    const rest = tally.slice();
    for (const slot of slots) if (tally[slot] > 0) rest[slot] -= 1;
    rest[JOKER_SLOT] -= jokers;
    const left = playsOn ? leastLeftover(rest, "points") : { cost: tallyPenalty(rest), slots: slotsOf(rest) };
    if (left === null) return;
    const dearest = left.slots.reduce((most, slot) => Math.max(most, slotPenalty(slot)), 0);
    fewest = Math.min(fewest, left.cost - dearest);
  };
  if (assignment.type === "set") {
    for (let rank = 0; rank < RANKS; rank += 1) {
      const slots = [0, 1, 2, 3].map((suit) => suit * RANKS + rank);
      if (playsOn || assignment.size === slots.length) consider(slots);
      if (assignment.size === 3) slots.forEach((_, i) => consider(slots.filter((__, j) => j !== i)));
    }
    return fewest;
  }
  for (let suit = 0; suit < SUIT_COUNT; suit += 1) {
    for (let start = 0; start + assignment.size <= RANKS; start += 1) {
      for (let size = assignment.size; start + size <= RANKS; size += 1) {
        if (size > assignment.size && !playsOn) break;
        const missing = size - presentInWindow(tally, suit, start, size);
        if (missing > tally[JOKER_SLOT]) break;
        consider(Array.from({ length: size }, (_, i) => suit * RANKS + start + i));
      }
    }
  }
  return fewest;
}

export interface Outcome {
  readonly out: boolean;
  readonly points: number;
}

// kept: je hand voor het pakken. Elke beurt: pak de volgende kaart, kom uit als het kan, gooi anders weg.
export function playOn(
  kept: Tally,
  draws: readonly number[],
  assignment: Assignment
): Outcome {
  const tally = kept.slice();
  for (let turn = 0; turn < draws.length; turn += 1) {
    tally[draws[turn]] += 1;
    if (canGoOut(tally, assignment)) {
      return { out: true, points: pointsAfterGoingOut(tally, assignment, turn < draws.length - 1) };
    }
    tally[chooseDiscardSlot(tally, assignment)] -= 1;
  }
  return { out: false, points: tallyPenalty(tally) };
}
