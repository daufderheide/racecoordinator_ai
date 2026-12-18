# Racedag Instellen

Het scherm **Racedag Instellen** is het startpunt voor alle races in Race Coordinator AI. U stelt hier het deelnemersveld samen, kiest losse races of meerdelige evenementen en seizoenen, laadt of herstelt opgeslagen races, beheert updates of serververbinding en start officiële of demoraces.

## Overzicht {: #overview }

Het scherm is opgedeeld in drie gebieden:

- **Deelnemerspool (Linkerpaneel)**: Verdeeld in **Beschikbare Coureurs** (alle startklare coureurs en teams) en **Deelnemende Coureurs** (actieve deelnemers in startvolgorde).
- **Raceconfiguratie & Bediening (Rechterpaneel)**: Bevat twee **Snelstartkaarten**, doorzoekbare **Race/Evenement-** en **Seizoensselecties**, live-overzichten van instellingen, evenementprogramma, seizoensstand of ELO-ranking en de startknoppen (**Race Starten**, **Demorace**, **Dupliceren om te starten**, **Deelnemen / Beëindigen**).
- **Menubalk & Titelbalk**: Menu's **Bestand**, **Beheren**, **Opties** en **Help**, plus de knoppen voor **Rondleiding**, **AI-assistent**, **Helpcentrum** en **Probleem melden**.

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

- **Race- & Evenementselector**: Doorzoekbare lijst met losse races en meerdelige **Evenementen**. Typ direct om op naam te filteren, gebruik **Omhoog/Omlaag** + **Enter**, of **Esc** om te sluiten.
- **Evenementprogramma**: Bij een gekozen **Evenement** ziet u de **Auto-Advance** wachttijd en een overzichtstabel (**#**, **Racenaam**, **Finishmethode**, **Finishwaarde**, **Max. coureurs** / **Onbeperkt**), plus een waarschuwingsbalk als het aantal deelnemers een limiet overschrijdt.
- **Raceoverzicht & Bewerken**: Toont **Heat-ranking**, **Algehele ranking**, **Finishmethode**, **Finishwaarde**, **Heat-rotatie**, **Brandstofrace**, **Handsfree**, **Opwarmtijd**, **Lay-out** en **Baan**. Klik op het potlood (`edit`) voor de Race-editor.
- **Compatibiliteitsbadges & Dupliceren om te Starten**:
    - Badges voor **Alleen-lezen (`lock`)** of **Genegeerde instellingen (`warning_amber`)** wijzen op beperkingen met de huidige baan of database.
    - Kan een race niet direct starten, dan biedt **Dupliceren om te starten (`content_copy`)** een werkbare kopie aan.
- **Seizoen & ELO-ranglijst**: Koppel een **Seizoen** (met standentabel en bewerkknop) of kies **Geen** voor de [ELO-ranglijst](elo-rankings.md) over echte races (`PROV` = voorlopig) en het kompas naar **ELO Explorer**.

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

- **Bestand**: **Race laden**, **Racegeschiedenis**, **ELO Explorer**, **Instellingen ex-/importeren**, **Afsluiten** (`Cmd+Q` / `Alt+F4`).
- **Beheren**: Beheerders voor **Coureurs**, **Teams**, **Slotcars** (Voorvertoning), **Races**, **Evenementen**, **Seizoenen**, **Banen** (waarschuwt bij actieve race), **Lay-outs**, **Assets**, **Databases**.
- **Opties**: **Aangepaste UI**, **Server**, **Taal** (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`), **Updates / Kanaal**, **Demo-configuratie**.
- **Help**: **Logniveaus** (**Client**: `DEBUG`/`INFO`/`WARN`/`ERROR`; **Server**: `TRACE`/`DEBUG`/`INFO`/`WARN`/`ERROR`), **AI-assistent**, **Helpcentrum**, **Probleem melden**, **Over**.
