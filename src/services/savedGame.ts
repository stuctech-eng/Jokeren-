import type { GameState } from "../engine";
import { logError } from "./diagnostics";

const KEY = "jokermeester-potje";
// Ophogen als de vorm van GameState verandert; oude potjes worden dan niet meer geladen.
const FORMAT = 1;
const CARD_COUNT = 106;

function isComplete(state: GameState): boolean {
  const ids = [
    ...state.stock,
    ...state.discardPile,
    ...state.players.flatMap((player) => player.hand),
    ...state.table.flatMap((entry) => entry.meld.cards)
  ].map((card) => card.id);
  return ids.length === CARD_COUNT && new Set(ids).size === CARD_COUNT;
}

export function parseSavedGame(text: string | null): GameState | null {
  if (text === null) return null;
  const saved = JSON.parse(text) as { readonly format: number; readonly state: GameState };
  if (saved.format !== FORMAT) return null;
  if (!isComplete(saved.state)) throw new Error("Het bewaarde potje is niet compleet");
  return saved.state;
}

export function serializeGame(state: GameState): string {
  return JSON.stringify({ format: FORMAT, state });
}

export function loadGame(): GameState | null {
  try {
    return parseSavedGame(window.localStorage.getItem(KEY));
  } catch (error) {
    logError("Potje laden", error);
    return null;
  }
}

export function saveGame(state: GameState | null): void {
  try {
    if (state === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, serializeGame(state));
  } catch (error) {
    logError("Potje bewaren", error);
  }
}
