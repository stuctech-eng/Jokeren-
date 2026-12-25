import { useEffect, useState } from "react";
import { GameTable } from "./GameTable";
import { GameMenu, NewGame } from "./GameMenu";
import { RoundResult } from "./RoundResult";
import { usePlay } from "./usePlay";

type View = "menu" | "newGame" | "table";

export function PlayScreen() {
  const play = usePlay();
  const [view, setView] = useState<View>("menu");
  const { state } = play;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  if (state === null || view === "newGame") {
    return (
      <NewGame
        current={state}
        progress={play.progress}
        onStart={(opponents) => {
          play.start(opponents);
          setView("table");
        }}
        onBack={() => setView("table")}
      />
    );
  }
  if (view === "menu") {
    return (
      <GameMenu
        state={state}
        progress={play.progress}
        onContinue={() => setView("table")}
        onNew={() => setView("newGame")}
      />
    );
  }
  if (state.phase === "roundEnd" || state.phase === "gameEnd") {
    return <RoundResult state={state} progress={play.progress} change={play.change} onNext={play.nextRound} onStop={play.stop} />;
  }
  return (
    <GameTable
      state={state}
      moves={play.moves}
      level={play.progress.level}
      act={play.act}
      onNew={() => setView("newGame")}
    />
  );
}
