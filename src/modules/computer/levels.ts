export interface Skill {
  // Kans om zomaar een kaart weg te gooien. Nooit 0: anders kunnen spelers elkaars
  // laatste kaart eindeloos vasthouden.
  readonly surprise: number;
  // Kans om iets over het hoofd te zien: een koop, een setje of een plek om aan te leggen.
  readonly overlook: number;
  // Vanaf dit spel koopt hij ook kaarten waarmee hij nog niet meteen uitkomt.
  readonly buysAheadFrom: number;
}

export interface Level {
  readonly skill: Skill;
  // Sterkte op een Elo-schaal, afgeleid uit gemeten winst tegen niveau 5 (= 0).
  readonly strength: number;
  readonly text: string;
}

const NEVER = 99;

export const LEVELS: readonly Level[] = [
  {
    skill: { surprise: 0.5, overlook: 0.35, buysAheadFrom: NEVER },
    strength: -255,
    text: "Je tegenstanders gooien vaak zomaar iets weg en zien veel over het hoofd."
  },
  {
    skill: { surprise: 0.3, overlook: 0.2, buysAheadFrom: NEVER },
    strength: -140,
    text: "Je tegenstanders gooien minder vaak zomaar een kaart weg."
  },
  {
    skill: { surprise: 0.15, overlook: 0.1, buysAheadFrom: NEVER },
    strength: -80,
    text: "Je tegenstanders zien vaker waar ze kunnen aanleggen."
  },
  {
    skill: { surprise: 0.08, overlook: 0.06, buysAheadFrom: NEVER },
    strength: -40,
    text: "Je tegenstanders maken nog maar weinig fouten."
  },
  {
    skill: { surprise: 0.01, overlook: 0, buysAheadFrom: 5 },
    strength: 0,
    text: "Je tegenstanders missen bijna niets en kopen vooruit bij de lange opdrachten."
  }
];

export const BEST_SKILL = LEVELS[LEVELS.length - 1].skill;
