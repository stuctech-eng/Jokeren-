import { isJoker } from "../engine";
import type { Card } from "../engine";
import { cardName, rankShort } from "../modules/labels";
import { SuitIcon } from "./SuitIcon";

interface PlayingCardProps {
  readonly card: Card;
  readonly selected?: boolean;
  readonly fresh?: boolean;
  readonly note?: string;
  readonly onSelect?: () => void;
}

function Face({ card }: { card: Card }) {
  if (isJoker(card)) {
    return (
      <>
        <span className="card-joker">Joker</span>
        <svg className="card-star" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 1.8 15 8.8 22.5 9.5 16.8 14.5 18.5 21.9 12 18 5.5 21.9 7.2 14.5 1.5 9.5 9 8.8Z"
            fill="currentColor"
          />
        </svg>
      </>
    );
  }
  return (
    <>
      <span className="card-rank">{rankShort(card.rank)}</span>
      <SuitIcon suit={card.suit} />
    </>
  );
}

function colorOf(card: Card): string {
  if (isJoker(card)) return "is-joker";
  return card.suit === "harten" || card.suit === "ruiten" ? "is-red" : "is-black";
}

export function PlayingCard({ card, selected, fresh, note, onSelect }: PlayingCardProps) {
  const className = [
    "card",
    colorOf(card),
    selected ? "is-selected" : "",
    fresh ? "is-fresh" : ""
  ].filter(Boolean).join(" ");
  const label = cardName(card) + (fresh ? ", nieuw" : "");
  return (
    <span className="card-slot">
      {onSelect ? (
        <button type="button" className={className} aria-label={label} aria-pressed={selected ?? false} onClick={onSelect}>
          <Face card={card} />
        </button>
      ) : (
        <span className={className} role="img" aria-label={label}>
          <Face card={card} />
        </span>
      )}
      {note === undefined ? null : <span className="card-note">{note}</span>}
    </span>
  );
}

export function CardBack() {
  return (
    <span className="card-slot">
      <span className="card is-back" role="img" aria-label="kaart van de stapel" />
    </span>
  );
}
