import { assignmentForRound, ASSIGNMENTS, describeAssignment } from "../../engine";
import type { GameState } from "../../engine";
import { joinNames } from "../../modules/labels";
import type { Progress } from "../../modules/progress/level";
import { PATHS } from "../../services/router";
import { Screen } from "../../ui/Screen";
import { LevelBar } from "./LevelView";
import { COMPUTER_NAMES, HUMAN } from "./usePlay";

interface GameMenuProps {
  readonly state: GameState;
  readonly progress: Progress;
  readonly onContinue: () => void;
  readonly onNew: () => void;
}

export function GameMenu({ state, progress, onContinue, onNew }: GameMenuProps) {
  const isEnded = state.phase === "gameEnd";
  const opponents = state.players.filter((_, i) => i !== HUMAN).map((player) => player.name);
  return (
    <Screen title="Een potje spelen">
      <section className="panel">
        <h2>{isEnded ? "Je potje is klaar" : "Je bent nog bezig"}</h2>
        <dl className="panel-facts">
          <div>
            <dt>Spel</dt>
            <dd>{state.round} van {ASSIGNMENTS.length}: {describeAssignment(assignmentForRound(state.round)).toLowerCase()}</dd>
          </div>
          <div>
            <dt>Tegen</dt>
            <dd>{joinNames(opponents)}</dd>
          </div>
        </dl>
        <button type="button" className="button" onClick={onContinue}>{isEnded ? "Uitslag bekijken" : "Verder spelen"}</button>
      </section>
      <button type="button" className="button is-quiet" onClick={onNew}>Nieuw potje beginnen</button>
      <section className="panel is-plain">
        <LevelBar progress={progress} />
      </section>
      <a className="text-link" href={PATHS.rules}>Spelregels lezen</a>
    </Screen>
  );
}

interface NewGameProps {
  // Het potje waar je nog in zit; dat vervalt als je een nieuw begint.
  readonly current: GameState | null;
  readonly progress: Progress;
  readonly onStart: (opponents: number) => void;
  readonly onBack: () => void;
}

export function NewGame({ current, progress, onStart, onBack }: NewGameProps) {
  return (
    <Screen title="Nieuw potje">
      {current === null || current.phase === "gameEnd" ? null : (
        <p className="notice is-almost">Let op: kies je hieronder, dan stopt je potje in spel {current.round}. Je niveau blijft staan.</p>
      )}
      <p>Tegen hoeveel spelers wil je spelen?</p>
      <div className="opponent-list">
        {COMPUTER_NAMES.map((name, i) => (
          <button key={name} type="button" onClick={() => onStart(i + 1)}>
            <strong>{i + 1} {i === 0 ? "tegenstander" : "tegenstanders"}</strong>
            <span>{joinNames(COMPUTER_NAMES.slice(0, i + 1))}</span>
          </button>
        ))}
      </div>
      {current === null ? null : (
        <button type="button" className="button is-quiet" onClick={onBack}>
          {current.phase === "gameEnd" ? "Terug naar de uitslag" : "Terug naar mijn potje"}
        </button>
      )}
      <p className="hint">Een potje is {ASSIGNMENTS.length} spellen. Winnen van meer spelers telt zwaarder voor je niveau.</p>
      {current === null ? (
        <>
          <section className="panel is-plain">
            <LevelBar progress={progress} />
          </section>
          <p className="hint">Je tegenstanders passen zich na elk spel aan jou aan. Ze kijken nooit in je kaarten. Je potje wordt op dit toestel bewaard.</p>
          <a className="text-link" href={PATHS.rules}>Spelregels lezen</a>
        </>
      ) : null}
    </Screen>
  );
}
