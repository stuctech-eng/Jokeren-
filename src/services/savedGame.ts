import type { GameState } from "../engine";
import { logError } from "./diagnostics";

const KEY = "jokermeester-potje";
// Ophogen als de vorm van GameState verandert.
const FORMAT = 2;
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

function checked(state: GameState): GameState {
  if (!isComplete(state)) throw new Error("Het bewaarde potje is niet compleet");
  return state;
}

export function parseSavedGame(text: string | null): GameState | null {
  if (text === null) return null;
  const saved = JSON.parse(text) as { readonly format: number; readonly state: GameState };
  // Potjes van voor de nieuwe beurtregels missen twee velden.
  if (saved.format === 1) return checked({ ...saved.state, hasBought: false, cameOut: false });
  if (saved.format !== FORMAT) return null;
  return checked(saved.state);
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
