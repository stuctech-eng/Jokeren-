import { describeAssignment, assignmentForRound } from "../../engine";
import type { Action, GameState } from "../../engine";
import { cardName, joinNames } from "../labels";

// Wat een computerspeler deed, als vervolg op zijn naam: "Annie koopt ruiten 6".
export function describeAction(before: GameState, action: Action): string {
  const player = before.players[before.currentPlayer];
  const nameOf = (id: string): string => {
    const card = player.hand.find((candidate) => candidate.id === id);
    return card === undefined ? "een kaart" : cardName(card);
  };
  switch (action.type) {
    case "drawStock":
      return "pakt van de stapel";
    case "buyDiscard":
      return "koopt " + cardName(before.discardPile[before.discardPile.length - 1]);
    case "layMelds":
      return player.isOut
        ? "legt kaarten neer"
        : "komt uit: " + describeAssignment(assignmentForRound(before.round)).toLowerCase();
    case "layOff":
      return "legt " + nameOf(action.cardId) + " aan";
    case "layOffMany":
      return "legt " + joinNames(action.steps.map((step) => nameOf(step.cardId))) + " aan";
    case "swapJoker":
      return "ruilt de joker voor " + nameOf(action.cardId);
    case "shift":
      return "schuift met kaarten van tafel";
    case "discard":
      return "gooit " + nameOf(action.cardId) + " weg";
  }
}

export function formatMoney(cents: number): string {
  return cents + " cent";
}
