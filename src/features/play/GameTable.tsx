import { useRef, useState } from "react";
import { assignmentForRound, describeAssignment, mayPlayFreely, totalScore } from "../../engine";
import type { Action, Card, GameState } from "../../engine";
import { cardName } from "../../modules/labels";
import { formatMoney } from "../../modules/table/describe";
import {
  canShiftFrom, jokerFor, jokerLayOffOptions, jokerMeldAction, layAction, layOffOptions, shiftAction, takeableCards,
  whyNotLay, whyNotLayOff
} from "../../modules/table/selection";
import type { MoveOption } from "../../modules/table/selection";
import { giveTip } from "../../modules/table/tips";
import { PATHS } from "../../services/router";
import { CardBack, PlayingCard } from "../../ui/PlayingCard";
import { Hand } from "../exercises/parts";
import { ScoreTable } from "./ScoreTable";
import { HUMAN } from "./usePlay";

interface GameTableProps {
  readonly state: GameState;
  readonly moves: Readonly<Record<number, string>>;
  readonly level: number;
  readonly act: (action: Action) => string | null;
  readonly onNew: () => void;
}

// Een geruilde joker die nog een plek moet krijgen.
interface PendingJoker {
  readonly card: Card;
  readonly meldId: string;
  readonly joker: Card;
}

// Na een zet verschijnen er andere knoppen op dezelfde plek. Zo lang telt een tik op kopen, pakken
// of weggooien niet, anders doet dubbel tikken meteen een tweede zet.
const DOUBLE_TAP_MS = 600;

interface Choice {
  readonly label: string;
  readonly run: () => void;
}

