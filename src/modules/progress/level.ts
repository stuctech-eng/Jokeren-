import { LEVELS } from "../computer/levels";

export interface Progress {
  // Geschatte sterkte van de speler, op dezelfde schaal als LEVELS.
  readonly rating: number;
  readonly games: number;
  readonly level: number;
}

export interface LevelChange {
  readonly before: Progress;
  readonly after: Progress;
}

export const START: Progress = { rating: LEVELS[2].strength, games: 0, level: 3 };

// Eerst grotere stappen om je te leren kennen, daarna rustiger: bij kaarten telt geluk zwaar.
const LEARNING_GAMES = 14;
const LEARNING_STEP = 40;
const STEP = 24;
// Zo ver moet je onder een niveau zakken voordat je omlaag gaat, anders springt het heen en weer.
const DROP_MARGIN = 25;
const LOWEST = LEVELS[0].strength - 65;
const HIGHEST = 120;

function midway(a: number, b: number): number {
  return (a + b) / 2;
}

// Vanaf welke sterkte je op een niveau speelt: halverwege het vorige niveau en dit.
function entryOf(level: number): number {
  if (level <= 1) return LOWEST;
  if (level > LEVELS.length) return HIGHEST;
  return midway(LEVELS[level - 2].strength, LEVELS[level - 1].strength);
}

// Onder deze sterkte ga je een niveau omlaag. Lager dan entryOf, dus na een level up heb je speling.
function floorOf(level: number): number {
  return level <= 1 ? LOWEST : entryOf(level) - DROP_MARGIN;
}

// Kans dat je wint van een aantal tegenstanders van dit niveau. Tegen meer spelers is die kleiner,
// dus daar levert winnen meer op en kost verliezen minder.
export function winChance(rating: number, level: number, opponents: number): number {
  const mine = 10 ** (rating / 400);
  return mine / (mine + opponents * 10 ** (LEVELS[level - 1].strength / 400));
}

export function afterRound(progress: Progress, won: boolean, opponents: number): Progress {
  const step = progress.games < LEARNING_GAMES ? LEARNING_STEP : STEP;
  const gain = step * ((won ? 1 : 0) - winChance(progress.rating, progress.level, opponents));
  const rating = Math.min(HIGHEST, Math.max(LOWEST, progress.rating + gain));
  let level = progress.level;
  while (level < LEVELS.length && rating >= entryOf(level + 1)) level += 1;
  while (level > 1 && rating < floorOf(level)) level -= 1;
  return { rating, games: progress.games + 1, level };
}

// 0 t/m 99: hoe ver je bent binnen je niveau.
export function levelPercent({ rating, level }: Progress): number {
  const from = floorOf(level);
  const share = (rating - from) / (entryOf(level + 1) - from);
  return Math.min(99, Math.max(0, Math.floor(share * 100)));
}

// Bijvoorbeeld 345: niveau 3, 45% op weg naar niveau 4.
export function levelScore(progress: Progress): number {
  return progress.level * 100 + levelPercent(progress);
}

export function pointsToNextLevel(progress: Progress): number {
  return 100 - levelPercent(progress);
}
