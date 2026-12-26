import { createDeck, handPenalty, shuffle } from "./cards";
import type { Card, Random } from "./cards";
import { ASSIGNMENTS, assignmentForRound, describeAssignment, meetsAssignment } from "./assignments";
import { addToMeld, buildMeld, removeFromMeld, swapJoker } from "./melds";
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
  // Heeft de speler die aan de beurt is al gekocht? Kopen mag 1 keer per beurt.
  readonly hasBought: boolean;
  // Is hij deze beurt uitgekomen? Dan mag hij pas de volgende beurt verder neerleggen.
  readonly cameOut: boolean;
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

export interface LayOffStep {
  readonly cardId: string;
  readonly side?: LayOffSide;
}

export type Action =
  | { readonly type: "drawStock" }
  | { readonly type: "buyDiscard" }
  | { readonly type: "layMelds"; readonly melds: readonly MeldInput[] }
  | { readonly type: "layOff"; readonly cardId: string; readonly meldId: string; readonly side?: LayOffSide }
  // Meer kaarten aan dezelfde combinatie, in deze volgorde. Past er 1 niet, dan gebeurt er niets.
  | { readonly type: "layOffMany"; readonly meldId: string; readonly steps: readonly LayOffStep[] }
  | { readonly type: "swapJoker"; readonly cardId: string; readonly meldId: string; readonly use: JokerUse }
  // Schuiven: een nieuwe combinatie van kaarten uit je hand en kaarten van tafel.
  | { readonly type: "shift"; readonly meld: MeldInput }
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
    hasBought: false,
    cameOut: false,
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
    // Alle kaarten zijn in handen of op tafel: dan valt er niets te pakken en speel je verder.
    if (discardPile.length < 2) {
      const isEmpty = state.players[state.currentPlayer].hand.length === 0;
      return success(isEmpty ? endRound(state) : { ...state, phase: "play" });
    }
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

// Kopen is een extra kaart: daarna pak je ook nog van de stapel.
function buyDiscard(state: GameState): Result<GameState> {
  if (state.hasBought) return failure("Je hebt deze beurt al gekocht. Pak nu een kaart van de stapel.");
  const card = state.discardPile[state.discardPile.length - 1];
  if (card === undefined) return failure("Er ligt geen kaart om te kopen.");
  const player = state.players[state.currentPlayer];
  return success({
    ...state,
    hasBought: true,
    players: updateCurrent(state, {
      hand: [...player.hand, card],
      money: player.money - BUY_PRICE
    }),
    pot: state.pot + BUY_PRICE,
    discardPile: state.discardPile.slice(0, -1)
  });
}

// Mag de speler alles neerleggen wat past? Dat is vanaf de beurt nadat hij is uitgekomen.
export function mayPlayFreely(state: GameState): boolean {
  return state.players[state.currentPlayer].isOut && !state.cameOut;
}

const JUST_OUT = "Je bent net uitgekomen. De rest mag vanaf je volgende beurt.";

function notFree(state: GameState, move: string): string {
  return state.cameOut ? JUST_OUT : move + " mag pas als je zelf bent uitgekomen.";
}

// Na het pakken houd je 1 kaart over om weg te gooien. Voor het pakken mag je hand leeg:
// dan gooi je straks de kaart van de stapel weg.
function cardsToKeep(state: GameState): number {
  return state.phase === "play" ? 1 : 0;
}

function layMelds(state: GameState, inputs: readonly MeldInput[]): Result<GameState> {
  if (inputs.length === 0) return failure("Kies eerst kaarten om neer te leggen.");
  if (state.cameOut) return failure(JUST_OUT);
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

  if (rest.length < cardsToKeep(state)) return failure("Houd 1 kaart over om weg te gooien.");
  const assignment = assignmentForRound(state.round);
  if (!player.isOut && !meetsAssignment(assignment, melds, rest.length, cardsToKeep(state))) {
    return failure(
      assignment.kind === "all"
        ? "In dit spel leg je alles in 1 keer neer" + (state.phase === "play" ? ", op 1 kaart na." : ".")
        : "Leg nu precies dit neer: " + describeAssignment(assignment) + ". De rest mag vanaf je volgende beurt."
    );
  }
  const placed = melds.map((meld, i) => ({
    id: "meld-" + (state.nextMeldNumber + i),
    owner: state.currentPlayer,
    meld
  }));
  return success({
    ...state,
    cameOut: !player.isOut,
    players: updateCurrent(state, { hand: rest, isOut: true }),
    table: [...state.table, ...placed],
    nextMeldNumber: state.nextMeldNumber + placed.length
  });
}

