import { createCountPoints } from "../../modules/exercises";
import type { CountPointsQuestion } from "../../modules/exercises";
import { PlayingCard } from "../../ui/PlayingCard";
import { Screen } from "../../ui/Screen";
import { Feedback, gradeOf, NextButton, Score } from "./parts";
import { useExercise } from "./useExercise";

export function CountPointsScreen() {
  const exercise = useExercise<CountPointsQuestion, number>("Punten", createCountPoints);
  const { question, answer } = exercise;
  return (
    <Screen
      title="Punten tellen"
      aside={<Score right={exercise.right} total={exercise.total} />}
      footer={answer === null
        ? question.options.map((option) => (
          <button key={option} type="button" className="button is-number" onClick={() => exercise.submit(option, option === question.answer)}>
            {option}
          </button>
        ))
        : <NextButton onNext={exercise.next} />}
    >
      <p>Een ander is uit. Deze kaarten heb jij nog. Hoeveel punten schrijf je op?</p>
      <div className="hand is-large">
        {question.hand.map((card, i) => (
          <PlayingCard key={card.id} card={card} note={answer === null ? undefined : String(question.points[i])} />
        ))}
      </div>
      {answer === null ? null : (
        <Feedback grade={gradeOf(answer === question.answer)}>
          <p>{question.points.join(" + ")} = {question.answer} punten.</p>
          {answer === question.answer ? null : <p>Jij koos {answer}.</p>}
        </Feedback>
      )}
    </Screen>
  );
}
