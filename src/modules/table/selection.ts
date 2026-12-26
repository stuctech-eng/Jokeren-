import {
  addToMeld, applyAction, assignmentForRound, buildMeld, describeAssignment, findFullCover, findMelds, isJoker,
  mayPlayFreely, meetsAssignment, removeFromMeld, swapJoker
} from "../../engine";
import type { Action, Card, GameState, LayOffSide, LayOffStep, Meld, MeldProposal } from "../../engine";
import { toInput } from "../computer/freeMoves";
import { rankShort } from "../labels";

const SIDES: readonly LayOffSide[] = ["start", "end"];

export interface MoveOption {
  readonly label: string;
  readonly action: Action;
}

// Deze zetten gebruiken geen toeval.
const noRandom = (): number => 0;

function isAllowed(state: GameState, action: Action): boolean {
  return applyAction(state, action, noRandom).ok;
}

// Verdeelt de gekozen kaarten zelf over setjes en rijtjes, zo dat het aan de opdracht voldoet.
export function arrangeSelection(state: GameState, selected: readonly Card[]): MeldProposal[] | null {
  const player = state.players[state.currentPlayer];
  const assignment = assignmentForRound(state.round);
  if (player.isOut || assignment.kind === "all") return selected.length === 0 ? null : findFullCover(selected);
  const proposal = findMelds(selected).find((option) => {
    const meld = buildMeld(option);
    return option.cards.length === selected.length && meld.ok && meetsAssignment(assignment, [meld.value], 1);
  });
  return proposal === undefined ? null : [proposal];
}

export function layAction(state: GameState, selected: readonly Card[]): Action | null {
  const melds = arrangeSelection(state, selected);
  return melds === null ? null : { type: "layMelds", melds: melds.map(toInput) };
}

export function whyNotLay(state: GameState, selected: readonly Card[]): string {
  const player = state.players[state.currentPlayer];
  if (!player.isOut && findFullCover(selected) !== null) {
    return "Leg nu precies dit neer: " + describeAssignment(assignmentForRound(state.round)).toLowerCase() +
      ". De rest mag vanaf je volgende beurt.";
  }
  return "Deze kaarten passen niet allemaal in een setje of rijtje.";
}

function sidesFor(state: GameState, card: Card, meldId: string): readonly (LayOffSide | undefined)[] {
  const target = state.table.find((entry) => entry.id === meldId);
  return isJoker(card) && target?.meld.type === "run" ? SIDES : [undefined];
}

function sideLabel(side: LayOffSide | undefined): string {
  if (side === undefined) return "Aanleggen";
  return side === "start" ? "Links aanleggen" : "Rechts aanleggen";
}

function layOffOne(state: GameState, card: Card, meldId: string): MoveOption[] {
  return sidesFor(state, card, meldId)
    .map((side) => ({ label: sideLabel(side), action: { type: "layOff", cardId: card.id, meldId, side } as const }))
    .filter((option) => isAllowed(state, option.action));
}

interface LayOffPlan {
  readonly meld: Meld;
  readonly steps: readonly LayOffStep[];
}

// Rijtjes met hetzelfde begin en einde zijn gelijk: jokers vullen dan dezelfde plekken.
function planKey({ meld, steps }: LayOffPlan): string {
  const placed = steps.map((step) => step.cardId).sort().join(" ");
  return (meld.type === "run" ? meld.startRank : "") + "|" + placed;
}

// Zoekt zelf de volgorde waarin alle kaarten aan de combinatie passen, bijvoorbeeld eerst de 7 en dan de 6.
function planLayOffs(meld: Meld, cards: readonly Card[]): LayOffPlan[] {
  let plans: LayOffPlan[] = [{ meld, steps: [] }];
  for (let count = 0; count < cards.length; count += 1) {
    const longer = new Map<string, LayOffPlan>();
    for (const plan of plans) {
      for (const card of cards.filter((other) => plan.steps.every((step) => step.cardId !== other.id))) {
        for (const side of isJoker(card) && meld.type === "run" ? SIDES : [undefined]) {
          const next = addToMeld(plan.meld, card, side);
          if (!next.ok) continue;
          const found = { meld: next.value, steps: [...plan.steps, { cardId: card.id, side }] };
          longer.set(planKey(found), found);
        }
      }
    }
    plans = [...longer.values()];
  }
  return plans;
}

