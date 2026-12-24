import { useState } from "react";
import { createSeededRandom } from "../../engine";
import type { Random } from "../../engine";
import { log } from "../../services/diagnostics";

interface Exercise<Question, Answer> {
  readonly question: Question;
  readonly answer: Answer | null;
  readonly right: number;
  readonly total: number;
  readonly submit: (answer: Answer, correct: boolean) => void;
  readonly next: () => void;
}

// Het startgetal staat in het controlescherm, zodat een vraag precies na te maken is.
export function useExercise<Question, Answer>(
  name: string,
  create: (random: Random) => Question
): Exercise<Question, Answer> {
  const make = (): Question => {
    const seed = Math.floor(Math.random() * 1000000);
    log("vraag", name + " " + seed);
    return create(createSeededRandom(seed));
  };
  const [question, setQuestion] = useState<Question>(make);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });

  return {
    question,
    answer,
    ...score,
    submit: (value, correct) => {
      if (answer !== null) return;
      setAnswer(value);
      setScore({ right: score.right + (correct ? 1 : 0), total: score.total + 1 });
    },
    next: () => {
      setQuestion(make());
      setAnswer(null);
      window.scrollTo(0, 0);
    }
  };
}
