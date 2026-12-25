import { expect, it } from "vitest";
import {
  applyAction, assignmentForRound, buildMeld, createGame, createSeededRandom, findSureWayOut, handPenalty, mayPlayFreely, startNextRound
} from "../src/engine";
import type { Action, GameState } from "../src/engine";
import { chooseAction } from "../src/modules/computer/computerPlayer";
import { findFreeMove, toInput } from "../src/modules/computer/freeMoves";
import { LEVELS } from "../src/modules/computer/levels";

const GAMES = 60;
const MAX_ACTIONS = 40000;

function check(state: GameState): void {
  const all = [
    ...state.stock, ...state.discardPile,
    ...state.players.flatMap((player) => player.hand),
    ...state.table.flatMap((entry) => entry.meld.cards)
  ];
  if (all.length !== 106 || new Set(all.map((card) => card.id)).size !== 106) throw new Error("Kaarten kwijt of dubbel");
  const money = state.players.reduce((total, player) => total + player.money, state.pot);
  if (money !== 0) throw new Error("Het geld klopt niet");
  for (const { meld } of state.table) if (!buildMeld(meld).ok) throw new Error("Ongeldige combinatie op tafel");
}

// Computerspelers wachten zelf tot na het pakken; zo komt neerleggen ervoor ook aan bod.
function beforeDrawing(state: GameState): Action | null {
  const { hand, isOut } = state.players[state.currentPlayer];
  if (isOut) return mayPlayFreely(state) ? findFreeMove(state, true) : null;
  const way = findSureWayOut(hand, assignmentForRound(state.round));
  return way === null ? null : { type: "layMelds", melds: way.map(toInput) };
}

it("speelt volledige potjes zonder fouten", { timeout: 600000 }, () => {
  const used: Record<string, number> = {};
  let earlyMoves = 0;
  for (let seed = 1; seed <= GAMES; seed += 1) {
    const random = createSeededRandom(seed);
    const created = createGame(["a", "b", "c", "d"].slice(0, 2 + (seed % 3)), random);
    if (!created.ok) throw new Error(created.reason);
    let state = created.value;
    let actions = 0;
    while (state.phase !== "gameEnd") {
      if (state.phase === "roundEnd") {
        const next = startNextRound(state, random);
        if (!next.ok) throw new Error(next.reason);
        state = next.value;
        continue;
      }
      const early = state.phase === "draw" && random() < 0.3 ? beforeDrawing(state) : null;
      if (early !== null) earlyMoves += 1;
      const action = early ?? chooseAction(state, random, LEVELS[(seed + state.currentPlayer) % LEVELS.length].skill);
      const next = applyAction(state, action, random);
      if (!next.ok) throw new Error("Potje " + seed + ": " + next.reason);
      state = next.value;
      check(state);
      used[action.type] = (used[action.type] ?? 0) + 1;
      if (state.phase === "roundEnd" || state.phase === "gameEnd") {
        for (const player of state.players) {
          expect(player.roundScores[state.round - 1]).toBe(handPenalty(player.hand));
        }
      }
      actions += 1;
      if (actions > MAX_ACTIONS) throw new Error("Potje " + seed + " loopt vast in spel " + state.round);
    }
    expect(state.players.every((player) => player.roundScores.length === 7)).toBe(true);
  }
  expect(earlyMoves).toBeGreaterThan(50);
  for (const type of ["drawStock", "buyDiscard", "layMelds", "layOff", "swapJoker", "shift", "discard"]) {
    expect(used[type]).toBeGreaterThan(0);
  }
});
