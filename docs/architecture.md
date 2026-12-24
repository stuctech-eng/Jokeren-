# Architectuur

Volgorde: Engine, Module, Service, Feature, UI. Fase 2 bevat alleen de engine.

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
- isStuck herkent een spel dat niet meer kan eindigen.
- GameState bevat alle handen. Een UI mag de handen van tegenstanders niet tonen.
- De testspeler in tests/support/bot.ts is geen strategie-advies.