function planLabel({ meld }: LayOffPlan): string {
  if (meld.type === "set") return "Aanleggen";
  return "Maak " + rankShort(meld.startRank) + " t/m " + rankShort(meld.startRank + meld.cards.length - 1);
}

// Alle manieren om de gekozen kaarten samen bij deze combinatie te leggen.
export function layOffOptions(state: GameState, cards: readonly Card[], meldId: string): MoveOption[] {
  const target = state.table.find((entry) => entry.id === meldId);
  if (cards.length === 0 || target === undefined) return [];
  if (cards.length === 1) return layOffOne(state, cards[0], meldId);
  const options = planLayOffs(target.meld, cards)
    .map((plan) => ({ label: planLabel(plan), action: { type: "layOffMany", meldId, steps: plan.steps } as const }))
    .filter((option) => isAllowed(state, option.action));
  return options.length === 1 ? [{ ...options[0], label: "Aanleggen" }] : options;
}

export function whyNotLayOff(state: GameState, cards: readonly Card[]): string {
  const { hand } = state.players[state.currentPlayer];
  if (state.phase === "play" && cards.length === hand.length) return "Houd 1 kaart over om weg te gooien.";
  if (cards.length === 1) return "Deze kaart past nergens op tafel.";
  return "Samen passen deze kaarten nergens op tafel. Probeer ze 1 voor 1.";
}

// Of je met 1 kaart uit deze combinatie en de gekozen kaarten ook een nieuwe kunt maken.
export function canShiftFrom(state: GameState, selected: readonly Card[], meldId: string): boolean {
  return takeableCards(state, meldId, []).some((card) => {
    const action = shiftAction(selected, [card]);
    return action !== null && isAllowed(state, action);
  });
}

// De joker die je krijgt als je card legt op zijn plek in deze combinatie.
export function jokerFor(state: GameState, card: Card, meldId: string): Card | null {
  const player = state.players[state.currentPlayer];
  const target = state.table.find((entry) => entry.id === meldId);
  if (!mayPlayFreely(state) || player.hand.length < (state.phase === "play" ? 2 : 1) || target === undefined) return null;
  const swapped = swapJoker(target.meld, card);
  return swapped.ok ? swapped.value.joker : null;
}

// Waar de geruilde joker heen kan op targetId.
export function jokerLayOffOptions(
  state: GameState,
  card: Card,
  meldId: string,
  joker: Card,
  targetId: string
): MoveOption[] {
  return sidesFor(state, joker, targetId)
    .map((side) => ({
      label: sideLabel(side),
      action: { type: "swapJoker", cardId: card.id, meldId, use: { kind: "layOff", meldId: targetId, side } } as const
    }))
    .filter((option) => isAllowed(state, option.action));
}

// De geruilde joker samen met kaarten uit je hand als nieuwe combinatie.
export function jokerMeldAction(
  state: GameState,
  card: Card,
  meldId: string,
  joker: Card,
  selected: readonly Card[]
): Action | null {
  const all = [...selected, joker];
  const meld = findMelds(all).find((option) => option.cards.length === all.length);
  if (meld === undefined) return null;
  const action: Action = {
    type: "swapJoker", cardId: card.id, meldId, use: { kind: "newMeld", meld: toInput(meld) }
  };
  return isAllowed(state, action) ? action : null;
}

// Welke kaarten je uit deze combinatie kunt pakken, naast wat je er al uit hebt gekozen.
export function takeableCards(state: GameState, meldId: string, chosen: readonly Card[]): Card[] {
  const target = state.table.find((entry) => entry.id === meldId);
  if (target === undefined || !mayPlayFreely(state)) return [];
  const { meld } = target;
  const taken = meld.cards.filter((card) => chosen.some((other) => other.id === card.id));
  return meld.cards.filter((card) => {
    if (taken.includes(card)) return true;
    return removeFromMeld(meld, [...taken, card].map((other) => other.id)).ok;
  });
}

// Eigen kaarten en kaarten van tafel samen als 1 nieuwe combinatie.
export function shiftAction(selected: readonly Card[], fromTable: readonly Card[]): Action | null {
  const all = [...selected, ...fromTable];
  const meld = findMelds(all).find((option) => option.cards.length === all.length);
  return meld === undefined ? null : { type: "shift", meld: toInput(meld) };
}
