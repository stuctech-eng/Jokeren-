import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Card, MeldProposal } from "../../engine";
import { sortHand } from "../../modules/sorting";
import type { SortMode } from "../../modules/sorting";
import { PlayingCard } from "../../ui/PlayingCard";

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
  readonly onToggle?: (card: Card) => void;
}

export function Hand({ cards, selected = [], onToggle }: HandProps) {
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
            selected={selected.some((other) => other.id === card.id)}
            onSelect={onToggle ? () => onToggle(card) : undefined}
          />
        ))}
      </div>
    </>
  );
}

export function NextButton({ onNext }: { onNext: () => void }) {
  return <button type="button" className="button" onClick={onNext}>Volgende vraag</button>;
}
