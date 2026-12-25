import { assignmentForRound, findSureWayOut } from "../../engine";
import type { GameState, Random } from "../../engine";
import { adviseBuy } from "../advice/buyAdvice";
import { adviseDiscard } from "../advice/discardAdvice";
import { chooseAction } from "../computer/computerPlayer";
import { cardName } from "../labels";

export interface Tip {
  readonly text: string;
  // Kaarten uit je hand die alvast worden gekozen.
  readonly cardIds: readonly string[];
  // Kaarten van tafel die alvast worden gekozen, bij schuiven.
  readonly tableIds?: readonly string[];
  readonly buys?: boolean;
}

const TIP_SAMPLES = 300;
// Geen toeval: de computerspeler slaat dan niets over en gooit niet zomaar iets weg.
const best = (): number => 0.999;

function capitalize(text: string): string {
  return text[0].toUpperCase() + text.slice(1);
}

function drawTip(state: GameState, random: Random): Tip {
  const { hand, isOut } = state.players[state.currentPlayer];
  const top = state.discardPile[state.discardPile.length - 1];
  const stock: Tip = { text: "Koop niet. Pak alleen van de stapel.", cardIds: [] };
  const eat: Tip = { text: "Pak nu een kaart van de stapel.", cardIds: [] };
  const assignment = assignmentForRound(state.round);
  const way = isOut ? null : findSureWayOut(hand, assignment);
  if (way !== null) {
    return {
      text: "Hiermee kun je nu al uitkomen.",
      cardIds: way.flatMap((meld) => meld.cards.map((card) => card.id))
    };
  }
  if (state.cameOut || state.hasBought || top === undefined) return eat;
  const name = cardName(top);
  const buy = (reason: string): Tip => ({ text: "Koop " + name + ", " + reason, cardIds: [], buys: true });
  if (isOut) {
    return chooseAction(state, best).type === "buyDiscard" ? buy("daarmee raak je meer kaarten kwijt.") : stock;
  }
  if (findSureWayOut([...hand, top], assignment) !== null) return buy("dan kun je meteen uitkomen.");
  const { verdict } = adviseBuy(hand, top, state.round, random, TIP_SAMPLES);
  if (verdict === "buy") return buy("je kans stijgt flink.");
  if (verdict === "either") return { text: "Kopen mag, maar het scheelt niet veel.", cardIds: [] };
  return stock;
}

export function giveTip(state: GameState, random: Random): Tip {
  if (state.phase === "draw") return drawTip(state, random);
  const { hand, isOut } = state.players[state.currentPlayer];
  const move = chooseAction(state, best);
  const nameOf = (id: string): string => {
    const card = hand.find((candidate) => candidate.id === id);
    return card === undefined ? "deze kaart" : cardName(card);
  };
  switch (move.type) {
    case "layMelds":
      return {
        text: isOut ? "Deze kaarten kun je neerleggen." : "Hiermee kun je uitkomen.",
        cardIds: move.melds.flatMap((meld) => meld.cardIds)
      };
    case "layOff":
      return { text: "Leg " + nameOf(move.cardId) + " aan op tafel.", cardIds: [move.cardId] };
    case "swapJoker":
      return { text: "Met " + nameOf(move.cardId) + " kun je de joker van tafel ruilen.", cardIds: [move.cardId] };
    case "shift": {
      const own = move.meld.cardIds.filter((id) => hand.some((card) => card.id === id));
      const tableIds = move.meld.cardIds.filter((id) => !own.includes(id));
      const names = state.table
        .flatMap((entry) => entry.meld.cards)
        .filter((card) => tableIds.includes(card.id))
        .map(cardName);
      return { text: "Je kunt schuiven: pak " + names.join(" en ") + " van tafel.", cardIds: own, tableIds };
    }
    default: {
      if (!isOut && hand.length > 1) {
        const { card } = adviseDiscard(hand, state.round, random, TIP_SAMPLES).best;
        return { text: capitalize(cardName(card)) + " kun je het beste missen.", cardIds: [card.id] };
      }
      const cardId = move.type === "discard" ? move.cardId : hand[0].id;
      return { text: "Gooi " + nameOf(cardId) + " weg.", cardIds: [cardId] };
    }
  }
}
