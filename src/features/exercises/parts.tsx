import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Card, MeldProposal } from "../../engine";
import { sortHand } from "../../modules/sorting";
import type { SortMode } from "../../modules/sorting";
import { TURNS_AHEAD } from "../../modules/advice/playOn";
import { CardBack, PlayingCard } from "../../ui/PlayingCard";

export function gradeOf(correct: boolean): Grade {
  return correct ? "right" : "wrong";
}

export function Score({ right, total }: { right: number; total: number }) {
  if (total === 0) return null;
  return <span className="score">{right} van {total} goed</span>;
}

export type Grade = "right" | "almost" | "wrong";

const GRADE_TITLES: Record<Grade, string> = {
  right: "Goed",
  almost: "Kan iets beter",
  wrong: "Niet goed"
};

export function Feedback({ grade, children }: { grade: Grade; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div ref={ref} role="status" className={"notice is-" + grade}>
      <strong>{GRADE_TITLES[grade]}</strong>
      {children}
    </div>
  );
}

export function Solution({ melds }: { melds: readonly MeldProposal[] }) {
  return (
    <div className="solution">
      {melds.map((meld, i) => (
        <div key={i} className="hand is-small">
          {meld.cards.map((card) => <PlayingCard key={card.id} card={card} />)}
        </div>
      ))}
    </div>
  );
}

interface HandProps {
  readonly cards: readonly Card[];
  readonly selected?: readonly Card[];
  // De kaarten die je deze beurt hebt gekocht en gepakt.
  readonly fresh?: readonly Card[];
  readonly onToggle?: (card: Card) => void;
}

export function Hand({ cards, selected = [], fresh = [], onToggle }: HandProps) {
  const [mode, setMode] = useState<SortMode>("suit");
  return (
    <>
      <div className="sorter" role="group" aria-label="Kaarten sorteren">
        <button type="button" aria-pressed={mode === "suit"} onClick={() => setMode("suit")}>Op soort</button>
        <button type="button" aria-pressed={mode === "rank"} onClick={() => setMode("rank")}>Op waarde</button>
      </div>
      <div className="hand">
        {sortHand(cards, mode).map((card) => (
          <PlayingCard
            key={card.id}
            card={card}
            fresh={fresh.some((other) => other.id === card.id)}
            selected={selected.some((other) => other.id === card.id)}
            onSelect={onToggle ? () => onToggle(card) : undefined}
          />
        ))}
      </div>
    </>
  );
}

interface OutlookRow {
  readonly label: string;
  // Zonder kaart is het een onbekende kaart van de stapel.
  readonly card?: Card;
  readonly chance: number;
  readonly points: number;
}

export function Outlooks({ rows }: { rows: readonly OutlookRow[] }) {
  return (
    <>
      <p>Gemiddeld na {TURNS_AHEAD} beurten:</p>
      <ul className="comparison">
        {rows.map((row) => (
          <li key={row.label}>
            {row.card === undefined ? <CardBack /> : <PlayingCard card={row.card} />}
            <div>
              <strong>{row.label}</strong>
              <p>Kans om uit te komen: {Math.round(row.chance * 100)}%</p>
              <p>Punten in je hand: {Math.round(row.points)}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="small-print">
        Dit is een schatting. De app speelt je hand honderden keren verder en pakt elke beurt van de stapel. Je tegenstanders tellen niet mee.
      </p>
    </>
  );
}

export function NextButton({ onNext }: { onNext: () => void }) {
  return <button type="button" className="button" onClick={onNext}>Volgende vraag</button>;
}
