import type { Card, Suit } from "../../src/engine";

const SUIT_BY_LETTER: Record<string, Suit> = { h: "harten", r: "ruiten", k: "klaveren", s: "schoppen" };
const RANK_BY_LETTER: Record<string, number> = { B: 11, V: 12, H: 13, A: 14 };

// "h8" = harten 8, "sA" = schoppen aas, "h8*" = de tweede harten 8, "J1" en "J2" = jokers.
export function c(code: string): Card {
  if (code === "J1" || code === "J2") return { id: "joker-" + code[1], kind: "joker" };
  const deck = code.endsWith("*") ? 2 : 1;
  const text = code.replace("*", "").slice(1);
  const suit = SUIT_BY_LETTER[code[0]];
  const rank = RANK_BY_LETTER[text] ?? Number(text);
  return { id: suit + "-" + rank + "-" + deck, kind: "normal", suit, rank };
}

export function cards(codes: string): Card[] {
  return codes.split(" ").map(c);
}

export function ids(codes: string): string[] {
  return cards(codes).map((card) => card.id);
}
