import { describe, expect, it } from "vitest";
import { applyAction, buildMeld, createGame, createSeededRandom, startNextRound, totalScore, winners } from "../src/engine";
import type { Action, GameState, Result, TableMeld } from "../src/engine";
import { cards, ids } from "./support/cards";

const random = createSeededRandom(1);

function must<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.reason);
  return result.value;
}
function onTable(type: "set" | "run", codes: string, id: string): TableMeld {
  return { id, owner: 1, meld: must(buildMeld({ type, cards: cards(codes) })) };
}
function state(hand: string, change: Partial<GameState> = {}, isOut = false): GameState {
  return {
    round: 1, phase: "play", currentPlayer: 0,
    players: [
      { name: "Dick", hand: cards(hand), isOut, roundScores: [], money: 0 },
      { name: "Test", hand: cards("J2 sA"), isOut: false, roundScores: [], money: 0 }
    ],
    stock: cards("k2 k3"), discardPile: cards("r2 r3"), table: [], nextMeldNumber: 10, pot: 0, ...change
  };
}
const act = (s: GameState, action: Action) => applyAction(s, action, random);
const lay = (type: "set" | "run", codes: string): Action => ({ type: "layMelds", melds: [{ type, cardIds: ids(codes) }] });

describe("start", () => {
  it("deelt 13 kaarten aan 2 tot 4 spelers", () => {
    expect(createGame(["a"], random).ok).toBe(false);
    expect(createGame(["a", "b", "c", "d", "e"], random).ok).toBe(false);
    for (const names of [["a", "b"], ["a", "b", "c"], ["a", "b", "c", "d"]]) {
      const game = must(createGame(names, random));
      expect(game.players.every((player) => player.hand.length === 13)).toBe(true);
      expect(game.stock.length + game.discardPile.length).toBe(106 - 13 * names.length);
    }
  });
});

describe("beurt", () => {
  it("eerst pakken, en maar een keer", () => {
    const s = state("h2 h3", { phase: "draw" });
    expect(act(s, { type: "discard", cardId: ids("h2")[0] }).ok).toBe(false);
    const drawn = must(act(s, { type: "drawStock" }));
    expect(drawn.players[0].hand).toHaveLength(3);
    expect(act(drawn, { type: "buyDiscard" }).ok).toBe(false);
  });
  it("kopen kost een stuiver en die gaat in de pot", () => {
    const next = must(act(state("h2 h3", { phase: "draw" }), { type: "buyDiscard" }));
    expect(next.players[0].hand.map((card) => card.id)).toContain(ids("r3")[0]);
    expect(next.discardPile).toHaveLength(1);
    expect(next.players.map((player) => player.money)).toEqual([-5, 0]);
    expect(next.pot).toBe(5);
    expect(must(act(state("h2", { phase: "draw" }), { type: "drawStock" })).pot).toBe(0);
  });
  it("schudt de weggegooide kaarten als de stapel leeg is", () => {
    const next = must(act(state("h2", { phase: "draw", stock: [] }), { type: "drawStock" }));
    expect(next.players[0].hand).toHaveLength(2);
    expect(next.discardPile.map((card) => card.id)).toEqual(ids("r3"));
  });
  it("na weggooien is de volgende speler", () => {
    const next = must(act(state("h2 h3"), { type: "discard", cardId: ids("h2")[0] }));
    expect(next.currentPlayer).toBe(1);
    expect(next.phase).toBe("draw");
  });
});

describe("uitkomen per spel", () => {
  it.each([
    [1, "set", "h8 s8 r8", true], [1, "run", "h5 h6 h7", false],
    [2, "set", "h8 s8 r8", false], [2, "set", "h8 s8 r8 k8", true],
    [3, "run", "h5 h6 h7", true], [3, "set", "h8 s8 r8", false],
    [4, "run", "h5 h6 h7", false], [4, "run", "h5 h6 h7 h8", true],
    [5, "run", "h5 h6 h7 h8", false], [5, "run", "h5 h6 h7 h8 h9", true],
    [6, "run", "h5 h6 h7 h8 h9", false], [6, "run", "h5 h6 h7 h8 h9 h10", true]
  ] as const)("spel %i, %s %s: %s", (round, type, codes, expected) => {
    expect(act(state(codes + " s2 s3", { round }), lay(type, codes)).ok).toBe(expected);
  });
  it("spel 7: alles tegelijk en 1 kaart over", () => {
    const s = state("h8 s8 r8 h4 h5 h6 k2", { round: 7 });
    expect(act(s, lay("set", "h8 s8 r8")).ok).toBe(false);
    const down = must(act(s, { type: "layMelds", melds: [
      { type: "set", cardIds: ids("h8 s8 r8") }, { type: "run", cardIds: ids("h4 h5 h6") }] }));
    const end = must(act(down, { type: "discard", cardId: ids("k2")[0] }));
    expect(end.phase).toBe("gameEnd");
    expect(end.players.map(totalScore)).toEqual([0, 35]);
    expect(winners(end)).toEqual([0]);
  });
  it("na het uitkomen mag elk ander setje of rijtje", () => {
    expect(act(state("h5 h6 h7 s2", { round: 2 }, true), lay("run", "h5 h6 h7")).ok).toBe(true);
  });
  it("er moet een kaart overblijven om weg te gooien", () => {
    expect(act(state("h8 s8 r8"), lay("set", "h8 s8 r8")).ok).toBe(false);
  });
  it("weigert kaarten die je niet hebt of dubbel gebruikt", () => {
    expect(act(state("h8 s8 k2"), lay("set", "h8 s8 r8")).ok).toBe(false);
    expect(act(state("h8 s8 r8 k2"), lay("set", "h8 s8 h8")).ok).toBe(false);
  });
});

