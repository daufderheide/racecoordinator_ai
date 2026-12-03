# Seizoenseditor

Met de **Seizoenseditor** ontwerpt, beheert en controleert u kampioenschapsseizoenen. Een seizoen houdt over meerdere voltooide races en evenementen de tussenstand bij, kent kampioenschapspunten toe aan coureurs, past schrapresultaten toe en berekent live de ranglijst.

## Overzicht

De Seizoenseditor biedt een complete interface voor seizoensbeheer:

- **Seizoen Selecteren**: Deze vervolgkeuzelijst in de bovenste koptekst toont alle opgeslagen kampioenschappen en maakt snel wisselen en bladeren mogelijk.
- **Alleen-lezenmodus**: Standaard opent de editor in de alleen-lezenmodus om onbedoelde wijzigingen aan tussenstanden en races te voorkomen.
- **Bewerkingsmodus**: Door op het potloodpictogram (**Bewerken**) op de werkbalk te klikken, worden velden en acties voor het toevoegen of verwijderen van races ontgrendeld.
- **Continu automatisch opslaan**: Wijzigingen in naam, schrapresultaten en racekoppelingen worden automatisch op de achtergrond bewaard.
- **Bewerkingsmodus verlaten**: Klikken op het vinkje (**Bewerken Voltooien**) valideert het seizoen, slaat alles op en keert terug naar de alleen-lezenmodus.

---

## Werkbalkacties

De werkbalk bovenaan biedt essentiële functies:

- **Terug**: Keert terug naar het vorige scherm of de Racedag-configuratie.
- **Seizoen toevoegen (+)**: Maakt een nieuw seizoensjabloon met standaardwaarden en schakelt over naar de bewerkingsmodus.
- **Seizoen dupliceren**: Kloont het huidige seizoen onder een nieuwe unieke naam.
- **Bewerken / Voltooien**: Wisselt tussen alleen-lezenmodus en bewerkingsmodus (sneltoets: `Cmd/Ctrl+E`).
- **Seizoen verwijderen**: Verwijdert het geselecteerde kampioenschapsseizoen definitief na bevestiging.
- **Ongedaan maken / Opnieuw uitvoeren**: Maakt recente bewerkingen ongedaan of past ze opnieuw toe.
- **Help (?)**: Start de interactieve rondleiding langs alle onderdelen van de editor.

---

## Seizoensconfiguratie {: #season-configuration }

Het linkerpaneel configureert algemene kampioenschapsregels en puntinstellingen:

- **Seizoensnaam**: Een unieke kampioenschapsnaam die op scoreborden, rapporten en bij de Racedag-configuratie verschijnt.
- **Schrapresultaten (Drops)**: Het aantal slechtste races dat wordt afgetrokken van het puntentotaal van elke coureur om gemiste of tegenvallende races op te vangen.

---

## Seizoensinfo & Racebeheer {: #season-info-bar }

De balk boven het rechterpaneel toont statusgegevens en acties voor races:

- **Verreden Races**: Geeft het totale aantal voltooide races en evenementen in het seizoen weer.
- **Demoraces-badge**: Geeft aan of er oefen- of demoraces zijn opgenomen in het seizoen.
- **Race Toevoegen**: Klik in de bewerkingsmodus op **+ Race Toevoegen** om voltooide races uit uw racegeschiedenis aan het seizoen toe te voegen.

---

## Seizoensstand {: #season-standings }

Het tussenstandgedeelte berekent en toont de live kampioenschapsranglijst:

- **Rang en Podium**: Coureurs worden gesorteerd op totaal aantal punten; gouden, zilveren en bronzen medailles markeren de top drie.
- **Coureursnaam**: Volledige naam van elke deelnemende coureur.
- **Nettopunten**: De officiële puntentotaal voor de stand (brutopunten minus aftrek voor schrapresultaten).
- **Afgetrokken Punten**: De som van de afgetrokken punten op basis van de schrapresultaten.
- **Brutopunten**: Het totaal aantal behaalde punten in alle verreden races.
- **Verreden Races**: Het aantal races waaraan de coureur heeft deelgenomen.
- **ELO-rang**: De positie van de coureur uitsluitend op basis van de ELO-ratings uit de races die in dit seizoen zijn opgenomen.
- **Seizoen-ELO**: De ELO-rating van de coureur die uitsluitend wordt berekend op basis van de meegetelde races van dit seizoen (vanaf `1500.0`).

---

## Raceoverzichten {: #race-breakdowns }

Het overzichtsgedeelte biedt kaarten voor elke race die in het seizoen is opgenomen:

- **Uitklapbare Racekaarten**: Klik op een racekaart om de resultaten per coureur met positie- en bonuspunten te bekijken.
- **Races Verwijderen**: Klik in de bewerkingsmodus op het prullenbakpictogram (<span class="material-icons">delete</span>) om een race uit het seizoen te verwijderen.

---

## Racepakketten van andere computers opnemen (`.rcpack`) {: #race-package-ingestion }

Om resultaten van races op andere computers samen te voegen in uw kampioenschapsseizoen:

- **Voltooide races exporteren**: Open op de broncomputer het dialoogvenster **Racegeschiedenis** in de werkbalk en klik bij de voltooide race op **Pakket exporteren** (<span class="material-icons">file_download</span>). Hiermee maakt u een `.rcpack`-archief aan met geschiedenis, raceconfiguratie, rondetijden, berekende seizoenspunten en coureursprofielen.
- **Directe seizoensopname in één stap**: Open op de doelcomputer de Seizoenseditor, schakel over naar de bewerkingsmodus en klik op **+ Race toevoegen**. Klik in het dialoogvenster op **Racepakket importeren...** (<span class="material-icons">file_upload</span>) en selecteer het `.rcpack`-bestand.
- **Raceconfiguratie en coureurresolutie**: Een interactief dialoogvenster koppelt coureurs en lost eventuele raceconfiguratieconflicten op (**Automatisch hernoemen**, **Overschrijven** of **Bestaande gebruiken**).
- **Automatische integratie**: De raceconfiguratie, resultaten en punten worden in de lokale database opgeslagen en aan het seizoen toegevoegd, waarbij stand, schrapresultaten en tiebreakers direct opnieuw worden berekend.

