import { assignmentForRound, describeAssignment, winners } from "../../engine";
import type { GameState } from "../../engine";
import { Screen } from "../../ui/Screen";
import type { LevelChange, Progress } from "../../modules/progress/level";
import { LevelResult } from "./LevelView";
import { ScoreTable } from "./ScoreTable";
import { HUMAN } from "./usePlay";

interface RoundResultProps {
  readonly state: GameState;
  readonly progress: Progress;
  readonly change: LevelChange | null;
  readonly onNext: () => void;
  readonly onStop: () => void;
}

function joinNames(names: readonly string[]): string {
  return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " en " + names[names.length - 1];
}

export function RoundResult({ state, progress, change, onNext, onStop }: RoundResultProps) {
  const winner = state.players.findIndex((player) => player.hand.length === 0);
  const isLast = state.phase === "gameEnd";
  const potWinners = winners(state);
  let roundText = "Niemand kon nog uit. Iedereen telt zijn eigen kaarten, zonder dubbeltjes.";
  if (winner === HUMAN) roundText = "Je bent uit! Je krijgt van elke verliezer een dubbeltje.";
  else if (winner !== -1) roundText = state.players[winner].name + " is uit en krijgt van elke verliezer een dubbeltje.";

  let title = winner === HUMAN ? "Gewonnen!" : "Spel " + state.round + " is klaar";
  if (isLast) title = potWinners.includes(HUMAN) ? "Jij wint de pot!" : "Het potje is klaar";

  return (
    <Screen
      title={title}
      footer={isLast
        ? <button type="button" className="button" onClick={onStop}>Nieuw potje</button>
        : <button type="button" className="button" onClick={onNext}>Naar spel {state.round + 1}</button>}
    >
      <p>{roundText}</p>
      {isLast ? (
        <p>
          <strong>
            {potWinners.length > 1
              ? joinNames(potWinners.map((i) => state.players[i].name)) + " hebben de minste punten en delen de pot."
              : (potWinners[0] === HUMAN ? "Jij hebt" : state.players[potWinners[0]].name + " heeft") +
                " de minste punten en wint de pot."}
          </strong>
        </p>
      ) : null}
      <LevelResult progress={progress} change={change} />
      <ScoreTable state={state} />
      {isLast ? null : (
        <p>Opdracht voor spel {state.round + 1}: {describeAssignment(assignmentForRound(state.round + 1)).toLowerCase()}.</p>
      )}
    </Screen>
  );
}
