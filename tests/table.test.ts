import { describe, expect, it } from "vitest";
import { applyAction, assignmentForRound, buildMeld, createGame, createSeededRandom } from "../src/engine";
import type { GameState, TableMeld } from "../src/engine";
import { cardsMissing, tallyOf } from "../src/modules/advice/tally";
import { chooseAction } from "../src/modules/computer/computerPlayer";
import { describeAction } from "../src/modules/table/describe";
import {
  arrangeSelection, canShiftFrom, jokerFor, jokerLayOffOptions, jokerMeldAction, layAction, layOffOptions, shiftAction, takeableCards, whyNotLay,
  whyNotLayOff
} from "../src/modules/table/selection";
import { giveTip } from "../src/modules/table/tips";
import { parseSavedGame, serializeGame } from "../src/services/savedGame";
import { c, cards } from "./support/cards";

function onTable(type: "set" | "run", codes: string, id: string): TableMeld {
  const meld = buildMeld({ type, cards: cards(codes) });
  if (!meld.ok) throw new Error(meld.reason);
  return { id, owner: 1, meld: meld.value };
}
function state(round: number, hand: string, table: TableMeld[] = [], isOut = false, top = "k9"): GameState {
  const player = (name: string, codes: string, out: boolean) => ({ name, hand: cards(codes), isOut: out, roundScores: [], money: 0 });
  return {
    round, phase: "play", currentPlayer: 0, players: [player("Jij", hand, isOut), player("Annie", "sA rA", false)],
    stock: cards("k2 k3 k4*"), discardPile: cards("r2* " + top), table, nextMeldNumber: 9,
    hasBought: false, cameOut: false, pot: 0
  };
}
const random = createSeededRandom(4);

describe("kaarten neerleggen", () => {
  it("houdt een rijtje heel als de opdracht dat vraagt", () => {
    const melds = arrangeSelection(state(6, "h3 h4 h5 h6 h7 h8 s2"), cards("h8 h3 h5 h4 h7 h6"));
    expect(melds?.map((meld) => meld.cards.length)).toEqual([6]);
  });
  it("bij het uitkomen alleen de opdracht, daarna alles tegelijk", () => {
    const selected = cards("h8 k3 s8 k4 r8 k5");
    const s = state(1, "h8 s8 r8 k3 k4 k5 k8 s2");
    expect(layAction(s, selected)).toBeNull();
    expect(whyNotLay(s, selected)).toContain("volgende beurt");
    expect(layAction(s, cards("h8 s8 r8 k8"))).toBeNull();
    expect(layAction(s, cards("h8 s8 r8"))).not.toBeNull();
    const free = state(1, "h8 s8 r8 k3 k4 k5 s2", [], true);
    const action = layAction(free, selected);
    expect(action !== null && applyAction(free, action, random).ok).toBe(true);
  });
  it("spel 7 verdeelt 13 kaarten zelf", () => {
    const s = state(7, "h8 s8 r8 hB sB kB h2 s2 k2* h4 h5 h6 h7 s3");
    const action = layAction(s, s.players[0].hand.slice(0, 13));
    expect(action !== null && applyAction(s, action, random).ok).toBe(true);
  });
  it("legt uit waarom iets niet kan", () => {
    const s = state(2, "h8 s8 r8 k5 s2");
    expect(layAction(s, cards("h8 s8 r8"))).toBeNull();
    expect(whyNotLay(s, cards("h8 s8 r8"))).toContain("4 dezelfde");
    expect(whyNotLay(s, cards("h8 s8 k5"))).toContain("passen niet");
  });
});

