import { createDeck, handPenalty, shuffle } from "./cards";
import type { Card, Random } from "./cards";
import { ASSIGNMENTS, assignmentForRound, describeAssignment, meetsAssignment } from "./assignments";
import { MIN_MELD_SIZE, addToMeld, buildMeld, isFull, swapJoker } from "./melds";
import type { LayOffSide, Meld } from "./melds";
import { failure, success } from "./result";
import type { Result } from "./result";

export const HAND_SIZE = 13;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

// Bedragen in centen.
export const BUY_PRICE = 5;
export const ROUND_PRIZE = 10;

export interface Player {
  readonly name: string;
  readonly hand: readonly Card[];
  readonly isOut: boolean;
  readonly roundScores: readonly number[];
  // Winst of verlies in centen sinds het begin; negatief is verlies.
  readonly money: number;
}

export interface TableMeld {
  readonly id: string;
  readonly owner: number;
  readonly meld: Meld;
}

export type Phase = "draw" | "play" | "roundEnd" | "gameEnd";

export interface GameState {
  readonly round: number;
  readonly phase: Phase;
  readonly currentPlayer: number;
  readonly players: readonly Player[];
  readonly stock: readonly Card[];
  // De laatste kaart ligt bovenop.
  readonly discardPile: readonly Card[];
  readonly table: readonly TableMeld[];
  readonly nextMeldNumber: number;
  // Stuivers van gekochte kaarten, in centen.
  readonly pot: number;
}

export interface MeldInput {
  readonly type: "set" | "run";
  // Bij een rijtje van laag naar hoog, met de joker op de plek die hij vervangt.
  readonly cardIds: readonly string[];
}

export type JokerUse =
  | { readonly kind: "newMeld"; readonly meld: MeldInput }
  | { readonly kind: "layOff"; readonly meldId: string; readonly side?: LayOffSide };

export type Action =
  | { readonly type: "drawStock" }
  | { readonly type: "buyDiscard" }
  | { readonly type: "layMelds"; readonly melds: readonly MeldInput[] }
  | { readonly type: "layOff"; readonly cardId: string; readonly meldId: string; readonly side?: LayOffSide }
  | { readonly type: "swapJoker"; readonly cardId: string; readonly meldId: string; readonly use: JokerUse }
  | { readonly type: "discard"; readonly cardId: string };

function deal(
  round: number,
  players: readonly Pick<Player, "name" | "roundScores" | "money">[],
  pot: number,
  random: Random
): GameState {
  const deck = shuffle(createDeck(), random);
  const dealt = players.map((player, i) => ({
    name: player.name,
    roundScores: player.roundScores,
    money: player.money,
    isOut: false,
    hand: deck.slice(i * HAND_SIZE, (i + 1) * HAND_SIZE)
  }));
  const used = players.length * HAND_SIZE;
  return {
    round,
    phase: "draw",
    currentPlayer: (round - 1) % players.length,
    players: dealt,
    discardPile: [deck[used]],
    stock: deck.slice(used + 1),
    table: [],
    nextMeldNumber: 1,
    pot
  };
}

export function createGame(names: readonly string[], random: Random): Result<GameState> {
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) {
    return failure("Je speelt met 2 tot 4 spelers.");
  }
  return success(deal(1, names.map((name) => ({ name, roundScores: [], money: 0 })), 0, random));
}

export function startNextRound(state: GameState, random: Random): Result<GameState> {
  if (state.phase !== "roundEnd") return failure("Dit spel is nog niet afgelopen.");
  return success(deal(state.round + 1, state.players, state.pot, random));
}

export function totalScore(player: Player): number {
  return player.roundScores.reduce((total, score) => total + score, 0);
}

// Bij gelijke stand zijn er meerdere winnaars.
export function winners(state: GameState): number[] {
  if (state.phase !== "gameEnd") return [];
  const totals = state.players.map(totalScore);
  const lowest = Math.min(...totals);
  return totals.flatMap((total, i) => (total === lowest ? [i] : []));
}

function updateCurrent(state: GameState, change: Partial<Player>): readonly Player[] {
  return state.players.map((player, i) => (i === state.currentPlayer ? { ...player, ...change } : player));
}

