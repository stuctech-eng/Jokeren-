import { SUITS, buildMeld, shuffle } from "../../engine";
import type { Card, MeldProposal, Random, Suit } from "../../engine";
import { describeMeld } from "../labels";
import { pick, plantMeld, retry, shuffledDeck, take, takeCard } from "./dealing";

export interface MayLayQuestion {
  readonly meld: MeldProposal;
  readonly allowed: boolean;
  readonly explanation: string;
}

type Builder = (deck: Card[], random: Random) => MeldProposal | null;

const ACE_LOW = "De aas is alleen hoog. Hij komt na de heer, niet voor de 2.";
const ACE_AROUND = "Na de aas stopt een rijtje. Je telt niet door naar de 2.";

function run(deck: Card[], suit: Suit, ranks: readonly number[]): MeldProposal | null {
  const cards = ranks.map((rank) => takeCard(deck, suit, rank));
  return cards.includes(null) ? null : { type: "run", cards: cards as Card[] };
}

const GOOD: readonly Builder[] = [
  (deck, random) => plantMeld(deck, "set", 3, false, random),
  (deck, random) => plantMeld(deck, "set", 4, false, random),
  (deck, random) => plantMeld(deck, "set", 3, true, random),
  (deck, random) => plantMeld(deck, "run", pick([3, 4, 5], random), false, random),
  (deck, random) => plantMeld(deck, "run", pick([3, 4], random), true, random),
  (deck, random) => run(deck, pick(SUITS, random), [12, 13, 14])
];

const BAD: readonly { readonly build: Builder; readonly explanation?: string }[] = [
  {
    // Twee keer dezelfde soort in een setje.
    build: (deck, random) => {
      const rank = 2 + Math.floor(random() * 13);
      const [double, other] = shuffle(SUITS, random);
      const cards = [double, double, other].map((suit) => takeCard(deck, suit, rank));
      return cards.includes(null) ? null : { type: "set", cards: cards as Card[] };
    }
  },
  {
    // Een kaart met een andere waarde.
    build: (deck, random) => {
      const meld = plantMeld(deck, "set", 2, false, random);
      const wrong = take(deck, (card) => card.kind === "normal");
      return meld === null || wrong === null ? null : { type: "set", cards: [...meld.cards, wrong] };
    }
  },
  {
    // Een gat in het rijtje.
    build: (deck, random) => {
      const start = 2 + Math.floor(random() * 10);
      return run(deck, pick(SUITS, random), [start, start + 1, start + 3]);
    }
  },
  {
    // Twee soorten door elkaar.
    build: (deck, random) => {
      const start = 2 + Math.floor(random() * 11);
      const [main, other] = shuffle(SUITS, random);
      const cards = [main, main, other].map((suit, i) => takeCard(deck, suit, start + i));
      return cards.includes(null) ? null : { type: "run", cards: cards as Card[] };
    }
  },
  { build: (deck, random) => run(deck, pick(SUITS, random), [14, 2, 3]), explanation: ACE_LOW },
  { build: (deck, random) => run(deck, pick(SUITS, random), [13, 14, 2]), explanation: ACE_AROUND }
];

export function createMayLay(random: Random): MayLayQuestion {
  const allowed = random() < 0.5;
  return retry(() => {
    const deck = shuffledDeck(random);
    const bad = pick(BAD, random);
    const meld = allowed ? pick(GOOD, random)(deck, random) : bad.build(deck, random);
    if (meld === null) return null;
    const checked = buildMeld(meld);
    if (checked.ok !== allowed) return null;
    const explanation = checked.ok ? describeMeld(meld) : bad.explanation ?? checked.reason;
    return { meld, allowed, explanation };
  });
}
