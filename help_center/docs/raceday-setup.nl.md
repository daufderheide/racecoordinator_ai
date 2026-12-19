# Racedag Instellen

Het scherm **Racedag Instellen** is het startpunt voor alle race-evenementen in Race Coordinator AI. Hier configureert u deelnemers, kiest u raceformaten en seizoenen, controleert u heat-rotaties en start u officiële of demonstratieraces.

## Overzicht {: #overview }

Het scherm is opgedeeld in twee hoofdpanelen:

- **Deelnemerspool (Linkerpaneel)**: Verdeeld in **Beschikbare Coureurs** (alle beschikbare coureurs in uw database) en **Deelnemende Coureurs** (de actieve coureurs en hun startvolgorde).
- **Raceconfiguratie & Bediening (Rechterpaneel)**: Snelstartkaarten voor recente races, race- en seizoensselectie, configuratieoverzichten en startknoppen.
- **Bovenste Menubalk**: Vijf menu's (Start, Race voorbereiden, Aanpassen, Instellingen en Help) geven snel toegang tot opgeslagen races, alle editors en de applicatie-instellingen.

## Beschikbare Coureurs {: #available-drivers }

Het gedeelte **Beschikbare Coureurs** toont alle startklare coureurs en teams in uw database:

- **Coureurs toevoegen**: Sleep een coureur naar de lijst met deelnemers of dubbelklik op de naam om deze onderaan toe te voegen.
- **Zoeken & Filteren**: Filter in realtime op naam of bijnaam. Gebruik de pijltjestoetsen en druk op Enter om toe te voegen.
- **Label-filters**: Filter coureurs op basis van gekleurde labels.
- **Coureur- & Teambeheer**: Klik op **Teams** of **Coureurs** om de beheerders te openen. U kunt ook **Cmd/Ctrl+Klikken** op een coureur of team (of op **Cmd/Ctrl+E** drukken als er een is geselecteerd) om deze direct in de bewerkingsmodus te openen.
- **Startlijstvalidatie**: Geselecteerde coureurs kunnen niet dubbel worden toegevoegd. Als een team meerijdt, worden de afzonderlijke leden verborgen.

## Deelnemende Coureurs {: #racing-drivers }

Het gedeelte **Deelnemende Coureurs** toont de geselecteerde deelnemers voor de sessie:

- **Startvolgorde (Seeding)**: De volgorde bepaalt de startopstelling in heat-rotaties. Sleep coureurs om posities aan te passen.
- **Coureurs verwijderen**: Dubbelklik op een coureur of sleep deze uit de lijst om te verwijderen.
- **Actiewerkbalk**:
    - **Volledige startlijst bekijken**: Toont alle coureurs en teams in de database.
    - **Alles toevoegen (+)**: Voegt alle beschikbare coureurs toe met één klik.
    - **Alles verwijderen (-)**: Maakt de deelnemerslijst leeg.
    - **Willekeurig (Shuffle)**: Schudt de startposities willekeurig door elkaar.
    - **Sorteren op ranglijst**: sorteert de coureurs op hun ELO-score, de hoogste eerst, zodat de best gewaardeerde coureur als eerste start. Coureurs en teams zonder score komen achteraan, in hun huidige volgorde. Alleen echte races tellen, nooit demoraces. De knop staat uit zolang er geen scores en geen twee deelnemers zijn.
- **Deelnemers doorzoeken**: Zoek in de startlijst, druk op **Enter** om te verwijderen of gebruik **Cmd/Ctrl+Klik** (of **Cmd/Ctrl+E** op een geselecteerde deelnemer) om direct te bewerken.
- **Slotcars**: als de [slotcardatabase](car-editor.md) auto's bevat, toont elke deelnemer een auto-icoon: klik erop om de auto te kiezen waarmee hij rijdt (een team heeft één auto of één per coureur). De keuze wordt onthouden voor de volgende keer. Met **Auto's blijven in hun baan** aan kies je in plaats daarvan één auto per baan. Zie [Slotcars in een race](car-editor.md#car-in-race) en [Auto's blijven in hun baan](car-editor.md#cars-in-lanes).

## Race- en Seizoensselectie {: #race-and-season-selection }

Kies het gewenste wedstrijdformaat:

- **Raceselector**: Kies uit losse races of meerdelige evenementen. Klik om de lijst te openen en begin direct te typen om races en evenementen op naam te filteren, gebruik de pijltjestoetsen Omhoog/Omlaag en Enter om te selecteren, of druk op Esc om te sluiten. Elk formaat bepaalt heat-rotaties, puntentelling en finishregels.
- **Seizoensselector**: Koppel de race aan een kampioenschap of kies **Geen** voor een losse race.
- **Configuratie- & Standenoverzicht**: Toont details over puntentelling, brandstof, handsfree-modus, baan en thema, of de actuele tussenstand.
- **ELO-ranglijst**: zonder geselecteerd seizoen toont de kaart de [ELO-ranglijst](elo-rankings.md) van alle echte races: positie, score, races en overwinningen, met **PROV** bij een voorlopige score. Demoraces tellen nooit mee. De kompasknop opent ELO Explorer.
- **Prognoses**: schakel in de lay-outs Stappen, Startgrid en Kaarten naar het tabblad **Prognoses** om pre-race Monte-Carlo-voorspellingen (verwachte eindpositie, winstkans, podiumkans en verwachte ronden of tijd) te bekijken voor de geselecteerde race en opstelling op basis van historisch baantempo. Als er nog geen echte racegeschiedenis voor een baan is, gebruiken prognoses automatisch voltooide demo-races (gemarkeerd met een **DEMO**-badge) en kunt u tussen echte en demo-gegevens schakelen zodra beide beschikbaar zijn.
- **Geselecteerde race bewerken**: Klik op het potloodicoon om instellingen in de Race Editor aan te passen.

## Snelstart Races {: #quick-start-races }

Boven de raceselector tonen twee grote **Snelstartkaarten** de meest recent verreden configuraties voor directe selectie.

## Race Starten {: #starting-a-race }

Als de startlijst en configuratie compleet zijn, gebruikt u de knoppen rechtsonder:

- **Race Starten**: Begint de officiële race met actieve baanhardware (zoals Arduino, Phidget, Trakmate).
- **Demorace**: Start een gesimuleerde race zonder sensoren om schermen en audio te testen.
- **Deelnemen / Beëindigen**: Schakel terug naar een actieve race of beëindig deze veilig.

## Menubalk {: #menu-bar }

De bovenste menubalk groepeert alles naar wat u wilt doen. Het racescherm gebruikt dezelfde namen, dus wat u hier leert, werkt daar ook.

- **Start**: Een opgeslagen race hervatten, de Racehistorie of de ELO-verkenner openen, of de applicatie afsluiten.
- **Race voorbereiden**: Alles wat in een race gaat: Coureurs, Teams, Slotcars, Banen, Raceformats, Evenementen en Seizoenen, plus Demorace instellen.
- **Aanpassen**: Hoe Race Coordinator eruitziet: de Lay-outeditor, de Thema-editor, UI Aanpassen en de Assets-bibliotheek.
- **Instellingen**: Taal, Server, Databases, software-updates, Instellingen exporteren en Instellingen importeren (een back-up van uw instellingen als JSON), en de Logniveaus van client en server.
- **Help**: Het Helpcentrum of het venster Over openen.
