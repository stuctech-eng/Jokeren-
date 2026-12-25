# Architectuur

Volgorde: Engine, Module, Service, Feature, UI.

- src/engine: spelregels
- src/modules: vragen maken en nakijken, teksten bij kaarten, sorteren
- src/modules/advice: rekenkern voor strategie-advies. tally.ts is een snelle telversie van de regels en wordt in de tests vergeleken met de engine
- src/modules/computer: computerspeler, ook gebruikt in de simulatietest
- src/modules/computer/freeMoves.ts: zoekt zetten na het uitkomen, ook schuiven
- src/modules/computer/levels.ts: instellingen en gemeten sterkte per niveau. Wijzig je een niveau, meet dan de winst opnieuw en pas strength aan
- src/modules/progress: niveau en score van de speler (Elo, met het aantal tegenstanders)
- src/modules/table: gekozen kaarten omzetten in zetten, tips en teksten tijdens een potje
- src/services: meldingen (diagnostics), offline gebruik, navigatie, potje en niveau bewaren
- src/features: schermen
- src/ui: bouwstenen zoals een speelkaart

Elke vraag komt uit een startgetal. Dat staat in het controlescherm, zodat een vraag precies na te maken is. De engine bepaalt altijd het goede antwoord.

## Engine

De engine staat in src/engine, heeft geen afhankelijkheden en weet niets van schermen of opslag.

- cards.ts: kaarten, schudden, strafpunten
- melds.ts: sets en rijtjes, aanleggen, joker ruilen
- assignments.ts: de 7 opdrachten
- finder.ts: zoekt combinaties en manieren om uit te komen
- game.ts: spelstand, zetten, punten en geld (in centen)
- result.ts: gelukt of geweigerd met reden
- index.ts: ingang voor de rest van de app

## Afspraken

- applyAction is de enige ingang voor zetten. Een geweigerde zet verandert niets en geeft een Nederlandse reden die de UI direct kan tonen.
- De spelstand wordt nooit aangepast, er komt steeds een nieuwe stand.
- Toeval komt altijd van buiten (Random), zodat een oefening exact te herhalen is.
- Joker ruilen en opnieuw gebruiken is een zet, zodat een geruilde joker nooit in de hand blijft.
- Uitkomen en daarna verder neerleggen zijn gescheiden: cameOut in GameState is waar in de beurt dat iemand uitkomt.
- Schuiven is 1 zet (shift), zodat een kaart van tafel nooit in een hand blijft.
- GameState bevat alle handen. Een UI mag de handen van tegenstanders niet tonen.
