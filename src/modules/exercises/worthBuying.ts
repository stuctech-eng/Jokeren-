import { assignmentForRound, findSureWayOut, isNormal, shuffle } from "../../engine";
import type { Card, Random } from "../../engine";
import { adviseBuy } from "../advice/buyAdvice";
import type { BuyAdvice, BuyVerdict } from "../advice/buyAdvice";
import { cardName } from "../labels";
import { looksUseful } from "./buyOrNot";
import { pickRound, plantWayOut, retry, shuffledDeck, takeRandom } from "./dealing";

const HAND_BEFORE_DRAW = 13;
const MIN_CHANCE = 0.08;
const QUICK_SAMPLES = 300;

export interface WorthBuyingQuestion {
  readonly round: number;
  readonly hand: readonly Card[];
  readonly offered: Card;
  readonly advice: BuyAdvice;
}

export interface WorthBuyingResult {
  readonly correct: boolean;
  readonly message: string;
}

function pickVerdict(random: Random): BuyVerdict {
  const value = random();
  if (value < 0.45) return "buy";
  return value < 0.9 ? "stock" : "either";
}

export function createWorthBuying(random: Random): WorthBuyingQuestion {
  const wantedVerdict = pickVerdict(random);
  const { round, hand, offered } = retry(() => {
    const round = pickRound(random);
    const assignment = assignmentForRound(round);
    const deck = shuffledDeck(random);
    const planted = plantWayOut(deck, round, random);
    if (planted === null) return null;
    // Er missen 2 kaarten, zodat je met de open kaart nooit meteen uitkomt.
    const mixed = shuffle(planted, random);
    const wanted = mixed.find(isNormal);
    if (wanted === undefined) return null;
    const kept = mixed.filter((card) => card !== wanted).slice(1);
    const hand = shuffle([...kept, ...takeRandom(deck, HAND_BEFORE_DRAW - kept.length)], random);
    const offered = wantedVerdict === "stock" ? deck.find((card) => looksUseful(card, wanted)) : wanted;
    if (offered === undefined || findSureWayOut([...hand, offered], assignment) !== null) return null;
    const quick = adviseBuy(hand, offered, round, random, QUICK_SAMPLES);
    if (quick.verdict !== wantedVerdict) return null;
    if (Math.max(quick.buy.chance, quick.stock.chance) < MIN_CHANCE) return null;
    return { round, hand, offered };
  });
  return { round, hand, offered, advice: adviseBuy(hand, offered, round, random) };
}

export function checkWorthBuying(question: WorthBuyingQuestion, buys: boolean): WorthBuyingResult {
  const { advice, offered } = question;
  if (advice.verdict === "either") {
    return { correct: true, message: "Het scheelt iets, maar niet veel. Wel en niet kopen zijn allebei te verdedigen." };
  }
  const correct = buys === (advice.verdict === "buy");
  return {
    correct,
    message:
      advice.verdict === "buy"
        ? "Met " + cardName(offered) + " stijgt je kans flink. Dat is een stuiver waard."
        : "Met " + cardName(offered) + " kom je nauwelijks sneller uit. Het kost een stuiver en je hebt 1 kaart meer in je hand."
  };
}
