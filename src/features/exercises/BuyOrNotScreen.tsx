import { assignmentForRound, describeAssignment } from "../../engine";
import { createBuyOrNot } from "../../modules/exercises";
import type { BuyOrNotQuestion } from "../../modules/exercises";
import { cardName } from "../../modules/labels";
import { PlayingCard } from "../../ui/PlayingCard";
import { Screen } from "../../ui/Screen";
import { Feedback, gradeOf, Hand, NextButton, Score, Solution } from "./parts";
import { useExercise } from "./useExercise";

export function BuyOrNotScreen() {
  const exercise = useExercise<BuyOrNotQuestion, boolean>("Kopen", createBuyOrNot);
  const { question, answer } = exercise;
  const helps = question.solution !== null;
  const name = cardName(question.offered);
  const choose = (value: boolean) => exercise.submit(value, value === helps);
  return (
    <Screen
      title="Kopen of niet?"
      aside={<Score right={exercise.right} total={exercise.total} />}
      footer={answer === null ? (
        <>
          <button type="button" className="button" onClick={() => choose(true)}>Ja, dan kom ik uit</button>
          <button type="button" className="button" onClick={() => choose(false)}>Nee, nog niet</button>
        </>
      ) : <NextButton onNext={exercise.next} />}
    >
      <p className="assignment">
        <span>Spel {question.round}</span> {describeAssignment(assignmentForRound(question.round))}
      </p>
      <div className="offer">
        <PlayingCard card={question.offered} />
        <p>Deze kaart ligt open en kost een stuiver. Kun je uitkomen als je hem koopt? Daarna pak je ook nog van de stapel.</p>
      </div>
      <h2>Jouw hand</h2>
      <Hand cards={question.hand} />
      {answer === null ? null : (
        <Feedback grade={gradeOf(answer === helps)}>
          <p>{helps ? "Met " + name + " kom je meteen uit." : "Met " + name + " kom je nog niet uit."}</p>
          {question.solution === null
            ? <p>Kopen mag wel, maar dan heb je ook 1 kaart meer in je hand.</p>
            : <Solution melds={question.solution} />}
        </Feedback>
      )}
    </Screen>
  );
}
