import { useState } from "react";
import { assignmentForRound, describeAssignment } from "../../engine";
import type { Card } from "../../engine";
import { cardName } from "../../modules/labels";
import { checkGoOut, createGoOut } from "../../modules/exercises";
import type { GoOutQuestion, GoOutResult } from "../../modules/exercises";
import { Screen } from "../../ui/Screen";
import { Feedback, gradeOf, Hand, NextButton, Score, Solution } from "./parts";
import { useExercise } from "./useExercise";

export function GoOutScreen({ round }: { round?: number }) {
  const exercise = useExercise<GoOutQuestion, GoOutResult>(
    round === undefined ? "Uitkomen" : "Uitkomen spel " + round,
    (random) => createGoOut(random, round)
  );
  const [selected, setSelected] = useState<readonly Card[]>([]);
  const { question, answer } = exercise;
  const isLast = assignmentForRound(question.round).kind === "all";

  const toggle = (card: Card) => {
    if (selected.some((other) => other.id === card.id)) {
      setSelected(selected.filter((other) => other.id !== card.id));
    } else {
      setSelected(isLast ? [card] : [...selected, card]);
    }
  };
  const submit = (cards: readonly Card[]) => {
    const result = checkGoOut(question, cards);
    exercise.submit(result, result.correct);
  };
  const next = () => {
    setSelected([]);
    exercise.next();
  };

  const laid = answer?.solution?.flatMap((meld) => meld.cards) ?? [];
  const leftover = isLast ? question.hand.find((card) => !laid.includes(card)) : undefined;

  return (
    <Screen
      title="Kun je uitkomen?"
      aside={<Score right={exercise.right} total={exercise.total} />}
      footer={answer === null ? (
        <>
          <button type="button" className="button" disabled={selected.length === 0} onClick={() => submit(selected)}>
            {isLast ? "Deze weggooien" : "Neerleggen"}
          </button>
          <button type="button" className="button is-quiet" onClick={() => submit([])}>Kan niet</button>
        </>
      ) : <NextButton onNext={next} />}
    >
      <p className="assignment">
        <span>Spel {question.round}</span> {describeAssignment(assignmentForRound(question.round))}
      </p>
      <p>
        {isLast
          ? "Tik op de kaart die je weggooit. De andere 13 moeten allemaal passen."
          : "Tik precies de kaarten aan die het spel vraagt, niet meer."}
      </p>
      <Hand cards={question.hand} selected={selected} onToggle={answer === null ? toggle : undefined} />
      {answer === null ? null : (
        <Feedback grade={gradeOf(answer.correct)}>
          <p>{answer.message}</p>
          {answer.correct || answer.solution === null ? null : (
            <p>
              Zo kan het wel{leftover === undefined ? ":" : ". Gooi " + cardName(leftover) + " weg:"}
            </p>
          )}
          {answer.solution === null ? null : <Solution melds={answer.solution} />}
        </Feedback>
      )}
    </Screen>
  );
}
