import { describe, expect, it } from "vitest";
import { assignmentForRound, createDeck, createSeededRandom, findFullCover, findWayOut, handPenalty, shuffle } from "../src/engine";
import type { Card } from "../src/engine";
import { adviseBuy } from "../src/modules/advice/buyAdvice";
import { adviseDiscard } from "../src/modules/advice/discardAdvice";
import { canGoOut, leastLeftover, tallyOf, tallyPenalty } from "../src/modules/advice/tally";
import { checkWhatToDiscard, checkWorthBuying, createGoOut, createWhatToDiscard, createWorthBuying } from "../src/modules/exercises";
import { c, cards } from "./support/cards";

// Trage maar eenvoudige controle: probeer elke groep kaarten die overblijft.
function slowLeftover(hand: readonly Card[]): number {
  let best = handPenalty(hand);
  for (let mask = 0; mask < 1 << hand.length; mask += 1) {
    const left = hand.filter((_, i) => mask & (1 << i));
    const cost = handPenalty(left);
    if (cost < best && findFullCover(hand.filter((_, i) => !(mask & (1 << i)))) !== null) best = cost;
  }
  return best;
}

describe("rekenkern gelijk aan de spelmotor", () => {
  it.each([1, 2, 3, 4, 5, 6, 7])("uitkomen in spel %i", (round) => {
    for (let seed = 1; seed <= 250; seed += 1) {
      const { hand } = createGoOut(createSeededRandom(seed), round);
      const assignment = assignmentForRound(round);
      expect(canGoOut(tallyOf(hand), assignment)).toBe(findWayOut(hand, assignment) !== null);
    }
  });
  it("minste punten over, ook met jokers", () => {
    const deck = createDeck();
    for (let seed = 1; seed <= 150; seed += 1) {
      const random = createSeededRandom(seed);
      // Weinig waarden, zodat er veel combinaties ontstaan.
      const pool = deck.filter((card) => card.kind === "joker" || card.rank <= 6);
      const hand = shuffle(pool, random).slice(0, 9);
      expect(leastLeftover(tallyOf(hand), "points")?.cost).toBe(slowLeftover(hand));
      expect(tallyPenalty(tallyOf(hand))).toBe(handPenalty(hand));
    }
  });
});

