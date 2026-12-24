import {
  addToMeld, assignmentForRound, cardPenalty, findMelds, findWayOut, isJoker, swapJoker
} from "../../src/engine";
import type { Action, Card, GameState, Meld, Random } from "../../src/engine";

// Eenvoudige testspeler: alleen bedoeld om de motor volledige potjes te laten spelen.
function usefulness(card: Card, hand: readonly Card[], round: number): number {
  if (isJoker(card)) return 1000;
  const setWeight = round <= 2 ? 6 : 3;
  const runWeight = round <= 2 ? 1 : 4;
  let value = 0;
  const seen = new Set<string>();
  for (const other of hand) {
    if (other.id === card.id || isJoker(other)) continue;
    const key = other.suit + other.rank;
    if (seen.has(key)) continue;
    seen.add(key);
    if (other.rank === card.rank && other.suit !== card.suit) value += setWeight;
    const gap = Math.abs(other.rank - card.rank);
    if (other.suit === card.suit && gap > 0 && gap <= 4) value += runWeight / gap;
  }
  return value - cardPenalty(card) / 100;
}

const toInput = (meld: { type: "set" | "run"; cards: readonly Card[] }) => ({
  type: meld.type,
  cardIds: meld.cards.map((card) => card.id)
});

function worstCard(hand: readonly Card[], round: number): Card {
  return [...hand].sort((a, b) => usefulness(a, hand, round) - usefulness(b, hand, round))[0];
}

function layOffSide(meld: Meld, card: Card): "start" | "end" | null {
  for (const side of ["end", "start"] as const) {
    if (addToMeld(meld, card, side).ok) return side;
  }
  return null;
}

export function chooseAction(state: GameState, random: Random): Action {
  const player = state.players[state.currentPlayer];
  const hand = player.hand;
  if (state.phase === "draw") {
    const top = state.discardPile[state.discardPile.length - 1];
    if (top !== undefined) {
      const assignment = assignmentForRound(state.round);
      const goesOut =
        !player.isOut && findWayOut([...hand, top], assignment) !== null;
      const fits = player.isOut && state.table.some((entry) => layOffSide(entry.meld, top) !== null);
      // Soms toch van de stapel pakken, anders kunnen twee testspelers eindeloos dezelfde kaarten ruilen.
      const helps =
        usefulness(top, hand, state.round) >= 6 &&
        worstCard([...hand, top], state.round).id !== top.id &&
        random() < 0.8;
      if (goesOut || fits || helps) return { type: "buyDiscard" };
    }
    return state.stock.length === 0 && state.discardPile.length < 2
      ? { type: "buyDiscard" }
      : { type: "drawStock" };
  }
  if (!player.isOut) {
    const way = findWayOut(hand, assignmentForRound(state.round));
    if (way !== null) return { type: "layMelds", melds: way.map(toInput) };
  } else if (hand.length > 1) {
    const meld = findMelds(hand).find((option) => option.cards.length < hand.length);
    if (meld !== undefined) return { type: "layMelds", melds: [toInput(meld)] };
    for (const card of hand) {
      for (const entry of state.table) {
        const swapped = swapJoker(entry.meld, card);
        if (swapped.ok) {
          const joker = swapped.value.joker;
          for (const target of state.table) {
            const meldNow = target.id === entry.id ? swapped.value.meld : target.meld;
            const side = layOffSide(meldNow, joker);
            if (side !== null) {
              return {
                type: "swapJoker", cardId: card.id, meldId: entry.id,
                use: { kind: "layOff", meldId: target.id, side }
              };
            }
          }
        }
        const side = layOffSide(entry.meld, card);
        if (side !== null) return { type: "layOff", cardId: card.id, meldId: entry.id, side };
      }
    }
  }
  // Af en toe een andere kaart, anders houden testspelers elkaars laatste kaart eindeloos vast.
  const normals = hand.filter((card) => !isJoker(card));
  const pick =
    normals.length > 0 && random() < 0.1
      ? normals[Math.floor(random() * normals.length)]
      : worstCard(hand, state.round);
  return { type: "discard", cardId: pick.id };
}
