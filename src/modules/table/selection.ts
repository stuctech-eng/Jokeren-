import { applyAction, assignmentForRound, describeAssignment, findFullCover, findMelds, isJoker, meetsAssignment, buildMeld, swapJoker } from "../../engine";
import type { Action, Card, GameState, LayOffSide, MeldProposal } from "../../engine";
import { toInput } from "../computer/computerPlayer";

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
  for (const proposal of findMelds(selected)) {
    const meld = buildMeld(proposal);
    if (!meld.ok || !meetsAssignment(assignment, [meld.value], 1)) continue;
    const rest = findFullCover(selected.filter((card) => !proposal.cards.includes(card)));
    if (rest !== null) return [proposal, ...rest];
  }
  return null;
}

export function layAction(state: GameState, selected: readonly Card[]): Action | null {
  const melds = arrangeSelection(state, selected);
  return melds === null ? null : { type: "layMelds", melds: melds.map(toInput) };
}

export function whyNotLay(state: GameState, selected: readonly Card[]): string {
  const player = state.players[state.currentPlayer];
  if (!player.isOut && findFullCover(selected) !== null) {
    return "Dit past bij elkaar, maar voor dit spel heb je nodig: " +
      describeAssignment(assignmentForRound(state.round)).toLowerCase() + ".";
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
  if (!player.isOut || player.hand.length < 2 || target === undefined) return null;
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
