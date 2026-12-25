import { assignmentForRound, findSureWayOut, findWayOut, isJoker, mayPlayFreely } from "../../engine";
import type { Action, Card, GameState, Random } from "../../engine";
import { chooseDiscardSlot } from "../advice/playOn";
import { cardsMissing, slotOf, tallyOf } from "../advice/tally";
import { cardsLeftAfterPlaying, findFreeMove, toInput } from "./freeMoves";
import { BEST_SKILL } from "./levels";
import type { Skill } from "./levels";

function wantsToBuy(state: GameState, skill: Skill, mayShift: boolean): boolean {
  const { hand, isOut } = state.players[state.currentPlayer];
  const top = state.discardPile[state.discardPile.length - 1];
  if (top === undefined || state.hasBought) return false;
  const together = [...hand, top];
  if (isOut) {
    // Een gekochte kaart is er een extra, dus hij moet meer dan zichzelf kwijtraken.
    return cardsLeftAfterPlaying(state, together, mayShift) < cardsLeftAfterPlaying(state, hand, mayShift);
  }
  const assignment = assignmentForRound(state.round);
  if (findSureWayOut(hand, assignment) !== null) return false;
  if (findSureWayOut(together, assignment) !== null) return true;
  if (state.round < skill.buysAheadFrom) return false;
  return cardsMissing(tallyOf(together), assignment) < cardsMissing(tallyOf(hand), assignment);
}

function chooseDiscard(state: GameState, random: Random, skill: Skill): Card {
  const { hand, isOut } = state.players[state.currentPlayer];
  const normals = hand.filter((card) => !isJoker(card));
  if (normals.length === 0) return hand[0];
  if (random() < skill.surprise) return normals[Math.floor(random() * normals.length)];
  // Na het uitkomen is elk setje of rijtje van 3 goed, daarvoor telt de opdracht.
  const assignment = isOut ? ({ kind: "all" } as const) : assignmentForRound(state.round);
  const slot = chooseDiscardSlot(tallyOf(hand), assignment);
  return hand.find((card) => slotOf(card) === slot) ?? normals[0];
}

// Kiest een zet voor de speler die aan de beurt is. Kijkt alleen naar de eigen hand,
// de tafel en de bovenste weggegooide kaart; nooit naar de kaarten van anderen.
export function chooseAction(state: GameState, random: Random, skill: Skill = BEST_SKILL): Action {
  const { hand, isOut } = state.players[state.currentPlayer];
  if (state.phase === "draw") {
    const buys = random() >= skill.overlook && wantsToBuy(state, skill, random() < skill.shifts);
    return buys ? { type: "buyDiscard" } : { type: "drawStock" };
  }
  if (!isOut) {
    const way = findWayOut(hand, assignmentForRound(state.round));
    if (way !== null) return { type: "layMelds", melds: way.map(toInput) };
  } else if (mayPlayFreely(state) && random() >= skill.overlook) {
    const move = findFreeMove(state, random() < skill.shifts);
    if (move !== null) return move;
  }
  return { type: "discard", cardId: chooseDiscard(state, random, skill).id };
}
