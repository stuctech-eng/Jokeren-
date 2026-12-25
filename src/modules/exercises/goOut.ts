import { assignmentForRound, buildRun, buildSet, findFullCover, findMelds, findWayOut, isJoker, isNormal, shuffle } from "../../engine";
import type { Card, MeldProposal, Random } from "../../engine";
import { cardName } from "../labels";
import { pickRound, plantWayOut, retry, shuffledDeck, takeRandom } from "./dealing";

const HAND_AFTER_DRAW = 14;
const SOLVABLE_CHANCE = 0.65;

export interface GoOutQuestion {
  readonly round: number;
  readonly hand: readonly Card[];
  // null als je met deze hand niet kunt uitkomen.
  readonly solution: readonly MeldProposal[] | null;
}

export interface GoOutResult {
  readonly correct: boolean;
  readonly message: string;
  readonly solution: readonly MeldProposal[] | null;
}

export function createGoOut(random: Random, fixedRound?: number): GoOutQuestion {
  const round = fixedRound ?? pickRound(random);
  const solvable = random() < SOLVABLE_CHANCE;
  return retry(() => {
    const deck = shuffledDeck(random);
    const planted = plantWayOut(deck, round, random);
    if (planted === null) return null;
    // Een kaart te weinig: het lijkt er dan op, maar je kunt net niet uitkomen.
    const kept = solvable ? planted : shuffle(planted, random).slice(1);
    const hand = shuffle([...kept, ...takeRandom(deck, HAND_AFTER_DRAW - kept.length)], random);
    const solution = findWayOut(hand, assignmentForRound(round));
    return (solution !== null) === solvable ? { round, hand, solution } : null;
  });
}

function whyNot(selected: readonly Card[], type: "set" | "run", size: number): string {
  if (selected.length < size) {
    return "Je koos " + selected.length + (selected.length === 1 ? " kaart" : " kaarten") +
      ". Je hebt er precies " + size + " nodig.";
  }
  if (selected.length > size) {
    return "Leg er nu precies " + size + " neer. Wat je nog meer hebt, mag vanaf je volgende beurt.";
  }
  if (type === "set") {
    const set = buildSet(selected);
    return set.ok ? "" : set.reason;
  }
  const normals = selected.filter(isNormal).sort((a, b) => a.rank - b.rank);
  if (normals.some((card) => card.suit !== normals[0]?.suit)) return "Een rijtje bestaat uit 1 soort.";
  if (selected.some(isJoker)) return "Deze kaarten sluiten ook met de joker niet op elkaar aan.";
  const run = buildRun(normals);
  return run.ok ? "" : run.reason;
}

// Spel 1 t/m 6: selected zijn de kaarten die je neerlegt.
// Spel 7: selected is de ene kaart die je weggooit.
// Een lege keuze betekent: ik kan niet uitkomen.
export function checkGoOut(question: GoOutQuestion, selected: readonly Card[]): GoOutResult {
  const { round, hand, solution } = question;
  const assignment = assignmentForRound(round);
  if (selected.length === 0) {
    return solution === null
      ? { correct: true, message: "Met deze kaarten kun je nog niet uitkomen.", solution: null }
      : { correct: false, message: "Je kunt hier wel uitkomen.", solution };
  }
  if (assignment.kind === "all") {
    const [discard] = selected;
    const cover =
      selected.length === 1 ? findFullCover(hand.filter((card) => card.id !== discard.id)) : null;
    if (cover !== null) {
      return { correct: true, message: "Alle andere kaarten passen. Je gooit " + cardName(discard) + " weg.", solution: cover };
    }
    return {
      correct: false,
      message: solution === null
        ? "Met deze kaarten kun je nog niet alles kwijt."
        : "Zonder " + cardName(discard) + " past de rest niet.",
      solution
    };
  }
  const meld = findMelds(selected).find(
    (option) => option.type === assignment.type && option.cards.length === selected.length
  );
  if (meld !== undefined && selected.length === assignment.size) {
    return { correct: true, message: "Hiermee kom je uit.", solution: [meld] };
  }
  const reason = whyNot(selected, assignment.type, assignment.size);
  return {
    correct: false,
    message: solution === null ? reason + " Met deze hand kun je nog niet uitkomen." : reason,
    solution
  };
}
