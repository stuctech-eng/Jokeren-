# Joker-Meester

App om beter te leren jokeren, gebaseerd op de eigen tafelregels.

## Status

- Versie: 0.7.0
- Bezig: fase 5 (potjes tegen de computer), met 5 niveaus die zich aanpassen
- Klaar: fase 1 (spelregels), fase 2 (spelmotor), fase 3 (leren spelen) en fase 4 (slimmer spelen)
- React, Vite en TypeScript, als PWA; werkt ook offline
- Nog geen Firebase: de score van oefeningen telt per keer en wordt niet bewaard

## Een potje spelen

- Alle 7 spellen tegen 1 tot 3 computerspelers, met kopen, aanleggen, joker ruilen, punten, stuivers en de pot
- Kies kaarten en tik op Neerleggen; de app verdeelt ze zelf over setjes en rijtjes
- Aanleggen: kies 1 kaart en tik op Aanleggen, of op de combinatie op tafel; mag bij je eigen kaarten en bij die van anderen
- Joker ruilen: kies de echte kaart en tik op de combinatie met de joker
- Tip geeft advies voor de zet die je nu kunt doen
- Het potje wordt op het toestel bewaard (localStorage)
- 5 niveaus. Na elk spel schuift je score iets op; winnen van meer spelers telt zwaarder, een vastgelopen spel telt niet
- Score 345 betekent niveau 3, 45% op weg naar niveau 4. Je begint op niveau 3
- Hogere niveaus maken minder fouten; ze krijgen geen betere kaarten
- Computerspelers zien alleen hun eigen kaarten, de tafel en de open kaart

## Oefeningen

- Mag dit?: mag je deze kaarten neerleggen
- Kun je uitkomen?: zoek de goede kaarten, per spel of door elkaar
- Kopen of niet?: kom je meteen uit met de open kaart
- Punten tellen: wat schrijf je op als je verliest
- Wat gooi je weg?: kies de kaart die je het beste kunt missen
- Is hij een stuiver waard?: de open kaart kopen of van de stapel pakken

## Hoe het advies werkt

- Voor elke kaart speelt de app dezelfde 1000 reeksen van 5 beurten verder (500 bij spel 7)
- Eerst telt de kans om uit te komen, daarna het aantal punten dat overblijft
- Kost je keuze kans, dan is hij niet goed (marge: 3 op de 100, minder bij kleine kansen)
- Blijft je kans gelijk, dan wegen kans en punten samen: 1% kans telt als 1 punt. Tot 3 punten verschil is goed, daarboven kan het iets beter
- Een kaart die net zo duur is als de beste keuze en je kans niet kost, is ook goed
- Kopen is goed vanaf 15% meer kans om uit te komen, van de stapel pakken tot 5%; daartussen zijn beide goed
- Het blijft een schatting: alleen pakken van de stapel, zonder tegenstanders of kaarten op tafel

## Op Vercel zetten

- Project importeren; Vercel herkent Vite vanzelf (build: npm run build, map: dist)
- Geen instellingen of sleutels nodig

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
    npm run build

In de app: onderaan het startscherm staat Versie - controle, met fouten, startgetallen van vragen, de laatste zetten van een potje en toestelgegevens.
