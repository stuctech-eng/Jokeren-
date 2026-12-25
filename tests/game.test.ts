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
    stock: cards("k2 k3"), discardPile: cards("r2 r3"), table: [], nextMeldNumber: 10,
    hasBought: false, cameOut: false, pot: 0, ...change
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
  it("kopen is een extra kaart: daarna moet je nog van de stapel pakken", () => {
    const bought = must(act(state("h2 h3", { phase: "draw" }), { type: "buyDiscard" }));
    expect(bought.phase).toBe("draw");
    expect(act(bought, { type: "discard", cardId: ids("h2")[0] }).ok).toBe(false);
    expect(act(bought, { type: "buyDiscard" }).ok).toBe(false);
    const eaten = must(act(bought, { type: "drawStock" }));
    expect(eaten.players[0].hand).toHaveLength(4);
    expect(eaten.phase).toBe("play");
    const done = must(act(eaten, { type: "discard", cardId: ids("h2")[0] }));
    expect(done.hasBought).toBe(false);
  });
  it("na het pakken van de stapel mag kopen niet meer", () => {
    const eaten = must(act(state("h2 h3", { phase: "draw" }), { type: "drawStock" }));
    expect(act(eaten, { type: "buyDiscard" }).ok).toBe(false);
    expect(eaten.pot).toBe(0);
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
  it("speelt door als er nergens meer een kaart te pakken is", () => {
    const next = must(act(state("h2 h3", { phase: "draw", stock: [], discardPile: cards("r3") }), { type: "drawStock" }));
    expect(next.phase).toBe("play");
    expect(next.players[0].hand).toHaveLength(2);
  });
  it("na weggooien is de volgende speler", () => {
    const next = must(act(state("h2 h3"), { type: "discard", cardId: ids("h2")[0] }));
    expect(next.currentPlayer).toBe(1);
    expect(next.phase).toBe("draw");
  });
});

