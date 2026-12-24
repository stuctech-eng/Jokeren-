import { assignmentForRound } from "../../engine";
import type { Card, Random } from "../../engine";
import { dealFutures, playOn, samplesFor } from "./playOn";
import { slotOf, tallyOf } from "./tally";

// Een stuiver verdien je in geld pas terug als je winstkans flink stijgt: met 3 spelers scheelt
// winnen of verliezen 30 cent, dus ongeveer 17 procent. Daartussen is het een kwestie van smaak.
const WORTH_BUYING = 0.15;
const NOT_WORTH_BUYING = 0.05;

export type BuyVerdict = "buy" | "either" | "stock";

export interface Outlook {
  // Kans om binnen TURNS_AHEAD beurten uit te komen, deze beurt meegeteld.
  readonly chance: number;
  readonly points: number;
}

export interface BuyAdvice {
  readonly buy: Outlook;
  readonly stock: Outlook;
  readonly verdict: BuyVerdict;
}

// Beide keuzes krijgen daarna dezelfde kaarten, zodat alleen deze beurt het verschil maakt.
export function adviseBuy(
  hand: readonly Card[],
  offered: Card,
  round: number,
  random: Random,
  samples = samplesFor(round)
): BuyAdvice {
  const assignment = assignmentForRound(round);
  const kept = tallyOf(hand);
  const futures = dealFutures([...hand, offered], samples, random);
  const outlook = (draws: (future: readonly number[]) => readonly number[]): Outlook => {
    let outs = 0;
    let points = 0;
    for (const future of futures) {
      const result = playOn(kept, draws(future), assignment);
      if (result.out) outs += 1;
      points += result.points;
    }
    return { chance: outs / samples, points: points / samples };
  };
  const buy = outlook((future) => [slotOf(offered), ...future.slice(1)]);
  const stock = outlook((future) => future);
  const gain = buy.chance - stock.chance;
  let verdict: BuyVerdict = "either";
  if (gain >= WORTH_BUYING) verdict = "buy";
  if (gain <= NOT_WORTH_BUYING) verdict = "stock";
  return { buy, stock, verdict };
}
