import { describe, expect, it } from "vitest";
import { LEVELS } from "../src/modules/computer/levels";
import { START, afterRound, levelPercent, levelScore, pointsToNextLevel, winChance } from "../src/modules/progress/level";
import type { Progress } from "../src/modules/progress/level";
import { parseProgress, serializeProgress } from "../src/services/savedProgress";

function repeat(progress: Progress, results: string, opponents = 1): Progress {
  return [...results].reduce((now, result) => afterRound(now, result === "w", opponents), progress);
}

describe("niveau", () => {
  it("score en punten tot het volgende niveau tellen samen op tot het hele niveau", () => {
    for (const progress of [START, repeat(START, "www"), repeat(START, "lll")]) {
      expect(levelScore(progress) + pointsToNextLevel(progress)).toBe((progress.level + 1) * 100);
    }
  });
  it("elk niveau is sterker dan het vorige", () => {
    for (let i = 1; i < LEVELS.length; i += 1) {
      expect(LEVELS[i].strength).toBeGreaterThan(LEVELS[i - 1].strength);
      expect(LEVELS[i].skill.surprise).toBeLessThan(LEVELS[i - 1].skill.surprise);
      expect(LEVELS[i].skill.overlook).toBeLessThan(LEVELS[i - 1].skill.overlook);
    }
  });
  it("gelijke sterkte: 1 op 2 tegen een speler, 1 op 4 tegen drie", () => {
    expect(winChance(LEVELS[2].strength, 3, 1)).toBeCloseTo(0.5);
    expect(winChance(LEVELS[2].strength, 3, 3)).toBeCloseTo(0.25);
  });
  it("winnen van drie telt zwaarder en verliezen lichter", () => {
    expect(afterRound(START, true, 3).rating).toBeGreaterThan(afterRound(START, true, 1).rating);
    expect(afterRound(START, false, 3).rating).toBeGreaterThan(afterRound(START, false, 1).rating);
  });
  it("blijft binnen 1 en 5", () => {
    const top = repeat(START, "w".repeat(200));
    const bottom = repeat(START, "l".repeat(200));
    expect([top.level, levelScore(top)]).toEqual([5, 599]);
    expect([bottom.level, levelScore(bottom)]).toEqual([1, 100]);
  });
  it("springt na een niveau omhoog niet terug door een keer verliezen", () => {
    let now: Progress = { ...START, games: 50 };
    while (now.level === 3) now = afterRound(now, true, 1);
    expect(now.level).toBe(4);
    expect(afterRound(now, false, 1).level).toBe(4);
  });
  it("laat elke winst en elk verlies zien in de score", () => {
    let now: Progress = START;
    for (const result of "wlwwllwlwwwlllwlwwlllllwwwwl") {
      const next = afterRound(now, result === "w", 1);
      if (levelPercent(now) < 99 && levelScore(now) > 100) {
        if (result === "w") expect(levelScore(next)).toBeGreaterThan(levelScore(now));
        else expect(levelScore(next)).toBeLessThan(levelScore(now));
      }
      now = next;
    }
  });
  it("bewaart het niveau en weigert onzin", () => {
    const now = repeat(START, "wwl");
    expect(parseProgress(serializeProgress(now))).toEqual(now);
    expect(parseProgress(null)).toEqual(START);
    const old = JSON.stringify({ format: 1, progress: { rating: -30, games: 20, level: 4 } });
    expect(parseProgress(old)).toEqual({ rating: LEVELS[3].strength, games: 20, level: 4 });
    expect(() => parseProgress(serializeProgress({ ...now, level: 9 }))).toThrow();
  });
});
