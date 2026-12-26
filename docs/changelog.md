# Changelog

## 0.8.4 (26-12-2026)

- Aanleggen kan nu in beide volgordes: eerst je kaarten en dan de combinatie op tafel, of andersom
- Een combinatie op tafel is altijd te kiezen, ook met 3 kaarten; nog een keer tikken haalt de keuze weg
- Bij een gekozen combinatie met 4 of meer kaarten zie je meteen welke kaart je kunt pakken om te schuiven

## 0.8.3 (26-12-2026)

- Fout hersteld: twee of meer kaarten tegelijk aanleggen kan nu, bijvoorbeeld schoppen 6 en 7 bij schoppen 8-9-10. De app zoekt zelf de volgorde
- Tikken op een combinatie van 3 op tafel legt je gekozen kaarten aan; waar ze passen, staat een gouden rand
- Kun je aanleggen en ook een kaart pakken om te schuiven, dan vraagt de app wat je wilt
- Past het niet, dan zegt de app waarom, in plaats van alleen een grijze knop

## 0.8.2 (25-12-2026)

- Een potje spelen is duidelijker: je ziet in welk spel je zit en tegen wie, met de knop Verder spelen
- Nieuw potje heeft een eigen scherm: 1, 2 of 3 tegenstanders met hun namen, en een waarschuwing als je potje dan stopt
- Een nieuw potje beginnen kan ook tijdens het spelen, onder Stand
- Bij Stand staan de speelknoppen niet meer in beeld
- Bij je niveau staat hoeveel punten je nog nodig hebt voor het volgende

## 0.8.1 (25-12-2026)

- Neerleggen mag nu ook voor het pakken van de stapel: uitkomen, setjes, aanleggen, schuiven en de joker ruilen
- Leg je voor het pakken je hele hand neer, dan pak je 1 kaart, gooi je die weg en ben je uit
- Dubbel tikken na een zet kan niet meer per ongeluk kopen of pakken
- Spelregels: kopen mag alleen voor het pakken van de stapel (zo werkte de app al, nu staat het er duidelijk)

## 0.8.0 (25-12-2026)

Beurt volgens de eigen tafelregels:

- Kopen is een extra kaart; daarna pak je altijd nog van de stapel
- Bij het uitkomen leg je precies neer wat het spel vraagt; de rest mag vanaf je volgende beurt
- Nieuw: schuiven met kaarten van tafel, ook door de computerspelers en in de tips
- Een vastgelopen spel bestaat niet meer: door kopen kun je altijd weer genoeg kaarten krijgen, dus die regel is vervallen
- Niveaus opnieuw gemeten tegen niveau 5 (1 tegen 1, 3150 spellen): 15, 25, 35, 41 en 50 procent. Je houdt je niveau
- De tip over de joker is opnieuw gemeten en klopt nog: meteen uitkomen won in alle 12 metingen vaker dan wachten
- Koopadvies en oefeningen rekenen met de extra kaart
- Een bewaard potje gaat verder met de nieuwe regels
- Een net gepakte kaart heeft een klein gouden stipje in plaats van een geel vlak; het verdwijnt zodra je de kaart kiest
- 152 tests

## 0.7.0 (24-12-2026)

- 5 niveaus die zich na elk spel aanpassen, met score, balk en level up
- Gemeten winst per niveau tegen niveau 5 (1 tegen 1, 2800 spellen): 19, 29, 39, 42 en 49 procent
- Kaarten tellen, onthouden wat een ander koopt en potjes doorrekenen maakten de computer niet meetbaar sterker en zitten er daarom niet in
- 137 tests

## 0.6.3 (24-12-2026)

- De kaart die je pakt valt nu op: hij is geel en de naam staat onderaan
- Oorzaak van de klacht: een gepakte kaart schoof ongemerkt tussen de gesorteerde kaarten; er raakte geen kaart kwijt
- Dubbel tikken op Kopen kan niet meer per ongeluk een kaart weggooien
- Het controlescherm bewaart de laatste zetten van een potje

