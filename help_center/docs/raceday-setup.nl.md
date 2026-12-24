# Racedag Instellen

Het scherm **Racedag Instellen** is het startpunt voor alle races in Race Coordinator 2. U stelt hier het deelnemersveld samen, kiest losse races of meerdelige evenementen en seizoenen, laadt of herstelt opgeslagen races, beheert updates of serververbinding en start officiële of demoraces.

## Overzicht {: #overview }

Het scherm is opgedeeld in drie gebieden:

- **Deelnemerspool (Linkerpaneel)**: Verdeeld in **Beschikbare Coureurs** (alle beschikbare coureurs in uw database) en **Deelnemende Coureurs** (de actieve coureurs en hun startvolgorde).
- **Raceconfiguratie & Bediening (Rechterpaneel)**: Snelstartkaarten voor recente races, race- en seizoensselectie, configuratieoverzichten en startknoppen.
- **Bovenste Menubalk**: Vijf menu's (Start, Race voorbereiden, Aanpassen, Instellingen en Help) geven snel toegang tot opgeslagen races, alle editors en de applicatie-instellingen.

## Beschikbare Coureurs {: #available-drivers }

- **Coureurs Toevoegen**: Sleep een coureur of team naar **Deelnemende Coureurs**, of dubbelklik om onderaan toe te voegen.
- **Zoeken & Sneltoetsen**: Filter realtime op naam of bijnaam. Gebruik **Omhoog/Omlaag** om te navigeren, **Enter** om het actieve resultaat toe te voegen, **Shift+Enter** (of **Ctrl+Enter**) voor **alle** gefilterde resultaten, of **Esc** om de zoekopdracht te wissen.
- **Label-filters**: Filter via het meervoudige selectiemenu op gekleurde labels. Bij meerdere labels verschijnt de knop **Alle / Elke** (en een wisknop).
- **Coureur- & Teambeheer**: De knoppen **Teams** en **Coureurs** tonen het totaal aantal in de database en openen de beheerders. **Cmd/Ctrl+Klik** (of **Cmd/Ctrl+E** bij selectie) opent direct de editor.
- **Startlijstvalidatie**: Coureurs kunnen niet dubbel worden toegevoegd. Bij selectie van een **team** worden de losse teamleden verborgen bij beschikbare coureurs (en omgekeerd).

## Deelnemende Coureurs {: #racing-drivers }

- **Startvolgorde (Seeding)**: De volgorde van boven naar beneden bepaalt de heat-opstelling. Sleep rijen om te herschikken.
- **Coureurs Verwijderen**: Dubbelklik op een deelnemer of sleep deze terug naar **Beschikbare Coureurs**.
- **Actiewerkbalk**:
    - **Volledige Startlijst Bekijken (`visibility`)**: Toont een overzicht van de complete line-up.
    - **Alles Toevoegen (`+`)**: Voegt alle toegestane beschikbare coureurs/teams toe.
    - **Alles Verwijderen (`-`)**: Maakt de complete startlijst leeg.
    - **Willekeurig (`shuffle`)**: Schudt de startvolgorde willekeurig door elkaar.
    - **Sorteren op Ranglijst (`leaderboard`)**: Sorteert op live **ELO-score** (hoogste eerst; ongerankt achteraan). Alleen echte races tellen mee; actief vanaf twee deelnemers met ranking.
