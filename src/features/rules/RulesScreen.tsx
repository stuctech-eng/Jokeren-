import { ASSIGNMENTS, describeAssignment } from "../../engine";
import { exampleCards } from "../../modules/examples";
import type { ExampleCard } from "../../modules/examples";
import { PlayingCard } from "../../ui/PlayingCard";
import { Screen } from "../../ui/Screen";

interface ExampleProps {
  readonly cards: readonly ExampleCard[];
  readonly allowed: boolean;
  readonly text: string;
}

function Example({ cards, allowed, text }: ExampleProps) {
  return (
    <div className="example">
      <div className="hand is-small">
        {exampleCards(cards).map((card) => <PlayingCard key={card.id} card={card} />)}
      </div>
      <p>
        <span className={"tag " + (allowed ? "is-right" : "is-wrong")}>{allowed ? "Mag" : "Mag niet"}</span> {text}
      </p>
    </div>
  );
}

export function RulesScreen() {
  return (
    <Screen title="Spelregels">
      <section className="rule">
        <h2>Beginnen</h2>
        <p>Je speelt met 2 tot 4 spelers, 2 spellen kaarten en 2 jokers. Iedereen krijgt 13 kaarten.</p>
      </section>

      <section className="rule">
        <h2>Je beurt</h2>
        <ol className="steps">
          <li>Kopen mag: de bovenste weggegooide kaart voor een stuiver, als extra kaart. Doe dat eerst, want na het pakken van de stapel mag het niet meer.</li>
          <li>Eten moet: pak altijd 1 kaart van de stapel, ook als je hebt gekocht.</li>
          <li>Gooi altijd 1 kaart weg, ook als je daarmee uit bent.</li>
        </ol>
        <p>Neerleggen mag voor en na het pakken van de stapel. Dat kies je zelf. Leg je voor het pakken je hele hand neer, dan pak je nog 1 kaart, gooi je die weg en ben je uit.</p>
      </section>

      <section className="rule">
        <h2>Uitkomen</h2>
        <p>Je speelt 7 spellen achter elkaar. Elk spel heeft een eigen opdracht om uit te komen.</p>
        <ol className="steps">
          {ASSIGNMENTS.map((assignment, i) => <li key={i}>{describeAssignment(assignment)}</li>)}
        </ol>
        <p>De eerste keer leg je precies neer wat het spel vraagt, niet meer. Heb je in spel 1 vier achten, dan leg je er 3 neer. De vierde mag je volgende beurt.</p>
        <p>In spel 7 leg je alles tegelijk neer en gooi je de laatste kaart weg.</p>
      </section>

      <section className="rule">
        <h2>Vanaf je volgende beurt</h2>
        <p>Nu mag je ook andere setjes en rijtjes neerleggen, aanleggen, schuiven en de joker ruilen.</p>
        <p>Aanleggen mag bij je eigen kaarten en bij die van anderen.</p>
      </section>

      <section className="rule">
        <h2>Schuiven</h2>
        <p>Je pakt kaarten van tafel en maakt daar met minstens 1 eigen kaart een nieuw setje of rijtje van. Alles gaat meteen op tafel, en wat blijft liggen moet kloppen.</p>
        <Example cards={[["schoppen", 7], ["schoppen", 8], ["schoppen", 9], ["schoppen", 10]]} allowed text="Je pakt schoppen 10 en legt hem neer met jouw harten 10 en ruiten 10. Schoppen 7, 8 en 9 blijven liggen." />
        <Example cards={[["harten", 5], ["schoppen", 5], ["ruiten", 5]]} allowed={false} text="Hier kun je niets uit pakken, want dan blijven er 2 kaarten over." />
      </section>

      <section className="rule">
        <h2>Dezelfde</h2>
        <p>3 of 4 kaarten met dezelfde waarde. Elke soort komt maar 1 keer voor.</p>
        <Example cards={[["harten", 8], ["schoppen", 8], ["ruiten", 8]]} allowed text="Drie verschillende achten." />
        <Example cards={[["harten", 8], ["harten", 8], ["schoppen", 8]]} allowed={false} text="Harten 8 zit er twee keer in." />
      </section>

      <section className="rule">
        <h2>Achter elkaar</h2>
        <p>Minstens 3 opvolgende kaarten van dezelfde soort. De aas is alleen hoog.</p>
        <Example cards={[["schoppen", 12], ["schoppen", 13], ["schoppen", 14]]} allowed text="De aas komt na de heer." />
        <Example cards={[["schoppen", 14], ["schoppen", 2], ["schoppen", 3]]} allowed={false} text="De aas komt niet voor de 2." />
      </section>

      <section className="rule">
        <h2>De joker</h2>
        <p>Een joker vervangt elke kaart. Heb je de echte kaart, dan mag je de joker van tafel ruilen. Je gebruikt hem dan meteen weer.</p>
        <Example cards={[["harten", 5], "joker", ["harten", 7]]} allowed text="De joker is hier harten 6." />
        <p><strong>Tip:</strong> kun je uitkomen met je joker, wacht dan niet. In onze proefpotjes was wachten gemiddeld nooit beter.</p>
      </section>

      <section className="rule">
        <h2>Punten en geld</h2>
        <p>Is er een winnaar, dan tellen de verliezers de kaarten die ze nog hebben. Dat wordt na elk spel opgeschreven.</p>
        <table className="points">
          <tbody>
            <tr><th scope="row">2 tot en met 10</th><td>de waarde van de kaart</td></tr>
            <tr><th scope="row">Boer, vrouw, heer, aas</th><td>10 punten</td></tr>
            <tr><th scope="row">Joker</th><td>25 punten</td></tr>
          </tbody>
        </table>
        <p>De winnaar van een spel krijgt van elke verliezer een dubbeltje. De stuivers van het kopen gaan in de pot.</p>
        <p>Na spel 7 worden alle punten opgeteld. Wie de minste punten heeft, wint de pot.</p>
      </section>
    </Screen>
  );
}
