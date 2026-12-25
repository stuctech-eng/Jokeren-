import { LEVELS } from "../../modules/computer/levels";
import { levelPercent, levelScore, pointsToNextLevel } from "../../modules/progress/level";
import type { LevelChange, Progress } from "../../modules/progress/level";

export function LevelBar({ progress }: { progress: Progress }) {
  const percent = levelPercent(progress);
  return (
    <div className="level">
      <p className="level-title">
        <strong>Niveau {progress.level} van {LEVELS.length}</strong>
        <span>Score {levelScore(progress)}</span>
      </p>
      <div className="level-track" role="img" aria-label={percent + " procent van dit niveau"}>
        <span style={{ width: percent + "%" }} />
      </div>
      {progress.level < LEVELS.length ? (
        <p className="level-next">Nog {pointsToNextLevel(progress)} {pointsToNextLevel(progress) === 1 ? "punt" : "punten"} tot niveau {progress.level + 1}</p>
      ) : null}
    </div>
  );
}

export function LevelResult({ progress, change }: { progress: Progress; change: LevelChange | null }) {
  const difference = change === null ? 0 : levelScore(change.after) - levelScore(change.before);
  const isUp = change !== null && change.after.level > change.before.level;
  const isDown = change !== null && change.after.level < change.before.level;
  return (
    <section className={"level-result" + (isUp ? " is-up" : "")}>
      {isUp ? (
        <>
          <h2>Level up! Niveau {progress.level}</h2>
          <p>{LEVELS[progress.level - 1].text}</p>
        </>
      ) : null}
      <LevelBar progress={progress} />
      {isDown ? <p>Het volgende spel gaat verder op niveau {progress.level}.</p> : null}
      {difference === 0 || isUp || isDown ? null : (
        <p>{difference > 0 ? difference + " erbij" : -difference + " eraf"} na dit spel.</p>
      )}
    </section>
  );
}
