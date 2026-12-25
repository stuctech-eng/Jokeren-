import {
  HIGHEST_RANK, LOWEST_RANK, SUITS, addToMeld, applyAction, findMelds, handPenalty, isJoker, isNormal, swapJoker
} from "../../engine";
import type { Action, Card, GameState, LayOffSide, Meld, MeldInput, MeldProposal, NormalCard } from "../../engine";

// Zetten die mogen vanaf de beurt nadat je bent uitgekomen.

const SHIFT_SIZE = 3;
// Deze zetten gebruiken geen toeval.
const noRandom = (): number => 0;

export function toInput(meld: MeldProposal): MeldInput {
  return { type: meld.type, cardIds: meld.cards.map((card) => card.id) };
}

function currentHand(state: GameState): readonly Card[] {
  return state.players[state.currentPlayer].hand;
}

function sideFor(meld: Meld, card: Card): LayOffSide | null {
  for (const side of ["end", "start"] as const) {
    if (addToMeld(meld, card, side).ok) return side;
  }
  return null;
}

function findOwnMeld(hand: readonly Card[]): Action | null {
  const real = hand.filter((card) => isJoker(card) || card.rank <= HIGHEST_RANK);
  let best: MeldProposal | null = null;
  let most = 0;
  for (const meld of findMelds(real)) {
    const points = handPenalty(meld.cards);
    if (meld.cards.length < hand.length && points > most) {
      best = meld;
      most = points;
    }
  }
  return best === null ? null : { type: "layMelds", melds: [toInput(best)] };
}

function findSwap(state: GameState): Action | null {
  for (const card of currentHand(state)) {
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

function findLayOff(state: GameState): Action | null {
  const dearestFirst = [...currentHand(state)].sort((a, b) => handPenalty([b]) - handPenalty([a]));
  for (const card of dearestFirst) {
    for (const entry of state.table) {
      const side = sideFor(entry.meld, card);
      if (side !== null) return { type: "layOff", cardId: card.id, meldId: entry.id, side };
    }
  }
  return null;
}

// Alle manieren om elke plek te vullen met een van de kaarten die daar passen.
function combine(places: readonly (readonly Card[])[]): Card[][] {
  return places.reduce<Card[][]>(
    (all, options) => all.flatMap((cards) => options.map((card) => [...cards, card])),
    [[]]
  );
}

// Zoekt een combinatie van 3 met minstens 1 eigen kaart en minstens 1 kaart van tafel.
export function findShift(state: GameState): Action | null {
  const hand = currentHand(state);
  if (hand.length < 2 || state.table.length === 0) return null;
  const own = new Set(hand.map((card) => card.id));
  const joker = hand.find(isJoker);
  const onTable = state.table.flatMap((entry) => entry.meld.cards).filter(isNormal);
  const candidates = [...hand.filter(isNormal), ...onTable];
  const at = (suit: string, rank: number): readonly NormalCard[] => {
    const fitting = candidates.filter((card) => card.suit === suit && card.rank === rank);
    const mine = fitting.filter((card) => own.has(card.id));
    return mine.length > 0 ? mine.slice(0, 1) : fitting;
  };

  const proposals: MeldProposal[] = [];
  const add = (type: "set" | "run", places: readonly (readonly Card[])[]): void => {
    for (const cards of combine(places)) {
      const mine = cards.filter((card) => own.has(card.id)).length;
      if (mine > 0 && mine < cards.length) proposals.push({ type, cards });
    }
  };
  const withJoker = (type: "set" | "run", places: readonly (readonly Card[])[]): void => {
    add(type, places);
    if (joker === undefined) return;
    places.forEach((_, i) => add(type, places.map((options, j) => (i === j ? [joker] : options))));
  };
  for (let rank = LOWEST_RANK; rank <= HIGHEST_RANK; rank += 1) {
    if (!hand.some((card) => isJoker(card) || card.rank === rank)) continue;
    for (const skip of SUITS) {
      withJoker("set", SUITS.filter((suit) => suit !== skip).map((suit) => at(suit, rank)));
    }
  }
  for (const suit of SUITS) {
    if (!hand.some((card) => isJoker(card) || card.suit === suit)) continue;
    for (let start = LOWEST_RANK; start + SHIFT_SIZE - 1 <= HIGHEST_RANK; start += 1) {
      withJoker("run", Array.from({ length: SHIFT_SIZE }, (_, i) => at(suit, start + i)));
    }
  }

  const worth = (meld: MeldProposal): number => handPenalty(meld.cards.filter((card) => own.has(card.id)));
  proposals.sort((a, b) => worth(b) - worth(a));
  for (const proposal of proposals) {
    const action: Action = { type: "shift", meld: toInput(proposal) };
    if (applyAction(state, action, noRandom).ok) return action;
  }
  return null;
}

export function findFreeMove(state: GameState, mayShift: boolean): Action | null {
  // De laatste kaart is altijd om weg te gooien.
  if (currentHand(state).length < 2) return null;
  return (
    findOwnMeld(currentHand(state)) ??
    findSwap(state) ??
    findLayOff(state) ??
    (mayShift ? findShift(state) : null)
  );
}

// Hoeveel kaarten houd je over als je met deze hand alles speelt wat kan?
// De kaart die je nog van de stapel pakt is onbekend en past dus nergens bij.
export function cardsLeftAfterPlaying(state: GameState, hand: readonly Card[], mayShift: boolean): number {
  const unknown: Card = { id: "onbekend", kind: "normal", suit: "harten", rank: 99 };
  let now: GameState = {
    ...state,
    phase: "play",
    cameOut: false,
    players: state.players.map((player, i) =>
      i === state.currentPlayer ? { ...player, isOut: true, hand: [...hand, unknown] } : player
    )
  };
  for (;;) {
    const move = findFreeMove(now, mayShift);
    if (move === null) return currentHand(now).length - 1;
    const next = applyAction(now, move, noRandom);
    if (!next.ok) return currentHand(now).length - 1;
    now = next.value;
  }
}