describe("aanleggen en joker ruilen", () => {
  const table = [onTable("run", "h5 J1 h7", "a"), onTable("set", "s9 r9 h9", "b")];
  it("een joker kan aan beide kanten van een rijtje", () => {
    const s = state(1, "J2 s2", [onTable("run", "h5 h6 h7", "a")], true);
    expect(layOffOptions(s, cards("J2"), "a").map((option) => option.label)).toEqual(["Links aanleggen", "Rechts aanleggen"]);
  });
  it("aanleggen alleen als het past en je uit bent", () => {
    expect(layOffOptions(state(1, "h8 s2", table, true), cards("h8"), "a")).toHaveLength(1);
    expect(layOffOptions(state(1, "h8 s2", table, true), cards("h8"), "b")).toHaveLength(0);
    expect(layOffOptions(state(1, "h8 s2", table, false), cards("h8"), "a")).toHaveLength(0);
  });
  it("ruilt de joker en gebruikt hem meteen", () => {
    const s = state(1, "h6 kV sV s2", table, true);
    const joker = jokerFor(s, c("h6"), "a");
    expect(joker?.id).toBe("joker-1");
    expect(jokerFor(s, c("kV"), "a")).toBeNull();
    expect(jokerLayOffOptions(s, c("h6"), "a", joker!, "b")).toHaveLength(1);
    expect(jokerLayOffOptions(s, c("h6"), "a", joker!, "a")).toHaveLength(2);
    expect(jokerMeldAction(s, c("h6"), "a", joker!, cards("kV sV"))).not.toBeNull();
    expect(jokerMeldAction(s, c("h6"), "a", joker!, cards("kV s2"))).toBeNull();
  });
});

describe("meer kaarten tegelijk aanleggen", () => {
  const labels = (s: GameState, codes: string, id: string) => layOffOptions(s, cards(codes), id).map((option) => option.label);
  const tableAfter = (s: GameState, codes: string, id: string, index = 0) => {
    const next = applyAction(s, layOffOptions(s, cards(codes), id)[index].action, random);
    if (!next.ok) throw new Error(next.reason);
    return { hand: next.value.players[0].hand.length, meld: next.value.table.find((entry) => entry.id === id)!.meld.cards.map((card) => card.id) };
  };
  // De tafel uit de schermafdruk: spel 3, schoppen 6 en 7 bij schoppen 8-9-10.
  const table = [
    onTable("run", "sB sV sH", "a"), onTable("run", "hB hV hH hA", "b"), onTable("set", "h9 k9 s9*", "c"),
    onTable("run", "h8 J1 h10", "d"), onTable("set", "h2 r2* s2 k2", "e"), onTable("run", "s8 s9 s10", "f")
  ];
  const s = state(3, "h6 k8 r5 r7 s6 s7", table, true);

  it("zoekt zelf de volgorde: schoppen 6 en 7 bij 8-9-10", () => {
    for (const codes of ["s6 s7", "s7 s6"]) {
      expect(table.filter((entry) => labels(s, codes, entry.id).length > 0).map((entry) => entry.id)).toEqual(["f"]);
      expect(tableAfter(s, codes, "f")).toEqual({ hand: 4, meld: cards("s6 s7 s8 s9 s10").map((card) => card.id) });
    }
    expect(describeAction(s, layOffOptions(s, cards("s7 s6"), "f")[0].action)).toBe("legt schoppen 7 en schoppen 6 aan");
  });
  it("kan aan twee kanten tegelijk en met een joker ertussen", () => {
    const both = state(3, "s7 sB s2", [onTable("run", "s8 s9 s10", "f")], true);
    expect(tableAfter(both, "sB s7", "f").meld).toEqual(cards("s7 s8 s9 s10 sB").map((card) => card.id));
    const joker = state(3, "s6 J1 r3", [onTable("run", "s8 s9 s10", "f")], true);
    expect(labels(joker, "s6 J1", "f")).toEqual(["Aanleggen"]);
    expect(tableAfter(joker, "s6 J1", "f").meld).toEqual(cards("s6 J1 s8 s9 s10").map((card) => card.id));
  });
  it("laat kiezen als het op meer manieren past", () => {
    const joker = state(3, "s7 J1 r3", [onTable("run", "s8 s9 s10", "f")], true);
    expect(labels(joker, "s7 J1", "f").sort()).toEqual(["Maak 6 t/m 10", "Maak 7 t/m B"]);
  });
  it("legt niets aan als niet alles past, of als het nog niet mag", () => {
    expect(labels(s, "s6 r7", "f")).toEqual([]);
    expect(whyNotLayOff(s, cards("s6 r7"))).toBe("Samen passen deze kaarten nergens op tafel. Probeer ze 1 voor 1.");
    expect(labels({ ...s, cameOut: true }, "s6 s7", "f")).toEqual([]);
    expect(labels(state(3, "s6 s7 r5", table, false), "s6 s7", "f")).toEqual([]);
    const half = applyAction(s, { type: "layOffMany", meldId: "f", steps: [{ cardId: c("s7").id }, { cardId: c("r7").id }] }, random);
    expect(half.ok).toBe(false);
  });
  it("na het pakken houd je 1 kaart over, voor het pakken hoeft dat niet", () => {
    const last = state(3, "s6 s7", table, true);
    expect(labels(last, "s6 s7", "f")).toEqual([]);
    expect(whyNotLayOff(last, cards("s6 s7"))).toBe("Houd 1 kaart over om weg te gooien.");
    expect(tableAfter({ ...last, phase: "draw" }, "s6 s7", "f").hand).toBe(0);
  });
  it("ziet of je ook een kaart kunt pakken om te schuiven", () => {
    expect(canShiftFrom(s, cards("s6 s7"), "f")).toBe(false);
    expect(canShiftFrom(state(3, "s6 s7 r3", [onTable("run", "s8 s9 s10 sB", "f")], true), cards("s6 s7"), "f")).toBe(true);
  });
});