function takeCards(
  hand: readonly Card[],
  ids: readonly string[]
): Result<{ readonly taken: readonly Card[]; readonly rest: readonly Card[] }> {
  if (new Set(ids).size !== ids.length) return failure("Je gebruikt dezelfde kaart twee keer.");
  const taken: Card[] = [];
  for (const id of ids) {
    const card = hand.find((candidate) => candidate.id === id);
    if (card === undefined) return failure("Deze kaart zit niet in je hand.");
    taken.push(card);
  }
  return success({ taken, rest: hand.filter((card) => !ids.includes(card.id)) });
}

function drawStock(state: GameState, random: Random): Result<GameState> {
  let stock = state.stock;
  let discardPile = state.discardPile;
  if (stock.length === 0) {
    if (discardPile.length < 2) return failure("De stapel is leeg.");
    stock = shuffle(discardPile.slice(0, -1), random);
    discardPile = discardPile.slice(-1);
  }
  const hand = [...state.players[state.currentPlayer].hand, stock[0]];
  return success({
    ...state,
    phase: "play",
    players: updateCurrent(state, { hand }),
    stock: stock.slice(1),
    discardPile
  });
}

function buyDiscard(state: GameState): Result<GameState> {
  const card = state.discardPile[state.discardPile.length - 1];
  if (card === undefined) return failure("Er ligt geen kaart om te kopen.");
  const player = state.players[state.currentPlayer];
  return success({
    ...state,
    phase: "play",
    players: updateCurrent(state, {
      hand: [...player.hand, card],
      money: player.money - BUY_PRICE
    }),
    pot: state.pot + BUY_PRICE,
    discardPile: state.discardPile.slice(0, -1)
  });
}

function layMelds(state: GameState, inputs: readonly MeldInput[]): Result<GameState> {
  if (inputs.length === 0) return failure("Kies eerst kaarten om neer te leggen.");
  const player = state.players[state.currentPlayer];
  const picked = takeCards(player.hand, inputs.flatMap((input) => input.cardIds));
  if (!picked.ok) return picked;
  const { taken, rest } = picked.value;

  const melds: Meld[] = [];
  let offset = 0;
  for (const input of inputs) {
    const cards = taken.slice(offset, offset + input.cardIds.length);
    offset += input.cardIds.length;
    const meld = buildMeld({ type: input.type, cards });
    if (!meld.ok) return meld;
    melds.push(meld.value);
  }

  if (rest.length === 0) return failure("Houd 1 kaart over om weg te gooien.");
  const assignment = assignmentForRound(state.round);
  if (!player.isOut && !meetsAssignment(assignment, melds, rest.length)) {
    return failure("Je voldoet nog niet aan de opdracht: " + describeAssignment(assignment) + ".");
  }
  const placed = melds.map((meld, i) => ({
    id: "meld-" + (state.nextMeldNumber + i),
    owner: state.currentPlayer,
    meld
  }));
  return success({
    ...state,
    players: updateCurrent(state, { hand: rest, isOut: true }),
    table: [...state.table, ...placed],
    nextMeldNumber: state.nextMeldNumber + placed.length
  });
}

function layOff(state: GameState, cardId: string, meldId: string, side?: LayOffSide): Result<GameState> {
  const player = state.players[state.currentPlayer];
  if (!player.isOut) return failure("Aanleggen mag pas als je zelf bent uitgekomen.");
  const picked = takeCards(player.hand, [cardId]);
  if (!picked.ok) return picked;
  const { taken, rest } = picked.value;
  if (rest.length === 0) return failure("Houd 1 kaart over om weg te gooien.");
  const target = state.table.find((entry) => entry.id === meldId);
  if (target === undefined) return failure("Deze combinatie ligt niet op tafel.");
  const next = addToMeld(target.meld, taken[0], side);
  if (!next.ok) return next;
  return success({
    ...state,
    players: updateCurrent(state, { hand: rest }),
    table: state.table.map((entry) => (entry.id === meldId ? { ...entry, meld: next.value } : entry))
  });
}

