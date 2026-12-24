import { ASSIGNMENTS, describeAssignment } from "../../engine";
import { ASSIGNMENT_EXAMPLES, exampleCards } from "../../modules/examples";
import { PATHS } from "../../services/router";
import { PlayingCard } from "../../ui/PlayingCard";

interface ExerciseLink {
  readonly href: string;
  readonly title: string;
  readonly text: string;
}

const EXERCISES: readonly ExerciseLink[] = [
  { href: PATHS.mayLay, title: "Mag dit?", text: "Mag je deze kaarten neerleggen?" },
  { href: PATHS.goOut, title: "Kun je uitkomen?", text: "Zoek de goede kaarten in je hand." },
  { href: PATHS.buyOrNot, title: "Kopen of niet?", text: "Kom je uit als je deze kaart koopt?" },
  { href: PATHS.countPoints, title: "Punten tellen", text: "Wat schrijf je op als je verliest?" }
];

const STRATEGY: readonly ExerciseLink[] = [
  { href: PATHS.whatToDiscard, title: "Wat gooi je weg?", text: "Kies de kaart die je het beste kunt missen." },
  { href: PATHS.worthBuying, title: "Is hij een stuiver waard?", text: "De open kaart kopen of van de stapel pakken?" }
];

function ExerciseList({ exercises }: { exercises: readonly ExerciseLink[] }) {
  return (
    <ul className="exercise-list">
      {exercises.map((exercise) => (
        <li key={exercise.href}>
          <a href={exercise.href}>
            <strong>{exercise.title}</strong>
            <span>{exercise.text}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function HomeScreen() {
  return (
    <div className="screen">
      <main className="content home">
        <header className="home-head">
          <h1>Joker-Meester</h1>
          <p>Beter leren jokeren, met jullie eigen tafelregels.</p>
        </header>

        <a className="button is-large" href={PATHS.play}>Een potje spelen</a>

        <section>
          <h2>De regels oefenen</h2>
          <ExerciseList exercises={EXERCISES} />
        </section>

        <section>
          <h2>Slimmer spelen</h2>
          <ExerciseList exercises={STRATEGY} />
        </section>

        <section>
          <h2>De 7 spellen</h2>
          <p>Tik op een spel om daarvoor het uitkomen te oefenen.</p>
          <ol className="round-list">
            {ASSIGNMENTS.map((assignment, i) => (
              <li key={i}>
                <a href={PATHS.goOut + "/" + (i + 1)}>
                  <span className="round-number">{i + 1}</span>
                  <span className="round-text">{describeAssignment(assignment)}</span>
                  <span className="mini-cards" aria-hidden="true">
                    {ASSIGNMENT_EXAMPLES[i] === undefined
                      ? null
                      : exampleCards(ASSIGNMENT_EXAMPLES[i]).map((card) => <PlayingCard key={card.id} card={card} />)}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </section>

        <a className="button is-quiet" href={PATHS.rules}>Spelregels lezen</a>
        <a className="version" href={PATHS.debug}>Versie {__APP_VERSION__} - controle</a>
      </main>
    </div>
  );
}
