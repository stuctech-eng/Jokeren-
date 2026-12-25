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
// cardsLeft: aantal kaarten dat na het neerleggen nog in de hand zit.
export function meetsAssignment(
  assignment: Assignment,
  melds: readonly Meld[],
  cardsLeft: number
): boolean {
  if (assignment.kind === "all") return cardsLeft === 1;
  const [meld] = melds;
  return melds.length === 1 && meld.type === assignment.type && meld.cards.length === assignment.size;
}
