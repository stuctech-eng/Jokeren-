import { useEffect, useState } from "react";
import { applyAction, createGame, startNextRound } from "../../engine";
import type { Action, GameState } from "../../engine";
import { chooseAction } from "../../modules/computer/computerPlayer";
import { cardName } from "../../modules/labels";
import { describeAction } from "../../modules/table/describe";
import { log, logError } from "../../services/diagnostics";
import { loadGame, saveGame } from "../../services/savedGame";

export const HUMAN = 0;
const COMPUTER_NAMES = ["Annie", "Kees", "Truus"];
const COMPUTER_DELAY = 900;

interface Table {
  readonly state: GameState | null;
  // Laatste zet per speler, om te kunnen volgen wat er gebeurt.
  readonly moves: Readonly<Record<number, string>>;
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

export function usePlay(): Play {
  const [table, setTable] = useState<Table>(() => ({ state: loadGame(), moves: {} }));
  const { state } = table;

  useEffect(() => saveGame(state), [state]);

  const perform = (from: Table, action: Action): string | null => {
    if (from.state === null) return null;
    const next = applyAction(from.state, action, Math.random);
    if (!next.ok) return next.reason;
    const player = from.state.currentPlayer;
    const move = describeAction(from.state, action);
    log("zet", from.state.players[player].name + ": " + move + drawnByHuman(next.value, action, player));
    setTable({
      state: next.value,
      moves: player === HUMAN ? from.moves : { ...from.moves, [player]: move }
    });
    return null;
  };

  useEffect(() => {
    if (state === null || !isComputerTurn(state)) return undefined;
    const timer = window.setTimeout(() => {
      const problem = perform(table, chooseAction(state, Math.random));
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
      setTable({ state: game.value, moves: {} });
    },
    act: (action) => perform(table, action),
    nextRound: () => {
      if (state === null) return;
      const next = startNextRound(state, Math.random);
      if (!next.ok) return logError("Volgend spel", next.reason);
      setTable({ state: next.value, moves: {} });
    },
    stop: () => setTable({ state: null, moves: {} })
  };
}
