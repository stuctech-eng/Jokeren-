import {
  addToMeld, assignmentForRound, findMelds, findWayOut, handPenalty, isJoker, swapJoker
} from "../../engine";
import type { Action, Card, GameState, LayOffSide, Meld, MeldInput, MeldProposal, Random } from "../../engine";
import { chooseDiscardSlot } from "../advice/playOn";
import { cardsMissing, slotOf, tallyOf } from "../advice/tally";

// Kopen zonder meteen uit te komen loont pas bij de lange opdrachten.
const FIRST_ROUND_TO_BUY_AHEAD = 5;
// Af en toe een andere kaart: anders kunnen spelers elkaars laatste kaart eindeloos vasthouden.
const SURPRISE_CHANCE = 0.05;

export function toInput(meld: MeldProposal): MeldInput {
  return { type: meld.type, cardIds: meld.cards.map((card) => card.id) };
}

function sideFor(meld: Meld, card: Card): LayOffSide | null {
  for (const side of ["end", "start"] as const) {
    if (addToMeld(meld, card, side).ok) return side;
  }
  return null;
}

function bestMeld(hand: readonly Card[]): MeldProposal | null {
  let best: MeldProposal | null = null;
  let most = 0;
  for (const meld of findMelds(hand)) {
    const points = handPenalty(meld.cards);
    if (meld.cards.length < hand.length && points > most) {
      best = meld;
      most = points;
    }
  }
  return best;
}

function wantsToBuy(state: GameState): boolean {
  const player = state.players[state.currentPlayer];
  const top = state.discardPile[state.discardPile.length - 1];
  if (top === undefined) return false;
  const together = [...player.hand, top];
  if (player.isOut) {
    if (state.table.some((entry) => sideFor(entry.meld, top) !== null)) return true;
    return findMelds(together).some(
      (meld) => meld.cards.includes(top) && meld.cards.length < together.length
    );
  }
  const assignment = assignmentForRound(state.round);
  if (findWayOut(together, assignment) !== null) return true;
  if (state.round < FIRST_ROUND_TO_BUY_AHEAD) return false;
  return cardsMissing(tallyOf(together), assignment) < cardsMissing(tallyOf(player.hand), assignment);
}

function findSwap(state: GameState, hand: readonly Card[]): Action | null {
  for (const card of hand) {
    for (const entry of state.table) {
      const swapped = swapJoker(entry.meld, card);
      if (!swapped.ok) continue;
      for (const target of state.table) {
        const meld = target.id === entry.id ? swapped.value.meld : target.meld;
        const side = sideFor(meld, swapped.value.joker);
        if (side === null) continue;
        return {
          type: "swapJoker",
          cardId: card.id,
          meldId: entry.id,
          use: { kind: "layOff", meldId: target.id, side }
        };
      }
    }
  }
  return null;
}

function findLayOff(state: GameState, hand: readonly Card[]): Action | null {
  const dearestFirst = [...hand].sort((a, b) => handPenalty([b]) - handPenalty([a]));
  for (const card of dearestFirst) {
    for (const entry of state.table) {
      const side = sideFor(entry.meld, card);
      if (side !== null) return { type: "layOff", cardId: card.id, meldId: entry.id, side };
    }
  }
  return null;
}

function chooseDiscard(state: GameState, random: Random): Card {
  const { hand, isOut } = state.players[state.currentPlayer];
  const normals = hand.filter((card) => !isJoker(card));
  if (normals.length === 0) return hand[0];
  if (random() < SURPRISE_CHANCE) return normals[Math.floor(random() * normals.length)];
  // Na het uitkomen is elk setje of rijtje van 3 goed, daarvoor telt de opdracht.
  const assignment = isOut ? ({ kind: "all" } as const) : assignmentForRound(state.round);
  const slot = chooseDiscardSlot(tallyOf(hand), assignment);
  return hand.find((card) => slotOf(card) === slot) ?? normals[0];
}

// Kiest een zet voor de speler die aan de beurt is. Kijkt alleen naar de eigen hand,
// de tafel en de bovenste weggegooide kaart; nooit naar de kaarten van anderen.
export function chooseAction(state: GameState, random: Random): Action {
  const { hand, isOut } = state.players[state.currentPlayer];
  if (state.phase === "draw") {
    const stockEmpty = state.stock.length === 0 && state.discardPile.length < 2;
    return stockEmpty || wantsToBuy(state) ? { type: "buyDiscard" } : { type: "drawStock" };
  }
  if (!isOut) {
    const way = findWayOut(hand, assignmentForRound(state.round));
    if (way !== null) return { type: "layMelds", melds: way.map(toInput) };
  } else if (hand.length > 1) {
    const meld = bestMeld(hand);
    if (meld !== null) return { type: "layMelds", melds: [toInput(meld)] };
    const move = findSwap(state, hand) ?? findLayOff(state, hand);
    if (move !== null) return move;
  }
  return { type: "discard", cardId: chooseDiscard(state, random).id };
}
