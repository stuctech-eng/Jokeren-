import type { Meld } from "./melds";

export type Assignment =
  | { readonly kind: "meld"; readonly type: "set" | "run"; readonly size: number }
  | { readonly kind: "all" };

export const ASSIGNMENTS: readonly Assignment[] = [
  { kind: "meld", type: "set", size: 3 },
  { kind: "meld", type: "set", size: 4 },
  { kind: "meld", type: "run", size: 3 },
  { kind: "meld", type: "run", size: 4 },
  { kind: "meld", type: "run", size: 5 },
  { kind: "meld", type: "run", size: 6 },
  { kind: "all" }
];

export function assignmentForRound(round: number): Assignment {
  const assignment = ASSIGNMENTS[round - 1];
  if (assignment === undefined) throw new Error("Onbekend spelnummer: " + round);
  return assignment;
}

export function describeAssignment(assignment: Assignment): string {
  if (assignment.kind === "all") return "Alles in 1 keer uit";
  return assignment.size + (assignment.type === "set" ? " dezelfde" : " achter elkaar");
}

// Bij het uitkomen leg je precies neer wat het spel vraagt: 1 combinatie, niet groter.
// Bij alles in 1 keer blijft alleen de kaart over die je weggooit. Heb je nog niet gepakt,
// dan is dat de kaart van de stapel en leg je dus je hele hand neer.
// cardsLeft: kaarten in de hand na het neerleggen. toDiscard: 1 na het pakken, 0 ervoor.
export function meetsAssignment(
  assignment: Assignment,
  melds: readonly Meld[],
  cardsLeft: number,
  toDiscard = 1
): boolean {
  if (assignment.kind === "all") return cardsLeft === toDiscard;
  const [meld] = melds;
  return melds.length === 1 && meld.type === assignment.type && meld.cards.length === assignment.size;
}
