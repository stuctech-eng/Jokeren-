import { useEffect, useState } from "react";
import { applyAction, createGame, startNextRound } from "../../engine";
import type { Action, GameState } from "../../engine";
import { chooseAction } from "../../modules/computer/computerPlayer";
import { cardName } from "../../modules/labels";
import { LEVELS } from "../../modules/computer/levels";
import { afterRound, levelScore } from "../../modules/progress/level";
import type { LevelChange, Progress } from "../../modules/progress/level";
import { describeAction } from "../../modules/table/describe";
import { log, logError } from "../../services/diagnostics";
import { loadGame, saveGame } from "../../services/savedGame";
import { loadProgress, saveProgress } from "../../services/savedProgress";

export const HUMAN = 0;
const COMPUTER_NAMES = ["Annie", "Kees", "Truus"];
const COMPUTER_DELAY = 900;

interface Table {
  readonly state: GameState | null;
  // Laatste zet per speler, om te kunnen volgen wat er gebeurt.
  readonly moves: Readonly<Record<number, string>>;
  readonly progress: Progress;
  // Wat het laatst gespeelde spel met je niveau deed.
  readonly change: LevelChange | null;
}

export interface Play extends Table {
  readonly start: (opponents: number) => void;
  // Geeft de reden terug als de zet niet mag.
  readonly act: (action: Action) => string | null;
  readonly nextRound: () => void;
  readonly stop: () => void;
}

// Alleen je eigen kaart; wat een ander van de stapel pakt blijft geheim.
function drawnByHuman(after: GameState, action: Action, player: number): string {
  if (action.type !== "drawStock" || player !== HUMAN) return "";
  const { hand } = after.players[HUMAN];
  return " (" + cardName(hand[hand.length - 1]) + ")";
}

export function isComputerTurn(state: GameState): boolean {
  return (state.phase === "draw" || state.phase === "play") && state.currentPlayer !== HUMAN;
}

// Een vastgelopen spel heeft geen winnaar en telt niet mee voor je niveau.
function changeAfter(state: GameState, progress: Progress): LevelChange | null {
  if (state.phase !== "roundEnd" && state.phase !== "gameEnd") return null;
  const winner = state.players.findIndex((player) => player.hand.length === 0);
  if (winner === -1) return null;
  return { before: progress, after: afterRound(progress, winner === HUMAN, state.players.length - 1) };
}

export function usePlay(): Play {
  const [table, setTable] = useState<Table>(() => ({
    state: loadGame(), moves: {}, progress: loadProgress(), change: null
  }));
  const { state, progress } = table;

  useEffect(() => saveGame(state), [state]);
  useEffect(() => saveProgress(progress), [progress]);

  const perform = (from: Table, action: Action): string | null => {
    if (from.state === null) return null;
    const next = applyAction(from.state, action, Math.random);
    if (!next.ok) return next.reason;
    const player = from.state.currentPlayer;
    const move = describeAction(from.state, action);
    log("zet", from.state.players[player].name + ": " + move + drawnByHuman(next.value, action, player));
    const change = changeAfter(next.value, from.progress);
    if (change !== null) log("info", "Niveau " + levelScore(change.before) + " naar " + levelScore(change.after));
    setTable({
      progress: change === null ? from.progress : change.after,
      change,
      state: next.value,
      moves: player === HUMAN ? from.moves : { ...from.moves, [player]: move }
    });
    return null;
  };

  useEffect(() => {
    if (state === null || !isComputerTurn(state)) return undefined;
    const timer = window.setTimeout(() => {
      const problem = perform(table, chooseAction(state, Math.random, LEVELS[progress.level - 1].skill));
      if (problem !== null) logError("Computerspeler", problem);
    }, COMPUTER_DELAY);
    return () => window.clearTimeout(timer);
  }, [table]);

  return {
    ...table,
    start: (opponents) => {
      const game = createGame(["Jij", ...COMPUTER_NAMES.slice(0, opponents)], Math.random);
      if (!game.ok) return logError("Nieuw potje", game.reason);
      log("info", "Nieuw potje met " + (opponents + 1) + " spelers");
      setTable({ progress, state: game.value, moves: {}, change: null });
    },
    act: (action) => perform(table, action),
    nextRound: () => {
      if (state === null) return;
      const next = startNextRound(state, Math.random);
      if (!next.ok) return logError("Volgend spel", next.reason);
      setTable({ progress, state: next.value, moves: {}, change: null });
    },
    stop: () => setTable({ progress, state: null, moves: {}, change: null })
  };
}