export function GameTable({ state, moves, level, act, onNew }: GameTableProps) {
  const [selected, setSelected] = useState<readonly Card[]>([]);
  // Kaarten van tafel die je pakt om te schuiven, en de combinatie op tafel die je hebt gekozen.
  const [fromTable, setFromTable] = useState<readonly Card[]>([]);
  const [picking, setPicking] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingJoker | null>(null);
  const [choices, setChoices] = useState<readonly Choice[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [showScores, setShowScores] = useState(false);
  // De kaarten die je had aan het begin van je beurt; wat daar niet bij zit, is nieuw.
  const [handBefore, setHandBefore] = useState<readonly string[] | null>(null);
  const movedAt = useRef(0);

  const me = state.players[HUMAN];
  const myTurn = state.currentPlayer === HUMAN;
  const canDraw = myTurn && state.phase === "draw";
  const canPlay = myTurn && state.phase === "play";
  const top = state.discardPile[state.discardPile.length - 1];
  const single = selected.length === 1 ? selected[0] : null;
  const fresh = myTurn && handBefore !== null ? me.hand.filter((card) => !handBefore.includes(card.id)) : [];
  const isFree = myTurn && mayPlayFreely(state);
  const isBusy = pending !== null || choices.length > 0 || picking !== null;
  // Voor het pakken: alleen knoppen om neer te leggen als de gekozen kaarten daarvoor bedoeld kunnen zijn.
  const isLaying = fromTable.length > 0 || (isFree ? selected.length > 0 : !me.isOut && selected.length > 2);
  const canPick = picking === null ? [] : takeableCards(state, picking, fromTable);

  const clear = () => {
    setSelected([]);
    setFromTable([]);
    setPicking(null);
    setPending(null);
    setChoices([]);
    setMessage(null);
  };
  const perform = (action: Action) => {
    const problem = act(action);
    if (problem === null) {
      movedAt.current = Date.now();
      clear();
    }
    else setMessage(problem);
  };
  // De gekozen kaarten blijven gekozen, zodat je na het pakken meteen verder kunt.
  const draw = (type: "drawStock" | "buyDiscard") => {
    if (Date.now() - movedAt.current < DOUBLE_TAP_MS) return;
    const problem = act({ type });
    setMessage(problem);
    if (problem !== null) return;
    // Na het kopen pak je ook nog van de stapel; dan blijven beide kaarten nieuw.
    if (!state.hasBought) setHandBefore(me.hand.map((card) => card.id));
    movedAt.current = Date.now();
  };
  const discard = (card: Card) => {
    if (Date.now() - movedAt.current < DOUBLE_TAP_MS) return;
    if (act({ type: "discard", cardId: card.id }) !== null) return;
    clear();
    setHandBefore(null);
  };
  const pickFromTable = (card: Card) => {
    const taken = fromTable.some((other) => other.id === card.id);
    setFromTable(taken ? fromTable.filter((other) => other.id !== card.id) : [...fromTable, card]);
    setPicking(null);
    setMessage(null);
  };
  const toggle = (card: Card) => {
    if (pending?.card.id === card.id) return;
    setChoices([]);
    // Een gekozen combinatie op tafel blijft gekozen, zodat je er kaarten uit je hand bij kunt zoeken.
    if (fromTable.length > 0) setPicking(null);
    setMessage(null);
    setSelected(
      selected.some((other) => other.id === card.id)
        ? selected.filter((other) => other.id !== card.id)
        : [...selected, card]
    );
  };

  const optionsFor = (meldId: string): Choice[] => {
    const toChoice = (option: MoveOption): Choice => ({ label: option.label, run: () => perform(option.action) });
    if (pending !== null) {
      return jokerLayOffOptions(state, pending.card, pending.meldId, pending.joker, meldId).map(toChoice);
    }
    if (selected.length === 0 || !isFree || fromTable.length > 0) return [];
    const joker = single === null ? null : jokerFor(state, single, meldId);
    const swap: Choice[] = single === null || joker === null ? [] : [{
      label: "Joker ruilen",
      run: () => {
        setPending({ card: single, meldId, joker });
        setSelected([]);
        setPicking(null);
        setChoices([]);
        setMessage(null);
      }
    }];
    return [...swap, ...layOffOptions(state, selected, meldId).map(toChoice)];
  };
  const pickFrom = (meldId: string | null) => {
    setChoices([]);
    setMessage(null);
    setPicking(meldId);
  };
  const choose = (options: readonly Choice[]) => {
    if (options.length === 1) options[0].run();
    else {
      setMessage(null);
      setChoices(options);
    }
  };
  const tapMeld = (meldId: string) => {
    const options = optionsFor(meldId);
    if (options.length > 0) {
      const canTake = pending === null && canShiftFrom(state, selected, meldId);
      choose(canTake ? [...options, { label: "Kaart pakken", run: () => pickFrom(meldId) }] : options);
    } else if (!myTurn) setMessage("Wacht tot je aan de beurt bent.");
    else if (!me.isOut) setMessage("Aanleggen en schuiven mag pas als je zelf bent uitgekomen.");
    else if (!isFree) setMessage("Je bent net uitgekomen. Aanleggen en schuiven mag vanaf je volgende beurt.");
    else if (pending !== null) setMessage("Daar past de joker niet.");
    else if (picking === meldId) pickFrom(null);
    else if (fromTable.length > 0 && takeableCards(state, meldId, fromTable).length === 0) {
      setMessage("Hier kun je niets uit pakken: er moeten 3 kaarten blijven liggen die kloppen.");
    } else pickFrom(meldId);
  };

  const targets = pending !== null ? [] : state.table.filter((entry) => optionsFor(entry.id).length > 0);
  const newMelds = isFree && pending === null && fromTable.length === 0 ? layAction(state, selected) : null;
  const pickedOptions = picking === null ? [] : optionsFor(picking);
  const pickedLabel = pickedOptions.length === 1 ? pickedOptions[0].label : "Aanleggen";
  const isTarget = (meldId: string): boolean =>
    picking === null ? optionsFor(meldId).length > 0 : picking === meldId;
  const layOffSelected = () => {
    if (targets.length === 0) setMessage(whyNotLayOff(state, selected));
    else if (targets.length === 1) choose(optionsFor(targets[0].id));
    else {
      setChoices([]);
      setMessage((single !== null ? "Hij past" : "Ze passen") + " op meer plekken. Tik op de combinatie op tafel.");
    }
  };
  const lay = () => {
    if (pending !== null) {
      const action = jokerMeldAction(state, pending.card, pending.meldId, pending.joker, selected);
      if (action === null) setMessage("Met deze kaarten en de joker kun je niets neerleggen.");
      else perform(action);
      return;
    }
    if (fromTable.length > 0) {
      const shift = shiftAction(selected, fromTable);
      if (selected.length === 0) setMessage("Kies ook minstens 1 kaart uit je eigen hand.");
      else if (shift === null) setMessage("Deze kaarten vormen samen geen setje of rijtje.");
      else perform(shift);
      return;
    }
    if (newMelds !== null && targets.length > 0) {
      choose([{ label: "Los neerleggen", run: () => perform(newMelds) }, { label: "Aanleggen", run: layOffSelected }]);
      return;
    }
    const action = layAction(state, selected);
    if (action === null) setMessage(whyNotLay(state, selected));
    else perform(action);
  };
  const tip = () => {
    const { text, cardIds, tableIds = [] } = giveTip(state, Math.random);
    clear();
    setFromTable(state.table.flatMap((entry) => entry.meld.cards).filter((card) => tableIds.includes(card.id)));
    setSelected(me.hand.filter((card) => cardIds.includes(card.id)));
    setMessage("Tip: " + text);
  };

  let status = state.players[state.currentPlayer].name + " is aan de beurt.";
  if (canDraw) {
    status = "Jouw beurt. Kopen of neerleggen mag eerst. Pak daarna van de stapel.";
    if (state.hasBought) status = "Gekocht: " + fresh.map(cardName).join(", ") + ". Pak nog wel een kaart van de stapel.";
    if (state.cameOut) status = "Je bent uitgekomen! Pak nu een kaart van de stapel.";
    if (me.hand.length === 0) status = "Je hand is leeg! Pak 1 kaart en gooi die weg, dan ben je uit.";
  }
  if (canPlay) {
    const drawn = fresh.length === 0 ? "" : "Nieuw: " + fresh.map(cardName).join(" en ") + ". ";
    status = drawn + (isFree ? "Leg neer, leg aan, schuif of gooi 1 kaart weg." : "Leg de opdracht neer of gooi 1 kaart weg.");
    if (me.hand.length === 1) status = "Gooi je laatste kaart weg, dan ben je uit!";
    else if (state.cameOut) status = "Je bent uitgekomen! Gooi nu 1 kaart weg. De rest mag vanaf je volgende beurt.";
  }
  if (fromTable.length > 0) {
    status = "Van tafel: " + fromTable.map(cardName).join(", ") + ". Kies er eigen kaarten bij en tik op Neerleggen.";
  }
  if (picking !== null) {
    const orTake = canPick.length > 0 ? " Of pak hieronder een kaart om te schuiven." : "";
    if (fromTable.length > 0) status = "Welke kaart pak je van tafel?";
    else if (selected.length === 0) status = "Kies kaarten uit je hand om hier aan te leggen." + orTake;
    else if (pickedOptions.length > 0) status = "Dat past. Tik op " + pickedLabel + ".";
    else if (canPlay && selected.length === me.hand.length) status = "Houd 1 kaart over om weg te gooien.";
    else status = "Zo past het nog niet. Kies er een kaart bij of een andere." + orTake;
  }
  if (choices.length > 0) status = "Kies hieronder wat je wilt.";
  else if (pending !== null) status = "Waar komt de joker? Tik op een combinatie op tafel, of kies kaarten uit je hand.";

  // Met 1 of 2 kaarten kun je alleen aanleggen; met meer alleen als ze samen geen nieuwe combinatie zijn.
  const isLayingOff = pending === null && isFree && fromTable.length === 0 && selected.length > 0 &&
    newMelds === null && (selected.length < 3 || targets.length > 0);
  const layButton = isLayingOff
    ? <button type="button" className="button" onClick={layOffSelected}>Aanleggen</button>
    : <button type="button" className="button" disabled={selected.length + fromTable.length < (pending === null ? 3 : 2)} onClick={lay}>Neerleggen</button>;

  return (
    <div className="screen">
      <header className="bar">
        <a className="back" href={PATHS.home}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Start
        </a>
        <button type="button" className="bar-button" aria-expanded={showScores} onClick={() => setShowScores(!showScores)}>
          {showScores ? "Terug naar tafel" : "Stand"}
        </button>
      </header>
      <main className="content game">
        <h1 className="assignment"><span>Spel {state.round}</span> {describeAssignment(assignmentForRound(state.round))}</h1>
        {showScores ? (
          <>
            <ScoreTable state={state} />
            <button type="button" className="text-link" onClick={onNew}>Nieuw potje beginnen</button>
          </>
        ) : (
          <>
            <ul className="opponents">
              {state.players.map((player, i) => i === HUMAN ? null : (
                <li key={player.name} className={state.currentPlayer === i ? "is-active" : undefined}>
                  <strong>{player.name}</strong>
                  <span>{player.hand.length} {player.hand.length === 1 ? "kaart" : "kaarten"}{player.isOut ? ", uitgekomen" : ""}</span>
                  <span className="move">{moves[i] ?? ""}</span>
                </li>
              ))}
            </ul>

            <div className="piles">
              <button type="button" className="pile" disabled={!canDraw} onClick={() => draw("drawStock")}>
                <CardBack />
                <span>Stapel</span>
              </button>
              <button type="button" className="pile" disabled={!canDraw || state.hasBought || top === undefined} onClick={() => draw("buyDiscard")}>
                {top === undefined ? <span className="card is-empty" /> : <PlayingCard card={top} />}
                <span>Kopen, stuiver</span>
              </button>
              <p>Pot: {formatMoney(state.pot)}<br />Jij: {totalScore(me)} punten<br />Niveau {level}</p>
            </div>

            {state.table.length === 0 ? null : (
              <ul className="table-melds" aria-label="Op tafel">
                {state.table.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      className={"meld" + (isTarget(entry.id) ? " is-target" : "")}
                      aria-label={state.players[entry.owner].name + ": " + entry.meld.cards.map(cardName).join(", ")}
                      onClick={() => tapMeld(entry.id)}
                    >
                      <span className="mini-cards">
                        {entry.meld.cards.map((card) => (
                          <PlayingCard key={card.id} card={card} selected={fromTable.some((other) => other.id === card.id)} />
                        ))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <Hand
              cards={pending === null ? me.hand : me.hand.filter((card) => card.id !== pending.card.id)}
              selected={selected}
              fresh={fresh}
              onToggle={toggle}
            />
          </>
        )}
      </main>
      {showScores ? null : (
        <footer className="actions is-stacked">
          <p className="status" role="status">{message ?? status}</p>
          {canPick.length === 0 ? null : (
            <div className="hand pick-row">
              {canPick.map((card) => (
                <PlayingCard
                  key={card.id}
                  card={card}
                  selected={fromTable.some((other) => other.id === card.id)}
                  onSelect={() => pickFromTable(card)}
                />
              ))}
            </div>
          )}
          <div className="action-row">
            {choices.map((choice) => (
              <button key={choice.label} type="button" className="button" onClick={choice.run}>{choice.label}</button>
            ))}
            {picking !== null && fromTable.length === 0 && choices.length === 0 ? (
              <button type="button" className="button" disabled={pickedOptions.length === 0} onClick={() => choose(pickedOptions)}>
                {pickedLabel}
              </button>
            ) : null}
            {canDraw && !isBusy ? (
              <>
                {isLaying ? layButton : null}
                <button type="button" className={isLaying ? "button is-quiet" : "button"} onClick={() => draw("drawStock")}>Van de stapel</button>
                {isLaying ? null : (
                  <button type="button" className="button is-quiet" disabled={state.hasBought || top === undefined} onClick={() => draw("buyDiscard")}>Kopen</button>
                )}
              </>
            ) : null}
            {(canPlay && choices.length === 0 && picking === null) || (canDraw && pending !== null) ? (
              <>
                {layButton}
                {pending === null && fromTable.length === 0 ? (
                  <button type="button" className="button" disabled={single === null} onClick={() => single && discard(single)}>Weggooien</button>
                ) : null}
              </>
            ) : null}
            {isBusy || fromTable.length > 0 || (canDraw && isLaying)
              ? <button type="button" className="button is-quiet" onClick={clear}>Terug</button>
              : <button type="button" className="button is-quiet is-tip" disabled={!myTurn} onClick={tip}>Tip</button>}
          </div>
        </footer>
      )}
    </div>
  );
}
