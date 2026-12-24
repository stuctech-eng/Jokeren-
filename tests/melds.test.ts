import { describe, expect, it } from "vitest";
import {
  addToMeld, buildRun, buildSet, cardPenalty, createDeck, findFullCover, findWayOut,
  assignmentForRound, handPenalty, swapJoker, createSeededRandom, shuffle, buildMeld
} from "../src/engine";
import type { Card, Meld, Result } from "../src/engine";
import { c, cards } from "./support/cards";

function must<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.reason);
  return result.value;
}

describe("kaarten", () => {
  it("heeft 106 unieke kaarten waarvan 2 jokers", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(106);
    expect(new Set(deck.map((card) => card.id)).size).toBe(106);
    expect(deck.filter((card) => card.kind === "joker")).toHaveLength(2);
  });
  it.each([["h2", 2], ["h9", 9], ["h10", 10], ["hB", 10], ["hV", 10], ["hH", 10], ["hA", 10], ["J1", 25]])(
    "%s kost %i strafpunten", (code, points) => expect(cardPenalty(c(code))).toBe(points)
  );
  it("telt een hand op", () => expect(handPenalty(cards("J1 sA kH h7"))).toBe(52));
});

describe("dezelfde", () => {
  it.each(["h8 s8 r8", "h8 s8 r8 k8", "h8 s8 J1", "h8 s8 r8 J1", "h8 J1 J2"])("goed: %s", (codes) =>
    expect(buildSet(cards(codes)).ok).toBe(true));
  it.each(["h8 s8", "h8 h8* s8", "h8 s8 r9", "h8 s8 r8 k8 J1", "h8 s8 r8 k8 h8*"])("fout: %s", (codes) =>
    expect(buildSet(cards(codes)).ok).toBe(false));
});

describe("achter elkaar", () => {
  it.each(["h5 h6 h7", "h2 h3 h4", "hV hH hA", "h5 J1 h7", "J1 hH hA", "h2 h3 h4 h5 h6 h7 h8 h9 h10 hB hV hH hA"])(
    "goed: %s", (codes) => expect(buildRun(cards(codes)).ok).toBe(true));
  it.each(["h5 h6", "h5 h6 s7", "h5 h6 h8", "hA h2 h3", "hH hA h2", "J1 h2 h3", "hH hA J1", "h7 h6 h5", "h5 h5* h6"])(
    "fout: %s", (codes) => expect(buildRun(cards(codes)).ok).toBe(false));
});

describe("aanleggen", () => {
  const run = must(buildRun(cards("h5 h6 h7")));
  const set = must(buildSet(cards("h8 s8 r8")));
  it("legt links en rechts aan", () => {
    expect(addToMeld(run, c("h4")).ok).toBe(true);
    expect(addToMeld(run, c("h8")).ok).toBe(true);
    expect(addToMeld(run, c("h9")).ok).toBe(false);
    expect(addToMeld(run, c("s8")).ok).toBe(false);
  });
  it("legt alleen de ontbrekende soort aan bij een set", () => {
    expect(addToMeld(set, c("k8")).ok).toBe(true);
    expect(addToMeld(set, c("h8*")).ok).toBe(false);
  });
  it("vraagt bij een joker om een kant", () => {
    expect(addToMeld(run, c("J1")).ok).toBe(false);
    expect((must(addToMeld(run, c("J1"), "start")) as Extract<Meld, { type: "run" }>).startRank).toBe(4);
  });
});

describe("joker ruilen", () => {
  it("ruilt in een rijtje alleen voor de exacte kaart", () => {
    const run = must(buildRun(cards("h5 J1 h7")));
    expect(must(swapJoker(run, c("h6"))).joker.id).toBe("joker-1");
    for (const code of ["s6", "h5*", "h8", "J2"]) expect(swapJoker(run, c(code)).ok).toBe(false);
  });
  it("ruilt in een set voor een ontbrekende soort", () => {
    const set = must(buildSet(cards("h8 s8 J1")));
    expect(swapJoker(set, c("r8")).ok).toBe(true);
    expect(swapJoker(set, c("k8*")).ok).toBe(true);
    expect(swapJoker(set, c("h8*")).ok).toBe(false);
    expect(swapJoker(set, c("r9")).ok).toBe(false);
  });
});

describe("zoeken", () => {
  it.each([
    [1, "h8 s8 r8 h2", true], [1, "h8 h8* s8 h2", false],
    [2, "h8 s8 r8 J1 h2", true], [2, "h8 s8 r8 h2 h3", false],
    [3, "h5 h6 h7 s2", true], [3, "hA h2 h3 s9", false],
    [4, "h5 h6 J1 h8 s2", true], [5, "h5 h6 h7 h8 s2", false],
    [6, "h9 h10 hB hV hH hA s2", true],
    [7, "h8 s8 r8 hB sB kB h4 s4 k4 h5 h6 h7 h8* s2", true],
    [7, "h8 s8 r8 hB sB kB h4 s4 k4 h5 h6 h7 r2 s2", false]
  ])("spel %i met %s: %s", (round, codes, expected) => {
    expect(findWayOut(cards(codes), assignmentForRound(round)) !== null).toBe(expected);
  });

  // Deelt een geldige verdeling op en controleert dat de zoeker er altijd een terugvindt.
  it("vindt 2000 willekeurig gemaakte volledige handen", () => {
    const random = createSeededRandom(7);
    for (let n = 0; n < 2000; n += 1) {
      const deck = createDeck();
      const hand: Card[] = [];
      const take = (match: (card: Card) => boolean): Card | null => {
        const i = deck.findIndex(match);
        return i < 0 ? null : deck.splice(i, 1)[0];
      };
      for (const size of [[3, 3, 3, 4], [4, 4, 5], [3, 4, 6], [3, 3, 7]][Math.floor(random() * 4)]) {
        const asSet = size <= 4 && random() < 0.5;
        const suits = shuffle(cards("h2 r2 k2 s2"), random).map((x) => (x.kind === "normal" ? x.suit : "harten"));
        const start = 2 + Math.floor(random() * (asSet ? 13 : 14 - size));
        for (let i = 0; i < size; i += 1) {
          const suit = asSet ? suits[i] : suits[0];
          const rank = asSet ? start : start + i;
          const wanted = (card: Card) => card.kind === "normal" && card.suit === suit && card.rank === rank;
          const joker = (card: Card) => card.kind === "joker";
          const card = (i > 0 && random() < 0.12 ? take(joker) : null) ?? take(wanted) ?? take(joker);
          if (card !== null) hand.push(card);
        }
      }
      if (hand.length !== 13) continue;
      const cover = findFullCover(shuffle(hand, random));
      expect(cover).not.toBeNull();
      expect(cover!.every((meld) => buildMeld(meld).ok)).toBe(true);
      expect(new Set(cover!.flatMap((meld) => meld.cards.map((card) => card.id))).size).toBe(13);
    }
  });
});
