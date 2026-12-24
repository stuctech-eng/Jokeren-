import { useState } from "react";
import { PATHS } from "../../services/router";
import { Screen } from "../../ui/Screen";
import { GameTable } from "./GameTable";
import { LevelBar } from "./LevelView";
import { RoundResult } from "./RoundResult";
import { usePlay } from "./usePlay";

const OPPONENT_CHOICES = [1, 2, 3];

export function PlayScreen() {
  const play = usePlay();
  const [opened, setOpened] = useState(false);
  const { state } = play;

  if (state === null || !opened) {
    return (
      <Screen title="Een potje spelen">
        <p>Je speelt alle 7 spellen, met punten, stuivers en de pot.</p>
        <LevelBar progress={play.progress} />
        {state === null ? null : (
          <button type="button" className="button" onClick={() => setOpened(true)}>
            Verder met spel {state.round}
          </button>
        )}
        <h2>{state === null ? "Tegen hoeveel spelers?" : "Of begin een nieuw potje"}</h2>
        <div className="choices">
          {OPPONENT_CHOICES.map((count) => (
            <button
              key={count}
              type="button"
              className={state === null ? "button" : "button is-quiet"}
              onClick={() => {
                play.start(count);
                setOpened(true);
              }}
            >
              {count}
            </button>
          ))}
        </div>
        <p className="hint">Je tegenstanders passen zich na elk spel aan jou aan. Ze kijken nooit in je kaarten. Winnen van meer spelers telt zwaarder.</p>
        <p className="hint">Je potje wordt op dit toestel bewaard. Je kunt altijd stoppen en later verdergaan.</p>
        <a className="text-link" href={PATHS.rules}>Spelregels lezen</a>
      </Screen>
    );
  }
  if (state.phase === "roundEnd" || state.phase === "gameEnd") {
    return <RoundResult state={state} progress={play.progress} change={play.change} onNext={play.nextRound} onStop={play.stop} />;
  }
  return <GameTable state={state} moves={play.moves} level={play.progress.level} act={play.act} />;
}