## 0.6.2 (24-12-2026)

- Nieuwe knop Aanleggen als je bent uitgekomen en 1 kaart hebt gekozen
- Een gekozen kaart blijft gekozen nadat je een kaart hebt gepakt
- Oorzaak van de klacht: voor het pakken zei de app Daar past deze kaart niet, terwijl je alleen eerst een kaart moest pakken. Dat staat er nu ook
- Spelregels: aanleggen mag ook bij de kaarten van anderen

## 0.6.1 (24-12-2026)

- Schermen beginnen lager en de bovenbalk blijft staan. Oorzaak: de iPhone maakt de bovenrand wazig tot onder de statusbalk, en de app hield alleen rekening met de statusbalk zelf

## 0.6.0 (24-12-2026)

- Nieuw: hele potjes tegen 1 tot 3 computerspelers, met tips en bewaren op het toestel
- Tip bij de spelregels: kun je uitkomen met je joker, wacht dan niet
- De simulatietest gebruikt nu dezelfde computerspeler als de app
- 130 tests

## 0.5.0 (24-12-2026)

- Nieuwe oefening: Is hij een stuiver waard?, kopen of van de stapel pakken met berekend advies
- 117 tests

## 0.4.1 (24-12-2026)

- Eerlijker oordeel bij Wat gooi je weg?: nieuw is Kan iets beter, voor een keuze die je kans niet kost maar wel punten
- Oorzaak: een keuze met gelijke of zelfs hogere kans werd Niet goed genoemd om een klein verschil in punten

## 0.4.0 (24-12-2026)

- Nieuwe oefening: Wat gooi je weg?, met berekend advies
- Startscherm verdeeld in De regels oefenen en Slimmer spelen
- Kansloze handen worden niet als vraag gebruikt
- 112 tests

## 0.3.1 (24-12-2026)

- Eigen app-icoon met de joker, ook in een versie voor ronde iconen

## 0.3.0 (24-12-2026)

- Startscherm met vier oefeningen en de 7 spellen
- Spelregels met kaartvoorbeelden
- Oefeningen: Mag dit?, Kun je uitkomen?, Kopen of niet?, Punten tellen
- Installeerbaar op het beginscherm en offline te gebruiken
- Controlescherm met fouten en toestelgegevens
- 96 tests

### Opgelost tijdens het bouwen

- Wisselen van scherm kon in nieuwe browsers vastlopen. Oorzaak: scrollTo geeft daar een waarde terug, die React als opruimfunctie zag.
- Offline bleef het scherm leeg. Oorzaak: de cache vergeleek ook de Vary-header en vond de bestanden niet.

## 0.2.0 (24-12-2026)

- Aas telt nu als 10 punten in plaats van 11
- Kopen kost een stuiver, die gaat in de pot
- De winnaar van een spel krijgt van elke verliezer een dubbeltje
- Na spel 7 gaat de pot naar de speler met de minste punten
- De simulatie controleert na elke zet of het geld klopt
- 83 tests

## 0.1.0 (22-12-2026)

- Spelregels vastgelegd in README.md
- Spelmotor toegevoegd in src/engine
- 80 tests, waaronder een simulatie van 60 volledige potjes
- Eenmalig 3000 potjes (21000 spellen) gesimuleerd zonder ongeldige zetten of verdwenen kaarten

### Gevonden tijdens het testen

- Een spel kan vastlopen. Oorzaak: alleen volle sets op tafel en iedereen heeft nog 1 of 2 kaarten, dus niemand kan nog aanleggen of een nieuwe combinatie maken. In de simulatie gebeurde dit in 101 van 21000 spellen, alleen in spel 1 en 2. De motor stopt het spel nu; hoe er dan geteld wordt is nog ONBEVESTIGD.