describe("schuiven aan tafel", () => {
  const names = (list: readonly { id: string }[]) => list.map((card) => card.id);
  it("laat zien welke kaarten je kunt pakken", () => {
    const table = [onTable("run", "s6 s7 s8 s9 s10", "a"), onTable("set", "h8 s8* r8", "b"), onTable("set", "h9 s9* r9 J1", "c")];
    const s = state(1, "h10 r10 s2", table, true);
    expect(names(takeableCards(s, "a", []))).toEqual(names(cards("s6 s10")));
    expect(names(takeableCards(s, "a", cards("s10")))).toEqual(names(cards("s6 s9 s10")));
    expect(takeableCards(s, "b", [])).toEqual([]);
    expect(names(takeableCards(s, "c", []))).toEqual(names(cards("h9 s9* r9")));
    expect(takeableCards({ ...s, cameOut: true }, "a", [])).toEqual([]);
  });
  it("maakt een zet van eigen kaarten en kaarten van tafel", () => {
    const s = state(1, "h10 r10 s2", [onTable("run", "s7 s8 s9 s10", "a")], true);
    const action = shiftAction(cards("r10 h10"), cards("s10"));
    expect(action !== null && applyAction(s, action, random).ok).toBe(true);
    expect(shiftAction(cards("r10 s2"), cards("s10"))).toBeNull();
  });
  it("de computer schuift, en de tip legt het uit", () => {
    const s = state(1, "h10 r10 s2", [onTable("run", "s7 s8 s9 s10", "a")], true);
    expect(chooseAction(s, () => 0.999).type).toBe("shift");
    const tip = giveTip(s, random);
    expect(tip.text).toContain("schoppen 10");
    expect([...tip.cardIds].sort()).toEqual(names(cards("h10 r10")));
    expect(tip.tableIds).toEqual(names(cards("s10")));
  });
  it("schuift ook met 1 eigen kaart uit twee volle sets", () => {
    const s = state(1, "h7 s2", [onTable("set", "h8 s8 r8 k8", "a"), onTable("set", "h9 s9 r9 k9*", "b")], true);
    expect(chooseAction(s, () => 0.999).type).toBe("shift");
  });
});