describe("aanleggen en joker ruilen", () => {
  const table = [onTable("run", "h5 J1 h7", "a"), onTable("set", "h9 s9 r9", "b")];
  const swap = (use: Extract<Action, { type: "swapJoker" }>["use"]): Action =>
    ({ type: "swapJoker", cardId: ids("h6")[0], meldId: "a", use });
  it("mag pas na uitkomen", () => {
    const action: Action = { type: "layOff", cardId: ids("h8")[0], meldId: "a" };
    expect(act(state("h8 k2", { table }), action).ok).toBe(false);
    expect(act(state("h8 k2", { table }, true), action).ok).toBe(true);
    expect(act(state("h6 k2", { table }), swap({ kind: "layOff", meldId: "b" })).ok).toBe(false);
  });
  it("geruilde joker komt direct weer op tafel", () => {
    const next = must(act(state("h6 k2", { table }, true), swap({ kind: "layOff", meldId: "b" })));
    expect(next.players[0].hand.map((card) => card.id)).toEqual(ids("k2"));
    expect(next.table[1].meld.cards).toHaveLength(4);
  });
  it("geruilde joker in een nieuwe combinatie", () => {
    const s = state("h6 sH kH k2", { table }, true);
    expect(act(s, swap({ kind: "newMeld", meld: { type: "set", cardIds: ids("sH kH J1") } })).ok).toBe(true);
    expect(act(state("h6 sH kH rH k2", { table }, true),
      swap({ kind: "newMeld", meld: { type: "set", cardIds: ids("sH kH rH") } })).ok).toBe(false);
  });
});

describe("einde", () => {
  it("laatste kaart weggooien geeft strafpunten en een nieuw spel", () => {
    const end = must(act(state("k2", {}, true), { type: "discard", cardId: ids("k2")[0] }));
    expect(end.phase).toBe("roundEnd");
    expect(end.players.map((player) => player.roundScores)).toEqual([[0], [35]]);
    expect(act(end, { type: "drawStock" }).ok).toBe(false);
    const next = must(startNextRound(end, random));
    expect(next.round).toBe(2);
    expect(next.currentPlayer).toBe(1);
    expect(next.players[1].roundScores).toEqual([35]);
    expect(next.players.every((player) => !player.isOut && player.hand.length === 13)).toBe(true);
  });
  it("een vastgelopen spel stopt en iedereen telt zijn kaarten", () => {
    const full = [onTable("set", "h9 s9 r9 k9", "a")];
    const open = [onTable("set", "h9 s9 r9", "a")];
    const make = (table: TableMeld[]): GameState => {
      const s = state("k2 h7", { table }, true);
      return { ...s, players: s.players.map((player) => ({ ...player, isOut: true })) };
    };
    const action: Action = { type: "discard", cardId: ids("k2")[0] };
    const stopped = must(act(make(full), action));
    expect(stopped.phase).toBe("roundEnd");
    expect(stopped.players.map((player) => player.roundScores)).toEqual([[7], [35]]);
    expect(stopped.players.every((player) => player.money === 0)).toBe(true);
    expect(must(act(make(open), action)).phase).toBe("draw");
  });
  it("de winnaar krijgt van elke verliezer een dubbeltje, de pot blijft staan", () => {
    const s = state("k2", { pot: 15 }, true);
    const third = { name: "Derde", hand: cards("h4"), isOut: false, roundScores: [], money: 0 };
    const end = must(act({ ...s, players: [...s.players, third] }, { type: "discard", cardId: ids("k2")[0] }));
    expect(end.players.map((player) => player.money)).toEqual([20, -10, -10]);
    expect(end.pot).toBe(15);
    expect(must(startNextRound(end, random)).pot).toBe(15);
  });
  it("na spel 7 gaat de pot naar de minste punten, niet naar de winnaar van spel 7", () => {
    const s = state("k2", { round: 7, pot: 35 }, true);
    const players = s.players.map((player, i) => ({ ...player, roundScores: [i === 0 ? 100 : 5] }));
    const end = must(act({ ...s, players }, { type: "discard", cardId: ids("k2")[0] }));
    expect(end.players.map(totalScore)).toEqual([100, 40]);
    expect(winners(end)).toEqual([1]);
    expect(end.players.map((player) => player.money)).toEqual([10, 25]);
    expect(end.pot).toBe(0);
  });
  it("bij gelijke stand wordt de pot gedeeld", () => {
    const s = state("k2", { round: 7, pot: 35 }, true);
    const players = s.players.map((player, i) => ({ ...player, roundScores: [i === 0 ? 35 : 0] }));
    const end = must(act({ ...s, players }, { type: "discard", cardId: ids("k2")[0] }));
    expect(end.players.map((player) => player.money)).toEqual([28, 7]);
  });
  it("gelijke stand geeft meerdere winnaars", () => {
    const s = state("k2", { phase: "gameEnd" });
    expect(winners(s)).toEqual([0, 1]);
  });
});
