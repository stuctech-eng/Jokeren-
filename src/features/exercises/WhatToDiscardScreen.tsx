import { useState } from "react";
import { assignmentForRound, describeAssignment } from "../../engine";
import type { Card } from "../../engine";
import { TURNS_AHEAD } from "../../modules/advice/discardAdvice";
import type { DiscardOption } from "../../modules/advice/discardAdvice";
import { checkWhatToDiscard, createWhatToDiscard } from "../../modules/exercises";
import type { WhatToDiscardQuestion, WhatToDiscardResult } from "../../modules/exercises";
import { cardName } from "../../modules/labels";
import { PlayingCard } from "../../ui/PlayingCard";
import { Screen } from "../../ui/Screen";
import { Feedback, Hand, NextButton, Score } from "./parts";
import { useExercise } from "./useExercise";

function Comparison({ chosen, best }: { chosen: DiscardOption; best: DiscardOption }) {
  const rows = chosen === best
    ? [{ label: "Jouw keuze", option: chosen }]
    : [{ label: "Jouw keuze", option: chosen }, { label: "Beste keuze", option: best }];
  return (
    <ul className="comparison">
      {rows.map(({ label, option }) => (
        <li key={label}>
          <PlayingCard card={option.card} />
          <div>
            <strong>{label}: {cardName(option.card)}</strong>
            <p>Kans om uit te komen: {Math.round(option.chance * 100)}%</p>
            <p>Punten in je hand: {Math.round(option.points)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function WhatToDiscardScreen() {
  const exercise = useExercise<WhatToDiscardQuestion, WhatToDiscardResult>("Weggooien", createWhatToDiscard);
  const [selected, setSelected] = useState<Card | null>(null);
  const { question, answer } = exercise;
  const submit = () => {
    if (selected === null) return;
    const result = checkWhatToDiscard(question, selected);
    exercise.submit(result, result.grade === "right");
  };
  const next = () => {
    setSelected(null);
    exercise.next();
  };
  return (
    <Screen
      title="Wat gooi je weg?"
      aside={<Score right={exercise.right} total={exercise.total} />}
      footer={answer === null
        ? <button type="button" className="button" disabled={selected === null} onClick={submit}>Weggooien</button>
        : <NextButton onNext={next} />}
    >
      <p className="assignment">
        <span>Spel {question.round}</span> {describeAssignment(assignmentForRound(question.round))}
      </p>
      <p>Je bent nog niet uit. Welke kaart kun je het beste missen?</p>
      <Hand
        cards={question.hand}
        selected={selected === null ? [] : [selected]}
        onToggle={answer === null ? setSelected : undefined}
      />
      {answer === null ? null : (
        <Feedback grade={answer.grade}>
          <p>{answer.message}</p>
          <p>Gemiddeld na {TURNS_AHEAD} beurten:</p>
          <Comparison chosen={answer.chosen} best={question.advice.best} />
          {answer.alsoGood.length === 0 ? null : <p>Ook goed: {answer.alsoGood.join(", ")}.</p>}
          <p className="small-print">
            Dit is een schatting. De app speelt je hand honderden keren verder en pakt steeds van de stapel. Je tegenstanders tellen niet mee.
          </p>
        </Feedback>
      )}
    </Screen>
  );
}