describe("computerspeler", () => {
  it("telt hoeveel kaarten nog missen", () => {
    const missing = (round: number, hand: string) => cardsMissing(tallyOf(cards(hand)), assignmentForRound(round));
    expect(missing(2, "h8 s8 k2 k3")).toBe(2);
    expect(missing(5, "h4 h5 h8 J1 s2")).toBe(1);
    expect(missing(7, "h8 s8 r8 k2 s5")).toBe(2);
  });
  it("koopt een kaart waarmee hij uitkomt, en laat een nutteloze liggen", () => {
    const hand = "h8 s8 k2 s4 r6 kB hV sH rA k5 s7 r10 h3";
    expect(chooseAction({ ...state(1, hand, [], false, "r8"), phase: "draw" }, random).type).toBe("buyDiscard");
    expect(chooseAction({ ...state(1, hand, [], false, "k9"), phase: "draw" }, random).type).toBe("drawStock");
  });
  it("uitgekomen: koopt alleen een kaart die meer opruimt dan zichzelf", () => {
    const draw = (hand: string, top: string) =>
      chooseAction({ ...state(1, hand, [onTable("run", "s7 s8 s9", "a")], true, top), phase: "draw" }, () => 0.999).type;
    expect(draw("h4 k6 r2", "s10")).toBe("drawStock");
    expect(draw("h4 k4 r2", "s4")).toBe("buyDiscard");
    expect(draw("sB k6 r2", "s10")).toBe("buyDiscard");
  });
  it("kiest zonder de kaarten van anderen te gebruiken", () => {
    const game = createGame(["a", "b", "c"], createSeededRandom(8));
    if (!game.ok) throw new Error(game.reason);
    const hidden: GameState = {
      ...game.value,
      players: game.value.players.map((player, i) => (i === 0 ? player : { ...player, hand: [] })),
      stock: game.value.stock.slice().reverse()
    };
    expect(chooseAction(hidden, createSeededRandom(1))).toEqual(chooseAction(game.value, createSeededRandom(1)));
  });
  it("beschrijft wat hij doet", () => {
    const s = state(1, "h8 s2");
    expect(describeAction(s, { type: "buyDiscard" })).toBe("koopt klaveren 9");
    expect(describeAction(s, { type: "discard", cardId: c("h8").id })).toBe("gooit harten 8 weg");
  });
});

describe("tips", () => {
  it("wijst op uitkomen, aanleggen en weggooien", () => {
    const way = giveTip(state(1, "h8 s8 r8 k2 s4 r6 kB hV sH rA k5 s7 r10 h3"), random);
    expect(way.text).toBe("Hiermee kun je uitkomen.");
    expect([...way.cardIds].sort()).toEqual(cards("h8 r8 s8").map((card) => card.id));
    expect(giveTip(state(1, "h8 s2", [onTable("run", "h5 h6 h7", "a")], true), random).cardIds).toEqual([c("h8").id]);
    expect(giveTip(state(1, "h8 s8 k2 s4 r6 kB hV sH rA k5 s7 r10 h3 r3"), random).text).toContain("missen");
  });
});

describe("potje bewaren", () => {
  it("komt precies terug en weigert een kapot potje", () => {
    const game = createGame(["a", "b"], random);
    if (!game.ok) throw new Error(game.reason);
    expect(parseSavedGame(serializeGame(game.value))).toEqual(game.value);
    expect(parseSavedGame(null)).toBeNull();
    expect(parseSavedGame(JSON.stringify({ format: 0, state: game.value }))).toBeNull();
    const { hasBought: _bought, cameOut: _out, ...old } = game.value;
    expect(parseSavedGame(JSON.stringify({ format: 1, state: old }))).toEqual(game.value);
    expect(() => parseSavedGame(serializeGame({ ...game.value, stock: [] }))).toThrow();
  });
});
