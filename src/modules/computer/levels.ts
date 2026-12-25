export interface Skill {
  // Kans om zomaar een kaart weg te gooien. Nooit 0: anders kunnen spelers elkaars
  // laatste kaart eindeloos vasthouden.
  readonly surprise: number;
  // Kans om iets over het hoofd te zien: een koop, een setje of een plek om aan te leggen.
  readonly overlook: number;
  // Kans dat hij ziet dat hij kan schuiven.
  readonly shifts: number;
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
    skill: { surprise: 0.5, overlook: 0.35, shifts: 0, buysAheadFrom: NEVER },
    strength: -308,
    text: "Je tegenstanders gooien vaak zomaar iets weg en zien veel over het hoofd."
  },
  {
    skill: { surprise: 0.3, overlook: 0.2, shifts: 0.1, buysAheadFrom: NEVER },
    strength: -195,
    text: "Je tegenstanders gooien minder vaak zomaar een kaart weg."
  },
  {
    skill: { surprise: 0.15, overlook: 0.1, shifts: 0.4, buysAheadFrom: NEVER },
    strength: -105,
    text: "Je tegenstanders zien vaker waar ze kunnen aanleggen en gaan schuiven."
  },
  {
    skill: { surprise: 0.08, overlook: 0.06, shifts: 0.7, buysAheadFrom: NEVER },
    strength: -64,
    text: "Je tegenstanders maken weinig fouten en schuiven vaak met kaarten van tafel."
  },
  {
    skill: { surprise: 0.01, overlook: 0, shifts: 1, buysAheadFrom: 5 },
    strength: 0,
    text: "Je tegenstanders missen bijna niets, schuiven zodra het kan en kopen vooruit."
  }
];

export const BEST_SKILL = LEVELS[LEVELS.length - 1].skill;
