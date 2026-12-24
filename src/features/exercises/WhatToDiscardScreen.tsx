import { useState } from "react";
import { assignmentForRound, describeAssignment } from "../../engine";
import type { Card } from "../../engine";
import { checkWhatToDiscard, createWhatToDiscard } from "../../modules/exercises";
import type { WhatToDiscardQuestion, WhatToDiscardResult } from "../../modules/exercises";
import { cardName } from "../../modules/labels";
import { Screen } from "../../ui/Screen";
import { Feedback, Hand, NextButton, Outlooks, Score } from "./parts";
import { useExercise } from "./useExercise";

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
          {answer.alsoGood.length === 0 ? null : <p>Ook goed: {answer.alsoGood.join(", ")}.</p>}
          <Outlooks
            rows={[
              { label: "Jouw keuze: " + cardName(answer.chosen.card), ...answer.chosen },
              ...(answer.chosen === question.advice.best
                ? []
                : [{ label: "Beste keuze: " + cardName(question.advice.best.card), ...question.advice.best }])
            ]}
          />
        </Feedback>
      )}
    </Screen>
  );
}