describe("advies", () => {
  const advise = (round: number, hand: string) => adviseDiscard(cards(hand), round, createSeededRandom(3));
  const good = (round: number, hand: string) =>
    advise(round, hand).options.filter((option) => option.good).map((option) => option.card.id);

  it("spel 1: houd paren, gooi een dure losse kaart weg", () => {
    const ids = good(1, "h8 s8 r5 k5 h2 k2 sA h3 r4 k6 s7 r9 h10 kH");
    for (const id of ids) expect(["schoppen-14-1", "harten-10-1", "klaveren-13-1", "ruiten-9-1"]).toContain(id);
    expect(ids).toContain("schoppen-14-1");
  });
  // Hand van Dick, 24-12-2026: deze kaart kreeg ten onrechte "Niet goed".
  it("spel 5: een kaart met minstens zoveel kans is niet fout", () => {
    const { options } = advise(5, "h7 h10 hH k4 k10 r3 r4 r6 rH rA s3 s8 sV J1");
    const grades = (id: string) => options.find((option) => option.card.id === id)!;
    expect(grades("schoppen-3-1").keepsChance).toBe(true);
    expect(grades("ruiten-14-1").good).toBe(true);
    expect(grades("ruiten-4-1").keepsChance).toBe(false);
  });
  it("spel 6: breek een bijna compleet rijtje niet af", () => {
    const { options } = advise(6, "h4 h5 h6 h7 h8 s2 k3 r9 sB kB rV sH kA r3");
    for (const option of options) {
      if (option.card.id.startsWith("harten")) expect(option.good).toBe(false);
    }
  });
  it.each([
    [2, "J1 h8 s8 h2 k4 s6 r10 kB hV sH rA k3 s5 r7"],
    [4, "J1 h5 h6 s2 k4 s9 r10 kB sV kH rA k7 s5 r3"],
    [5, "J1 h5 h6 h7 k4 s9 r10 kB sV kH rA k7 s2 r3"],
    [6, "J1 h5 h6 h7 h8 s9 r10 kB sV kH rA k7 s2 r3"]
  ])("spel %i: gooit de joker niet weg", (round, hand) => {
    expect(findWayOut(cards(hand), assignmentForRound(round))).toBeNull();
    expect(advise(round, hand).options[0].good).toBe(false);
  });
  it("een dubbele kaart helpt niet voor dezelfde", () => {
    const { options } = advise(1, "hH hH* s8 r8 k2 h3 s4 r5 k6 s7 h9 r10 kB sV");
    const [first, second] = options;
    expect(first.chance).toBe(second.chance);
  });
  it("maakt vragen voor alle spellen en beoordeelt elke kaart", { timeout: 60000 }, () => {
    for (let seed = 1; seed <= 21; seed += 1) {
      const round = 1 + (seed % 7);
      const question = createWhatToDiscard(createSeededRandom(seed), round);
      expect(question.hand).toHaveLength(14);
      expect(findWayOut(question.hand, assignmentForRound(round))).toBeNull();
      expect(checkWhatToDiscard(question, question.advice.best.card).grade).toBe("right");
      for (const option of question.advice.options) {
        const result = checkWhatToDiscard(question, option.card);
        expect(result.grade === "right").toBe(option.good);
        expect(result.grade === "wrong").toBe(!option.keepsChance);
        expect(option.chance).toBeLessThanOrEqual(question.advice.best.chance + 0.0301);
        if (!option.keepsChance) expect(option.chance).toBeLessThan(question.advice.best.chance);
      }
    }
  });
});

describe("kopen of van de stapel", () => {
  const verdict = (round: number, hand: string, offered: string) =>
    adviseBuy(cards(hand), c(offered), round, createSeededRandom(3)).verdict;

  it("kopen hangt af van hoeveel je kans stijgt", () => {
    expect(verdict(5, "h4 h5 h6 k2 s9 rB kH sV r3 s2 k9 rA s7", "h7")).toBe("buy");
    expect(verdict(2, "h8 s8 k2 s9 rB kH sV r3 s2 k6 rA s7 h5", "r8")).toBe("either");
  });
  it("niet kopen als de kaart niet of nauwelijks helpt", () => {
    expect(verdict(5, "h4 h5 h6 h7 s9 rB kH sV r3 s2 k9 rA s7", "k4")).toBe("stock");
    expect(verdict(1, "h8 s8 r5 k5 h2 k2 sA h3 r4 k6 s7 r9 h10", "h8*")).toBe("stock");
  });
  it("kopen telt precies de open kaart als eerste kaart", () => {
    const { buy } = adviseBuy(cards("h4 h5 h6 h7 s9 rB kH sV r3 s2 k9 rA s7"), c("h8"), 5, createSeededRandom(3));
    expect(buy.chance).toBe(1);
  });
  it("maakt eerlijke vragen en keurt bij twijfel beide goed", { timeout: 60000 }, () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed += 1) {
      const question = createWorthBuying(createSeededRandom(seed));
      const { hand, offered, round, advice } = question;
      seen.add(advice.verdict);
      expect(hand).toHaveLength(13);
      expect(hand.some((card) => card.id === offered.id)).toBe(false);
      expect(findWayOut([...hand, offered], assignmentForRound(round))).toBeNull();
      expect(checkWorthBuying(question, true).correct).toBe(advice.verdict !== "stock");
      expect(checkWorthBuying(question, false).correct).toBe(advice.verdict !== "buy");
    }
    expect(seen.size).toBe(3);
  });
});
