import { assignmentForRound, findWayOut } from "../../engine";
import type { GameState, Random } from "../../engine";
import { adviseBuy } from "../advice/buyAdvice";
import { adviseDiscard } from "../advice/discardAdvice";
import { chooseAction } from "../computer/computerPlayer";
import { cardName } from "../labels";

export interface Tip {
  readonly text: string;
  // Kaarten die alvast worden gekozen.
  readonly cardIds: readonly string[];
}

const TIP_SAMPLES = 300;
const never = (): number => 1;

function drawTip(state: GameState, random: Random): Tip {
  const { hand, isOut } = state.players[state.currentPlayer];
  const top = state.discardPile[state.discardPile.length - 1];
  const stock = { text: "Pak van de stapel, dat is gratis.", cardIds: [] };
  if (top === undefined) return stock;
  const name = cardName(top);
  if (isOut) {
    const buys = chooseAction(state, never).type === "buyDiscard";
    return buys ? { text: "Koop " + name + ", die kun je meteen neerleggen.", cardIds: [] } : stock;
  }
  if (findWayOut([...hand, top], assignmentForRound(state.round)) !== null) {
    return { text: "Koop " + name + ", dan kun je meteen uitkomen.", cardIds: [] };
  }
  const { verdict } = adviseBuy(hand, top, state.round, random, TIP_SAMPLES);
  if (verdict === "buy") return { text: "Koop " + name + ", je kans stijgt flink.", cardIds: [] };
  if (verdict === "either") return { text: "Kopen mag, maar het scheelt niet veel.", cardIds: [] };
  return stock;
}

export function giveTip(state: GameState, random: Random): Tip {
  if (state.phase === "draw") return drawTip(state, random);
  const { hand, isOut } = state.players[state.currentPlayer];
  const move = chooseAction(state, never);
  const nameOf = (id: string): string => {
    const card = hand.find((candidate) => candidate.id === id);
    return card === undefined ? "deze kaart" : cardName(card);
  };
  if (move.type === "layMelds") {
    return {
      text: isOut ? "Deze kaarten kun je neerleggen." : "Hiermee kun je uitkomen.",
      cardIds: move.melds.flatMap((meld) => meld.cardIds)
    };
  }
  if (move.type === "layOff") {
    return { text: "Leg " + nameOf(move.cardId) + " aan op tafel.", cardIds: [move.cardId] };
  }
  if (move.type === "swapJoker") {
    return { text: "Met " + nameOf(move.cardId) + " kun je de joker van tafel ruilen.", cardIds: [move.cardId] };
  }
  if (!isOut && hand.length === 14) {
    const { best } = adviseDiscard(hand, state.round, random, TIP_SAMPLES);
    return { text: cardName(best.card)[0].toUpperCase() + cardName(best.card).slice(1) + " kun je het beste missen.", cardIds: [best.card.id] };
  }
  const cardId = move.type === "discard" ? move.cardId : hand[0].id;
  return { text: "Gooi " + nameOf(cardId) + " weg.", cardIds: [cardId] };
}
