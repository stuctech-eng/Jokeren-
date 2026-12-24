import { createMayLay } from "../../modules/exercises";
import type { MayLayQuestion } from "../../modules/exercises";
import { PlayingCard } from "../../ui/PlayingCard";
import { Screen } from "../../ui/Screen";
import { Feedback, gradeOf, NextButton, Score } from "./parts";
import { useExercise } from "./useExercise";

export function MayLayScreen() {
  const exercise = useExercise<MayLayQuestion, boolean>("Mag dit", createMayLay);
  const { question, answer } = exercise;
  const choose = (value: boolean) => exercise.submit(value, value === question.allowed);
  return (
    <Screen
      title="Mag dit?"
      aside={<Score right={exercise.right} total={exercise.total} />}
      footer={answer === null ? (
        <>
          <button type="button" className="button" onClick={() => choose(true)}>Mag</button>
          <button type="button" className="button" onClick={() => choose(false)}>Mag niet</button>
        </>
      ) : <NextButton onNext={exercise.next} />}
    >
      <p>Mag je deze kaarten zo neerleggen?</p>
      <div className="hand is-large">
        {question.meld.cards.map((card) => <PlayingCard key={card.id} card={card} />)}
      </div>
      {answer === null ? null : (
        <Feedback grade={gradeOf(answer === question.allowed)}>
          <p>{question.allowed ? "Dit mag." : "Dit mag niet."} {question.explanation}</p>
        </Feedback>
      )}
    </Screen>
  );
}