function layOff(state: GameState, cardId: string, meldId: string, side?: LayOffSide): Result<GameState> {
  const player = state.players[state.currentPlayer];
  if (!mayPlayFreely(state)) return failure(notFree(state, "Aanleggen"));
  const picked = takeCards(player.hand, [cardId]);
  if (!picked.ok) return picked;
  const { taken, rest } = picked.value;
  if (rest.length < cardsToKeep(state)) return failure("Houd 1 kaart over om weg te gooien.");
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

function layOffMany(state: GameState, meldId: string, steps: readonly LayOffStep[]): Result<GameState> {
  if (steps.length === 0) return failure("Kies eerst kaarten uit je hand.");
  let current = state;
  for (const step of steps) {
    const next = layOff(current, step.cardId, meldId, step.side);
    if (!next.ok) return next;
    current = next.value;
  }
  return success(current);
}

// Ruilen en opnieuw gebruiken is een actie, zodat een geruilde joker nooit in de hand kan blijven.
function swapAndUseJoker(state: GameState, cardId: string, meldId: string, use: JokerUse): Result<GameState> {
  const player = state.players[state.currentPlayer];
  if (!mayPlayFreely(state)) return failure(notFree(state, "Een joker ruilen"));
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

// Pakt kaarten van tafel en legt ze meteen met minstens 1 eigen kaart opnieuw neer.
function shift(state: GameState, input: MeldInput): Result<GameState> {
  if (!mayPlayFreely(state)) return failure(notFree(state, "Schuiven"));
  const { hand } = state.players[state.currentPlayer];
  if (new Set(input.cardIds).size !== input.cardIds.length) return failure("Je gebruikt dezelfde kaart twee keer.");
  const onTable = state.table.flatMap((entry) => entry.meld.cards);
  const cards: Card[] = [];
  for (const id of input.cardIds) {
    const card = [...hand, ...onTable].find((candidate) => candidate.id === id);
    if (card === undefined) return failure("Deze kaart ligt niet op tafel en zit niet in je hand.");
    cards.push(card);
  }
  const rest = hand.filter((card) => !input.cardIds.includes(card.id));
  if (rest.length === hand.length) return failure("Gebruik minstens 1 kaart uit je eigen hand.");
  if (rest.length < cardsToKeep(state)) return failure("Houd 1 kaart over om weg te gooien.");
  if (hand.length - rest.length === cards.length) return failure("Kies ook een kaart van tafel.");
  const meld = buildMeld({ type: input.type, cards });
  if (!meld.ok) return meld;

  let nextMeldNumber = state.nextMeldNumber;
  const table: TableMeld[] = [];
  for (const entry of state.table) {
    if (!entry.meld.cards.some((card) => input.cardIds.includes(card.id))) {
      table.push(entry);
      continue;
    }
    const left = removeFromMeld(entry.meld, input.cardIds);
    if (!left.ok) return left;
    left.value.forEach((part, i) => {
      table.push({ id: i === 0 ? entry.id : "meld-" + nextMeldNumber, owner: entry.owner, meld: part });
      if (i > 0) nextMeldNumber += 1;
    });
  }
  table.push({ id: "meld-" + nextMeldNumber, owner: state.currentPlayer, meld: meld.value });
  return success({
    ...state,
    players: updateCurrent(state, { hand: rest }),
    table,
    nextMeldNumber: nextMeldNumber + 1
  });
}

// De winnaar heeft geen kaarten meer en krijgt van elke verliezer een dubbeltje.
function scoreRound(players: readonly Player[]): Player[] {
  const winner = players.findIndex((player) => player.hand.length === 0);
  return players.map((player, i) => {
    const prize = i === winner ? ROUND_PRIZE * (players.length - 1) : -ROUND_PRIZE;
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

function endRound(state: GameState): GameState {
  const players = scoreRound(state.players);
  if (state.round < ASSIGNMENTS.length) return { ...state, phase: "roundEnd", players };
  return payPot({ ...state, phase: "gameEnd", players });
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
  if (rest.length > 0) {
    return success({
      ...next,
      hasBought: false,
      cameOut: false,
      phase: "draw",
      currentPlayer: (state.currentPlayer + 1) % state.players.length
    });
  }
  return success(endRound(next));
}

// Enige ingang voor zetten. Bij een ongeldige zet blijft de oude stand ongewijzigd.
export function applyAction(state: GameState, action: Action, random: Random): Result<GameState> {
  if (state.phase === "roundEnd" || state.phase === "gameEnd") {
    return failure("Dit spel is afgelopen.");
  }
  const isDraw = action.type === "drawStock" || action.type === "buyDiscard";
  // Neerleggen mag voor en na het pakken, weggooien alleen erna.
  if (state.phase === "draw" && action.type === "discard") return failure("Pak eerst een kaart van de stapel.");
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
    case "layOffMany":
      return layOffMany(state, action.meldId, action.steps);
    case "swapJoker":
      return swapAndUseJoker(state, action.cardId, action.meldId, action.use);
    case "shift":
      return shift(state, action.meld);
    case "discard":
      return discard(state, action.cardId);
  }
}