- **Zoeken & Label-filter in Startlijst**: Filter actieve deelnemers op naam of labels (**Alle / Elke**). **Enter** verwijdert één treffer, **Shift+Enter** verwijdert alle treffers, **Esc** wist de zoekbalk en **Cmd/Ctrl+Klik** / **Cmd/Ctrl+E** bewerkt direct.
- **Slotcars & Auto's per Baanvak**: Als de [slotcardatabase](car-editor.md) auto's bevat, toont elke deelnemer een autoknop (`directions_car`) om de auto te kiezen (of per teamlid). Met **Auto's blijven in hun baan** aan kiest u onderaan één auto per baanvak. Zie [Slotcars in een race](car-editor.md#car-in-race) en [Auto's blijven in hun baan](car-editor.md#cars-in-lanes).

## Race- en Seizoensselectie {: #race-and-season-selection }

Kies het gewenste wedstrijdformaat:

- **Raceselector**: Kies uit losse races of meerdelige evenementen. Klik om de lijst te openen en begin direct te typen om races en evenementen op naam te filteren, gebruik de pijltjestoetsen Omhoog/Omlaag en Enter om te selecteren, of druk op Esc om te sluiten. Elk formaat bepaalt heat-rotaties, puntentelling en finishregels.
- **Seizoensselector**: Koppel de race aan een kampioenschap of kies **Geen** voor een losse race.
- **Configuratie- & Standenoverzicht**: Toont details over puntentelling, brandstof, handsfree-modus, baan en thema, of de actuele tussenstand.
- **ELO-ranglijst**: zonder geselecteerd seizoen toont de kaart de [ELO-ranglijst](elo-rankings.md) van alle echte races: positie, score, races en overwinningen, met **PROV** bij een voorlopige score. Demoraces tellen nooit mee. De kompasknop opent ELO Explorer.
- **Prognoses**: schakel in de lay-outs Stappen, Startgrid en Kaarten naar het tabblad **Prognoses** om pre-race Monte-Carlo-voorspellingen (verwachte eindpositie, winstkans, podiumkans en verwachte ronden of tijd) te bekijken voor de geselecteerde race en opstelling. Net als de ELO-ranglijst op de racedag-instelling gebruiken prognoses alleen echte racegeschiedenis en worden demo-races uitgesloten.
- **Geselecteerde race bewerken**: Klik op het potloodicoon om instellingen in de Race Editor aan te passen.

## Snelstart Races {: #quick-start-races }

Boven de selector tonen twee **Snelstartkaarten** de twee laatst verreden races voor directe selectie met één klik.

## Race Starten {: #starting-a-race }

- **Race Starten**: Start de officiële race met actieve baanhardware (Arduino, Trackmate, Phidget of DS).
- **Demorace**: Simuleert een race zonder sensoren (stel simulatie in bij **Opties → Demo-configuratie**).
- **Deelnemen / Race Beëindigen**: Als er al een race loopt op de server, vervangen deze knoppen Start en Demo (met bevestigingsdialoog).

## Opgeslagen Races, Auto-Save & Geschiedenis {: #saved-races }

- **Auto-Save Herstel**: Na onverwacht afsluiten tijdens een actieve race vraagt Racedag Instellen bij opstarten of de **auto-saved race** geladen moet worden (verdwijnt na normaal einde).
- **Race Laden (`Bestand → Race laden`)**: Toont opgeslagen bestanden met **Demo**- en **Beschadigd**-badges; ondersteunt **Hernoemen** (`edit`), **Verwijderen** (`delete`) en **Laden**.
- **Racegeschiedenis (`Bestand → Racegeschiedenis`)**: Bekijkt opgeslagen uitslagen van voltooide races.
- **Instellingen Ex-/Importeren (`Bestand`)**: Bewaart of herstelt clientvoorkeuren via `racecoordinator_settings.json`.

## Updates, Serververbinding & Toegang {: #updates-and-connection }

- **Opstartscherm & Verbinding Verbroken**: Toont versies en een **Server**-knop bij verbinden of verbindingsverlies.
- **Server & Regisseurswachtwoord (`Opties → Server`)**: Wijzig IP/Poort of voer het **Regisseurswachtwoord** in om beheer- en startrechten vrij te geven wanneer authenticatie actief is.
- **Software-updates & Kanalen (`Opties → Controleren op updates`)**: Wissel tussen **Alpha**, **Beta** en **Officieel** of controleer handmatig. De bovenbalk biedt **Nu installeren**, **Later**, **Versie overslaan**, voortgang met **Opnieuw/Annuleren** en downgrade-bevestiging.

## Menubalk {: #menu-bar }

De bovenste menubalk groepeert alles naar wat u wilt doen. Het racescherm gebruikt dezelfde namen, dus wat u hier leert, werkt daar ook.

- **Start**: Een opgeslagen race hervatten, de Racehistorie of de ELO-verkenner openen, of de applicatie afsluiten.
- **Race voorbereiden**: Alles wat in een race gaat: Coureurs, Teams, Slotcars, Banen, Race, Evenementen en Seizoenen, plus Demorace instellen.
- **Aanpassen**: Hoe Race Coordinator 2 eruitziet: de Lay-outeditor, de Thema-editor, UI Aanpassen en de Assets-bibliotheek.
- **Instellingen**: Taal, Server, Databases, software-updates, Instellingen exporteren en Instellingen importeren (een back-up van uw instellingen als JSON), en de Logniveaus van client en server.
- **Help**: Het Helpcentrum of het venster Over openen.
