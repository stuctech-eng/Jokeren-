import { LEVELS } from "../modules/computer/levels";
import { START } from "../modules/progress/level";
import type { Progress } from "../modules/progress/level";
import { logError } from "./diagnostics";

const KEY = "jokermeester-niveau";
// Ophogen als de vorm of de schaal van Progress verandert.
const FORMAT = 2;

export function parseProgress(text: string | null): Progress {
  if (text === null) return START;
  const saved = JSON.parse(text) as { readonly format: number; readonly progress: Progress };
  if (saved.format !== 1 && saved.format !== FORMAT) return START;
  const { games, level } = saved.progress;
  // Met de nieuwe spelregels zijn de niveaus opnieuw gemeten: je houdt je niveau, op de nieuwe schaal.
  const rating = saved.format === 1 ? LEVELS[level - 1]?.strength : saved.progress.rating;
  if (!Number.isFinite(rating) || !Number.isInteger(games) || LEVELS[level - 1] === undefined) {
    throw new Error("Het bewaarde niveau klopt niet");
  }
  return { rating, games, level };
}

export function serializeProgress(progress: Progress): string {
  return JSON.stringify({ format: FORMAT, progress });
}

export function loadProgress(): Progress {
  try {
    return parseProgress(window.localStorage.getItem(KEY));
  } catch (error) {
    logError("Niveau laden", error);
    return START;
  }
}

export function saveProgress(progress: Progress): void {
  try {
    window.localStorage.setItem(KEY, serializeProgress(progress));
  } catch (error) {
    logError("Niveau bewaren", error);
  }
}
