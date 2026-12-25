import { assignmentForRound, describeAssignment } from "../../engine";
import { checkWorthBuying, createWorthBuying } from "../../modules/exercises";
import type { WorthBuyingQuestion, WorthBuyingResult } from "../../modules/exercises";
import { cardName } from "../../modules/labels";
import { PlayingCard } from "../../ui/PlayingCard";
import { Screen } from "../../ui/Screen";
import { Feedback, Hand, NextButton, Outlooks, Score, gradeOf } from "./parts";
import { useExercise } from "./useExercise";

export function WorthBuyingScreen() {
  const exercise = useExercise<WorthBuyingQuestion, WorthBuyingResult>("Stuiver", createWorthBuying);
  const { question, answer } = exercise;
  const choose = (buys: boolean) => {
    const result = checkWorthBuying(question, buys);
    exercise.submit(result, result.correct);
  };
  return (
    <Screen
      title="Is hij een stuiver waard?"
      aside={<Score right={exercise.right} total={exercise.total} />}
      footer={answer === null ? (
        <>
          <button type="button" className="button" onClick={() => choose(true)}>Kopen</button>
          <button type="button" className="button" onClick={() => choose(false)}>Niet kopen</button>
        </>
      ) : <NextButton onNext={exercise.next} />}
    >
      <p className="assignment">
        <span>Spel {question.round}</span> {describeAssignment(assignmentForRound(question.round))}
      </p>
      <div className="offer">
        <PlayingCard card={question.offered} />
        <p>Koop je deze kaart erbij voor een stuiver? Van de stapel pakken moet je daarna altijd.</p>
      </div>
      <h2>Jouw hand</h2>
      <Hand cards={question.hand} />
      {answer === null ? null : (
        <Feedback grade={gradeOf(answer.correct)}>
          <p>{answer.message}</p>
          <Outlooks
            rows={[
              { label: "Kopen: " + cardName(question.offered), card: question.offered, ...question.advice.buy },
              { label: "Niet kopen", ...question.advice.stock }
            ]}
          />
        </Feedback>
      )}
    </Screen>
  );
}