// Ruilen en opnieuw gebruiken is een actie, zodat een geruilde joker nooit in de hand kan blijven.
function swapAndUseJoker(state: GameState, cardId: string, meldId: string, use: JokerUse): Result<GameState> {
  const player = state.players[state.currentPlayer];
  if (!player.isOut) return failure("Een joker ruilen mag pas als je zelf bent uitgekomen.");
  const picked = takeCards(player.hand, [cardId]);
  if (!picked.ok) return picked;
  const target = state.table.find((entry) => entry.id === meldId);
  if (target === undefined) return failure("Deze combinatie ligt niet op tafel.");
  const swapped = swapJoker(target.meld, picked.value.taken[0]);
  if (!swapped.ok) return swapped;
  const { meld, joker } = swapped.value;
  const between: GameState = {
    ...state,
    players: updateCurrent(state, { hand: [...picked.value.rest, joker] }),
    table: state.table.map((entry) => (entry.id === meldId ? { ...entry, meld } : entry))
  };
  if (use.kind === "layOff") return layOff(between, joker.id, use.meldId, use.side);
  if (!use.meld.cardIds.includes(joker.id)) {
    return failure("Je moet de geruilde joker meteen gebruiken.");
  }
  return layMelds(between, [use.meld]);
}

// Iedereen is uit, niets op tafel kan nog groeien en niemand heeft genoeg kaarten voor een
// nieuwe combinatie. Elke beurt is dan 1 pakken en 1 weggooien, dus het spel eindigt nooit.
export function isStuck(state: GameState): boolean {
  return (
    state.players.every((player) => player.isOut && player.hand.length < MIN_MELD_SIZE) &&
    state.table.every((entry) => isFull(entry.meld))
  );
}

// De winnaar krijgt van elke verliezer een dubbeltje. Zonder winnaar (vastgelopen) betaalt niemand.
function scoreRound(players: readonly Player[]): Player[] {
  const winner = players.findIndex((player) => player.hand.length === 0);
  return players.map((player, i) => {
    let prize = 0;
    if (winner !== -1) prize = i === winner ? ROUND_PRIZE * (players.length - 1) : -ROUND_PRIZE;
    return {
      ...player,
      roundScores: [...player.roundScores, handPenalty(player.hand)],
      money: player.money + prize
    };
  });
}

// De minste punten wint de pot.
// ONBEVESTIGD: bij gelijke stand wordt de pot gedeeld; een losse cent gaat naar de eerste winnaar.
function payPot(state: GameState): GameState {
  const winning = winners(state);
  const share = Math.floor(state.pot / winning.length);
  const rest = state.pot - share * winning.length;
  return {
    ...state,
    pot: 0,
    players: state.players.map((player, i) => {
      const place = winning.indexOf(i);
      if (place === -1) return player;
      return { ...player, money: player.money + share + (place < rest ? 1 : 0) };
    })
  };
}

function discard(state: GameState, cardId: string): Result<GameState> {
  const picked = takeCards(state.players[state.currentPlayer].hand, [cardId]);
  if (!picked.ok) return picked;
  const { taken, rest } = picked.value;
  const next: GameState = {
    ...state,
    players: updateCurrent(state, { hand: rest }),
    discardPile: [...state.discardPile, ...taken]
  };
  // ONBEVESTIGD: bij een vastgelopen spel telt iedereen de kaarten die hij nog heeft.
  if (rest.length > 0 && !isStuck(next)) {
    return success({
      ...next,
      phase: "draw",
      currentPlayer: (state.currentPlayer + 1) % state.players.length
    });
  }
  const players = scoreRound(next.players);
  if (state.round < ASSIGNMENTS.length) return success({ ...next, phase: "roundEnd", players });
  return success(payPot({ ...next, phase: "gameEnd", players }));
}

// Enige ingang voor zetten. Bij een ongeldige zet blijft de oude stand ongewijzigd.
export function applyAction(state: GameState, action: Action, random: Random): Result<GameState> {
  if (state.phase === "roundEnd" || state.phase === "gameEnd") {
    return failure("Dit spel is afgelopen.");
  }
  const isDraw = action.type === "drawStock" || action.type === "buyDiscard";
  if (state.phase === "draw" && !isDraw) return failure("Pak eerst een kaart.");
  if (state.phase === "play" && isDraw) return failure("Je hebt deze beurt al een kaart gepakt.");
  switch (action.type) {
    case "drawStock":
      return drawStock(state, random);
    case "buyDiscard":
      return buyDiscard(state);
    case "layMelds":
      return layMelds(state, action.melds);
    case "layOff":
      return layOff(state, action.cardId, action.meldId, action.side);
    case "swapJoker":
      return swapAndUseJoker(state, action.cardId, action.meldId, action.use);
    case "discard":
      return discard(state, action.cardId);
  }
}
