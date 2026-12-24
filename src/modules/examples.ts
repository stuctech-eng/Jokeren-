import type { Card, Suit } from "../engine";

// Vaste voorbeeldkaarten voor uitleg, bijvoorbeeld ["harten", 8]. "joker" staat voor een joker.
export type ExampleCard = readonly [Suit, number] | "joker";

export function exampleCards(cards: readonly ExampleCard[]): Card[] {
  return cards.map((card, i) =>
    card === "joker"
      ? { id: "voorbeeld-" + i, kind: "joker" }
      : { id: "voorbeeld-" + i, kind: "normal", suit: card[0], rank: card[1] }
  );
}

export const ASSIGNMENT_EXAMPLES: readonly (readonly ExampleCard[])[] = [
  [["harten", 8], ["schoppen", 8], ["ruiten", 8]],
  [["harten", 11], ["schoppen", 11], ["ruiten", 11], ["klaveren", 11]],
  [["schoppen", 5], ["schoppen", 6], ["schoppen", 7]],
  [["ruiten", 6], ["ruiten", 7], ["ruiten", 8], ["ruiten", 9]],
  [["klaveren", 2], ["klaveren", 3], ["klaveren", 4], ["klaveren", 5], ["klaveren", 6]],
  [["harten", 3], ["harten", 4], ["harten", 5], ["harten", 6], ["harten", 7], ["harten", 8]]
];
