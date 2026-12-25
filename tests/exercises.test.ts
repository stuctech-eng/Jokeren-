import { describe, expect, it } from "vitest";
import { assignmentForRound, buildMeld, createSeededRandom, findSureWayOut, findWayOut, handPenalty, isJoker } from "../src/engine";
import type { Card } from "../src/engine";
import { checkGoOut, createBuyOrNot, createCountPoints, createGoOut, createMayLay } from "../src/modules/exercises";
import { describeMeld } from "../src/modules/labels";
import { sortHand } from "../src/modules/sorting";
import { cards } from "./support/cards";

const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);
const unique = (hand: readonly Card[]) => new Set(hand.map((card) => card.id)).size === hand.length;
const allAnswers = <T,>(values: T[]) => new Set(values).size;

describe("mag dit", () => {
  it("antwoord volgt altijd de motor en heeft uitleg", () => {
    const questions = SEEDS.map((seed) => createMayLay(createSeededRandom(seed)));
    for (const q of questions) {
      expect(buildMeld(q.meld).ok).toBe(q.allowed);
      expect(q.explanation.length).toBeGreaterThan(10);
      expect(unique(q.meld.cards)).toBe(true);
    }
    const good = questions.filter((q) => q.allowed).length;
    expect(good).toBeGreaterThan(150);
    expect(good).toBeLessThan(250);
  });
});

describe("kun je uitkomen", () => {
  it.each([1, 2, 3, 4, 5, 6, 7])("spel %i: juiste vraag en juiste beoordeling", (round) => {
    const questions = SEEDS.slice(0, 150).map((seed) => createGoOut(createSeededRandom(seed), round));
    expect(allAnswers(questions.map((q) => q.solution === null))).toBe(2);
    for (const q of questions) {
      expect(q.hand).toHaveLength(14);
      expect(unique(q.hand)).toBe(true);
      expect(checkGoOut(q, []).correct).toBe(q.solution === null);
      if (q.solution === null) {
        expect(checkGoOut(q, q.hand.slice(0, 1)).correct).toBe(false);
        continue;
      }
      const laid = q.solution.flatMap((meld) => meld.cards);
      const answer = round === 7 ? q.hand.filter((card) => !laid.includes(card)) : [...laid].reverse();
      expect(checkGoOut(q, answer).correct).toBe(true);
    }
  });
  const ask = (round: number, hand: string, selected: string) => {
    const all = cards(hand);
    return checkGoOut({ round, hand: all, solution: findWayOut(all, assignmentForRound(round)) }, cards(selected));
  };
  it("legt uit wat er mis is", () => {
    expect(ask(1, "h8 s8 r8 h8* k2", "h8 h8* s8").message).toContain("elke soort maar 1 keer");
    expect(ask(3, "h5 h6 h7 h9 k2", "h5 h6").message).toContain("precies 3");
    expect(ask(3, "h5 h6 h7 h9 k2", "h6 h7 h9").message).toContain("sluiten niet");
    expect(ask(3, "h5 h6 h7 s7 k2", "h5 h6 s7").message).toContain("1 soort");
    expect(ask(3, "h5 J1 h7 s7 k2", "J1 h7 h5").correct).toBe(true);
    expect(ask(2, "h8 s8 r8 k8 k2", "h8 s8 r8").correct).toBe(false);
    expect(ask(1, "h8 s8 r8 k8 k2", "h8 s8 r8 k8").message).toContain("volgende beurt");
    expect(ask(1, "h8 s8 r8 k8 k2", "h8 s8 k8").correct).toBe(true);
  });
});

describe("punten tellen", () => {
  it("vier verschillende keuzes met precies het goede antwoord erbij", () => {
    for (const seed of SEEDS) {
      const q = createCountPoints(createSeededRandom(seed));
      expect(q.answer).toBe(handPenalty(q.hand));
      expect(q.points.reduce((a, b) => a + b, 0)).toBe(q.answer);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
      expect(unique(q.hand)).toBe(true);
    }
  });
});

describe("kopen of niet", () => {
  it("zonder de kaart kun je niet uit, met de kaart volgens het antwoord", () => {
    const questions = SEEDS.map((seed) => createBuyOrNot(createSeededRandom(seed)));
    for (const q of questions) {
      const assignment = assignmentForRound(q.round);
      expect(q.hand).toHaveLength(13);
      expect(unique([...q.hand, q.offered])).toBe(true);
      expect(isJoker(q.offered)).toBe(false);
      expect(findSureWayOut(q.hand, assignment)).toBeNull();
      expect(findSureWayOut([...q.hand, q.offered], assignment) !== null).toBe(q.solution !== null);
    }
    expect(allAnswers(questions.map((q) => q.round))).toBe(7);
    expect(allAnswers(questions.map((q) => q.solution === null))).toBe(2);
  });
});

describe("teksten en sorteren", () => {
  it("beschrijft combinaties", () => {
    expect(describeMeld({ type: "set", cards: cards("h8 s8 r8") })).toBe("3 achten van verschillende soorten.");
    expect(describeMeld({ type: "run", cards: cards("J1 hH hA") })).toBe(
      "Harten vrouw tot en met harten aas. De joker is hier harten vrouw.");
  });
  it("sorteert op soort en op waarde, joker achteraan", () => {
    const hand = cards("J1 s3 h9 h2 r3");
    expect(sortHand(hand, "suit").map((card) => card.id)).toEqual(cards("h2 h9 r3 s3 J1").map((card) => card.id));
    expect(sortHand(hand, "rank").map((card) => card.id)).toEqual(cards("h2 r3 s3 h9 J1").map((card) => card.id));
  });
});