describe("uitkomen per spel", () => {
  it.each([
    [1, "set", "h8 s8 r8", true], [1, "set", "h8 s8 r8 k8", false], [1, "run", "h5 h6 h7", false],
    [2, "set", "h8 s8 r8", false], [2, "set", "h8 s8 r8 k8", true],
    [3, "run", "h5 h6 h7", true], [3, "run", "h5 h6 h7 h8", false], [3, "set", "h8 s8 r8", false],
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
  it("bij het uitkomen alleen het gevraagde setje, de rest de volgende beurt", () => {
    const table = [onTable("run", "s5 s6 s7", "a")];
    const s = state("h8 s8 r8 k3 k4 k5 k8 s4 s8* h2", { table });
    const both: Action = { type: "layMelds", melds: [
      { type: "set", cardIds: ids("h8 s8 r8") }, { type: "run", cardIds: ids("k3 k4 k5") }] };
    expect(act(s, both).ok).toBe(false);
    const out = must(act(s, lay("set", "h8 s8 r8")));
    const moves: Action[] = [
      lay("run", "k3 k4 k5"),
      { type: "layOff", cardId: ids("k8")[0], meldId: "meld-10" },
      { type: "layOff", cardId: ids("s4")[0], meldId: "a" }
    ];
    for (const move of moves) expect(act(out, move)).toMatchObject({ ok: false, reason: expect.stringContaining("volgende beurt") });
    let next = must(act(out, { type: "discard", cardId: ids("h2")[0] }));
    next = must(act(must(act(next, { type: "drawStock" })), { type: "discard", cardId: ids("sA")[0] }));
    next = must(act(next, { type: "drawStock" }));
    for (const move of moves) next = must(act(next, move));
    expect(next.table).toHaveLength(3);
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

describe("neerleggen voor het pakken", () => {
  const before = (hand: string, change: Partial<GameState> = {}, isOut = false) => state(hand, { phase: "draw", ...change }, isOut);

  it("uitkomen, daarna nog pakken en weggooien; de rest wacht tot de volgende beurt", () => {
    const out = must(act(before("h8 s8 r8 k8 h2"), lay("set", "h8 s8 r8")));
    expect(out.phase).toBe("draw");
    expect(act(out, { type: "discard", cardId: ids("h2")[0] }).ok).toBe(false);
    const eaten = must(act(out, { type: "drawStock" }));
    expect(act(eaten, { type: "layOff", cardId: ids("k8")[0], meldId: "meld-10" }).ok).toBe(false);
    expect(must(act(eaten, { type: "discard", cardId: ids("h2")[0] })).currentPlayer).toBe(1);
  });
  it("de volgende beurt aanleggen en schuiven, ook voor het pakken", () => {
    const table = [onTable("run", "s7 s8 s9 s10", "a")];
    const s = before("sB h10 r10 h2", { table }, true);
    const shifted = must(act(s, { type: "shift", meld: { type: "set", cardIds: ids("h10 r10 s10") } }));
    expect(shifted.phase).toBe("draw");
    expect(must(act(s, { type: "layOff", cardId: ids("sB")[0], meldId: "a" })).players[0].hand).toHaveLength(3);
  });
  it("je hele hand neerleggen, 1 kaart pakken en die weggooien: uit", () => {
    const empty = must(act(before("h8 s8 r8", {}, true), lay("set", "h8 s8 r8")));
    expect(empty.players[0].hand).toHaveLength(0);
    const eaten = must(act(empty, { type: "drawStock" }));
    const end = must(act(eaten, { type: "discard", cardId: eaten.players[0].hand[0].id }));
    expect(end.phase).toBe("roundEnd");
    expect(end.players.map((player) => player.money)).toEqual([10, -10]);
  });
  it("met een lege hand en geen kaart meer om te pakken ben je ook uit", () => {
    const empty = must(act(before("h8 s8 r8", { stock: [], discardPile: cards("r3") }, true), lay("set", "h8 s8 r8")));
    expect(must(act(empty, { type: "drawStock" })).phase).toBe("roundEnd");
  });
  it("spel 7: voor het pakken moet je hele hand passen", () => {
    const all: Action = { type: "layMelds", melds: [
      { type: "set", cardIds: ids("h8 s8 r8") }, { type: "run", cardIds: ids("h4 h5 h6") }] };
    expect(act(before("h8 s8 r8 h4 h5 h6", { round: 7 }), all).ok).toBe(true);
    expect(act(before("h8 s8 r8 h4 h5 h6 k2", { round: 7 }), all).ok).toBe(false);
  });
});

describe("schuiven", () => {
  const run = onTable("run", "s7 s8 s9 s10", "a");
  const shift = (type: "set" | "run", codes: string): Action => ({ type: "shift", meld: { type, cardIds: ids(codes) } });
  const free = (hand: string, table: TableMeld[]) => state(hand, { table }, true);

  it("pakt schoppen 10 van het rijtje voor 3 tienen", () => {
    const next = must(act(free("h10 r10 k2", [run]), shift("set", "h10 r10 s10")));
    expect(next.table.map((entry) => entry.meld.cards.map((card) => card.id))).toEqual([ids("s7 s8 s9"), ids("h10 r10 s10")]);
    expect(next.players[0].hand.map((card) => card.id)).toEqual(ids("k2"));
  });
  it("wat blijft liggen moet kloppen", () => {
    expect(act(free("h8 r8 k2", [run]), shift("set", "h8 r8 s8")).ok).toBe(false);
    expect(act(free("h9 r9 k2", [onTable("set", "s9 k9 r9*", "b")]), shift("set", "h9 r9 s9")).ok).toBe(false);
  });
  it("splitst een lang rijtje in twee geldige delen", () => {
    const long = onTable("run", "s4 s5 s6 s7 s8 s9 s10", "a");
    const next = must(act(free("h7 r7 k2", [long]), shift("set", "h7 r7 s7")));
    expect(next.table.map((entry) => entry.meld.cards.length)).toEqual([3, 3, 3]);
    expect(new Set(next.table.map((entry) => entry.id)).size).toBe(3);
  });
  it("combineert kaarten uit verschillende combinaties met 1 eigen kaart", () => {
    const table = [onTable("set", "h8 s8 r8 k8", "a"), onTable("set", "h9 s9 r9 k9", "b")];
    expect(act(free("h7 k2", table), shift("run", "h7 h8 h9")).ok).toBe(true);
  });
  it("altijd een eigen kaart, nooit een joker van tafel, en 1 kaart over", () => {
    expect(act(free("h2 k2", [onTable("set", "h8 s8 r8 k8", "a"), onTable("set", "h9 s9 r9 k9", "b"), onTable("set", "h10 s10 r10 k10", "c")]),
      shift("run", "h8 h9 h10")).ok).toBe(false);
    const withJoker = onTable("set", "h8 s8 r8 J1", "a");
    expect(act(free("hB sB k2", [withJoker]), shift("set", "hB sB J1"))).toMatchObject({ ok: false, reason: expect.stringContaining("ruilen") });
    expect(act(free("h10 r10", [run]), shift("set", "h10 r10 s10")).ok).toBe(false);
  });
  it("pas vanaf de beurt nadat je bent uitgekomen", () => {
    expect(act(state("h10 r10 k2", { table: [run] }), shift("set", "h10 r10 s10")).ok).toBe(false);
    expect(act(state("h10 r10 k2", { table: [run], cameOut: true }, true), shift("set", "h10 r10 s10")).ok).toBe(false);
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
