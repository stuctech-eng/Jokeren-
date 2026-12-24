# Joker-Meester

App om beter te leren jokeren, gebaseerd op de eigen tafelregels.

## Status

- Versie: 0.2.0
- Klaar: fase 1 (spelregels) en fase 2 (spelmotor met tests)
- Nog geen schermen, dus nog niet geschikt om op Vercel te zetten

## Spelregels

- 2 spellen van 52 kaarten plus 2 jokers, 2 tot 4 spelers, ieder 13 kaarten
- Beurt: pak 1 kaart van de stapel of koop voor een stuiver de bovenste weggegooide kaart, leg neer als het kan, gooi altijd 1 kaart weg
- Er zijn 7 spellen met elk een opdracht om uit te komen:
  1. 3 dezelfde
  2. 4 dezelfde
  3. 3 achter elkaar
  4. 4 achter elkaar
  5. 5 achter elkaar
  6. 6 achter elkaar
  7. Alles in een keer uit (13 neerleggen, de 14e weggooien)
- Dezelfde: altijd verschillende soorten, maximaal 4 kaarten
- Achter elkaar: in een soort, de aas is alleen hoog
- Na het uitkomen mag je andere setjes en rijtjes neerleggen en aanleggen
- Een joker vervangt elke kaart. Ruilen mag, daarna meteen opnieuw gebruiken
- Na elk spel tellen de verliezers hun kaarten: 2 t/m 10 naar waarde, boer/vrouw/heer/aas 10, joker 25
- De winnaar van een spel krijgt van elke verliezer een dubbeltje
- De stuivers van gekochte kaarten gaan in de pot
- Na spel 7 worden alle punten opgeteld; de minste punten wint de pot

## ONBEVESTIGD

Deze punten zijn nog niet besproken. Zo werkt de motor nu:

- Vastgelopen spel (niemand kan nog uit): het spel stopt, iedereen telt zijn eigen kaarten en niemand krijgt een dubbeltje
- Gelijke stand na spel 7: de pot wordt gedeeld
- Een gekochte kaart mag in dezelfde beurt weer worden weggegooid
- Een joker mag worden weggegooid
- 2 jokers in een combinatie mag, met minstens 1 gewone kaart
- Een joker ruilen mag pas als je zelf bent uitgekomen
- Meer kaarten dan de opdracht vraagt mag ook (bijvoorbeeld 4 achter elkaar in spel 3)
- In de beurt van uitkomen mag je meteen meer neerleggen en aanleggen
- Na het delen gaat 1 kaart open; de beginner schuift elk spel een plaats door
- Lege stapel: de weggegooide kaarten worden geschud, behalve de bovenste

## Controleren

    npm install
    npm run typecheck
    npm test
