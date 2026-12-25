import { HIGHEST_RANK, LOWEST_RANK, handPenalty, isJoker, isNormal } from "./cards";
import type { Card, NormalCard } from "./cards";
import type { Assignment } from "./assignments";
import { MAX_SET_SIZE, MIN_MELD_SIZE } from "./melds";
import type { MeldProposal } from "./melds";

function sortNormals(cards: readonly Card[]): NormalCard[] {
  return cards
    .filter(isNormal)
    .sort((a, b) => a.rank - b.rank || a.suit.localeCompare(b.suit));
}

function setsWith(card: NormalCard, normals: readonly NormalCard[], jokers: readonly Card[]): MeldProposal[] {
  const others: NormalCard[] = [];
  for (const other of normals) {
    if (other.rank !== card.rank || other.suit === card.suit) continue;
    if (!others.some((known) => known.suit === other.suit)) others.push(other);
  }
  const result: MeldProposal[] = [];
  for (let mask = 0; mask < 1 << others.length; mask += 1) {
    const chosen = [card, ...others.filter((_, i) => (mask & (1 << i)) !== 0)];
    for (let count = 0; count <= jokers.length; count += 1) {
      const size = chosen.length + count;
      if (size < MIN_MELD_SIZE || size > MAX_SET_SIZE) continue;
      result.push({ type: "set", cards: [...chosen, ...jokers.slice(0, count)] });
    }
  }
  return result;
}

// Alle rijtjes waarin card de laagste gewone kaart is.
function runsFrom(card: NormalCard, normals: readonly NormalCard[], jokers: readonly Card[]): MeldProposal[] {
  const result: MeldProposal[] = [];
  const extend = (cards: readonly Card[], nextRank: number, jokersUsed: number): void => {
    if (cards.length >= MIN_MELD_SIZE) result.push({ type: "run", cards });
    if (nextRank > HIGHEST_RANK) return;
    const next = normals.find((other) => other.suit === card.suit && other.rank === nextRank);
    if (next !== undefined) extend([...cards, next], nextRank + 1, jokersUsed);
    if (jokersUsed < jokers.length) {
      extend([...cards, jokers[jokersUsed]], nextRank + 1, jokersUsed + 1);
    }
  };
  for (let leading = 0; leading <= jokers.length; leading += 1) {
    if (card.rank - leading < LOWEST_RANK) break;
    extend([...jokers.slice(0, leading), card], card.rank + 1, leading);
  }
  return result;
}

export function findMelds(hand: readonly Card[]): MeldProposal[] {
  const jokers = hand.filter(isJoker);
  const normals = sortNormals(hand);
  const result: MeldProposal[] = [];
  normals.forEach((card, i) => {
    const later = normals.slice(i + 1);
    result.push(...setsWith(card, later, jokers), ...runsFrom(card, later, jokers));
  });
  return result;
}

// Verdeelt alle kaarten over geldige sets en rijtjes, of geeft null als dat niet kan.
export function findFullCover(cards: readonly Card[]): MeldProposal[] | null {
  const jokers = cards.filter(isJoker);
  const normals = sortNormals(cards);
  if (normals.length === 0) return jokers.length === 0 ? [] : null;
  const [lowest, ...later] = normals;
  const options = [...setsWith(lowest, later, jokers), ...runsFrom(lowest, later, jokers)];
  for (const option of options) {
    const used = new Set(option.cards.map((card) => card.id));
    const rest = findFullCover(cards.filter((card) => !used.has(card.id)));
    if (rest !== null) return [option, ...rest];
  }
  return null;
}

// Zoekt een manier om uit te komen. Er blijft altijd minstens 1 kaart over om weg te gooien.
export function findWayOut(hand: readonly Card[], assignment: Assignment): MeldProposal[] | null {
  if (assignment.kind === "all") {
    for (const discard of hand) {
      const cover = findFullCover(hand.filter((card) => card.id !== discard.id));
      if (cover !== null && cover.length > 0) return cover;
    }
    return null;
  }
  const options = findMelds(hand).filter(
    (meld) =>
      meld.type === assignment.type &&
      meld.cards.length === assignment.size &&
      meld.cards.length < hand.length
  );
  if (options.length === 0) return null;
  const jokerCount = (meld: MeldProposal): number => meld.cards.filter(isJoker).length;
  options.sort((a, b) => jokerCount(a) - jokerCount(b) || handPenalty(b.cards) - handPenalty(a.cards));
  return [options[0]];
}

// Kun je uitkomen voordat je weet wat je van de stapel pakt? Die kaart gooi je dan weg.
export function findSureWayOut(hand: readonly Card[], assignment: Assignment): MeldProposal[] | null {
  if (assignment.kind === "all") return hand.length === 0 ? null : findFullCover(hand);
  return findWayOut(hand, assignment);
}
