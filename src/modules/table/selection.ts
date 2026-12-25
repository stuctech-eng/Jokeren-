import {
  applyAction, assignmentForRound, buildMeld, describeAssignment, findFullCover, findMelds, isJoker,
  mayPlayFreely, meetsAssignment, removeFromMeld, swapJoker
} from "../../engine";
import type { Action, Card, GameState, LayOffSide, MeldProposal } from "../../engine";
import { toInput } from "../computer/freeMoves";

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
  return isJoker(card) && target?.meld.type === "run" ? ["start", "end"] : [undefined];
}

function sideLabel(side: LayOffSide | undefined): string {
  if (side === undefined) return "Aanleggen";
  return side === "start" ? "Links aanleggen" : "Rechts aanleggen";
}

export function layOffOptions(state: GameState, card: Card, meldId: string): MoveOption[] {
  return sidesFor(state, card, meldId)
    .map((side) => ({ label: sideLabel(side), action: { type: "layOff", cardId: card.id, meldId, side } as const }))
    .filter((option) => isAllowed(state, option.action));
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
