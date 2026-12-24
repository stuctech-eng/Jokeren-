import { describe, expect, it } from "vitest";
import { applyAction, assignmentForRound, buildMeld, createGame, createSeededRandom } from "../src/engine";
import type { GameState, TableMeld } from "../src/engine";
import { cardsMissing, tallyOf } from "../src/modules/advice/tally";
import { chooseAction } from "../src/modules/computer/computerPlayer";
import { describeAction } from "../src/modules/table/describe";
import { arrangeSelection, jokerFor, jokerLayOffOptions, jokerMeldAction, layAction, layOffOptions, whyNotLay } from "../src/modules/table/selection";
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
    stock: cards("k2 k3 k4*"), discardPile: cards("r2* " + top), table, nextMeldNumber: 9, pot: 0
  };
}
const random = createSeededRandom(4);

describe("kaarten neerleggen", () => {
  it("houdt een rijtje heel als de opdracht dat vraagt", () => {
    const melds = arrangeSelection(state(6, "h3 h4 h5 h6 h7 h8 s2"), cards("h8 h3 h5 h4 h7 h6"));
    expect(melds?.map((meld) => meld.cards.length)).toEqual([6]);
  });
  it("legt opdracht en extra setje tegelijk neer", () => {
    const s = state(1, "h8 s8 r8 k3 k4 k5 s2");
    const action = layAction(s, cards("h8 k3 s8 k4 r8 k5"));
    expect(action !== null && applyAction(s, action, random).ok).toBe(true);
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
    expect(layOffOptions(s, c("J2"), "a").map((option) => option.label)).toEqual(["Links aanleggen", "Rechts aanleggen"]);
  });
  it("aanleggen alleen als het past en je uit bent", () => {
    expect(layOffOptions(state(1, "h8 s2", table, true), c("h8"), "a")).toHaveLength(1);
    expect(layOffOptions(state(1, "h8 s2", table, true), c("h8"), "b")).toHaveLength(0);
    expect(layOffOptions(state(1, "h8 s2", table, false), c("h8"), "a")).toHaveLength(0);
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
    expect(() => parseSavedGame(serializeGame({ ...game.value, stock: [] }))).toThrow();
  });
});
