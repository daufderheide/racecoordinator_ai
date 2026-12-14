# ELO-ranglijst Verkenner

Met de **ELO-verkenner** bekijk, controleer, simuleer en reset je ELO-ratings **buiten een actieve race om**. Open deze via **Racevoorbereiding → Bestand → ELO-verkenner**, vanuit het venster **ELO-ranglijst**, of rechtstreeks vanuit **Seizoenseditor**, **Seizoensresultaten**, **Coureureditor** en **Race-editor**.

---

## Bereik & Filters

Het bereik en de filters staan in de linkerkolom, onder **Filters**. Daaronder toont de lijst **Gerangschikte coureurs** elke gerangschikte coureur en elk team; klik erop om het **Coureuroverzicht** te openen. De vier weergaven zijn tabbladen aan de rechterkant, en elke weergave toont de resultaten in kaarten die open en dicht klappen. Met de knop **«** bovenaan de linkerkolom klap je die in tot een smalle strook; **»** haalt hem terug.

- **Algemeen**: Totale historische ranglijst over alle getelde races.
- **Per Race**: Onafhankelijke ELO-reeks alleen voor verreden sessies van één raceconfiguratie.
- **Seizoen**: ELO berekend binnen de races van een opgeslagen seizoen.
- **Echt / Demo & Filters**: Houdt echte en demoraces gescheiden, met filters voor Coureurs/Teams, activiteit en zoekveld.

---

## Vier Analyseweergaven

1. **Ranglijst & Grafiek**: Sorteerbare tabel, CSV-export en **ELO over tijd**-grafiek (klik op een coureur voor detailweergave of op een grafiekpunt voor het race-audit).
2. **Coureuroverzicht**: Hoogste/laagste rating, grootste stijging/daling, werkelijke vs. verwachte duels, vergelijkingsgrafiek, raceregister en **Onderlinge Balans**.
3. **Race per Race**: Volledig auditlogboek van alle races inclusief uitgesloten of voor-reset races, plus schakelaar om races uit te sluiten.
4. **Wat-als Simulator**: Test elke denkbare startopstelling op winkansen en ELO-puntenwinst/-verlies.

---

## Niet-destructieve Reset & Regels

- **ELO resetten** *(Wedstrijdleider)*: Stelt een startdatum in zonder racehistorie of records te verwijderen, en kan altijd worden hersteld via **Herstellen**.
- **ELO-regels**: Test alternatieve instellingen voor K-factor, startrating, voorlopige races en team-/groepsregels of sla nieuwe standaarden op.

---

## Club ELO-sync (Offline USB & Cloud Hub) {: #community-rankings }

Standaard draait ELO-verkenner in **Enkele-PC-modus**. Wedstrijdleiders kunnen optioneel **Club Sync** inschakelen via de balk bovenin om standen tussen meerdere clubbanen te delen of online te publiceren:

- **Clubidentiteit**: Vul je **Clubnaam** (verplicht) en optioneel een **Locatie** in.
- **Coureurs herkend aan hun ID**: Elke coureur heeft een globale ID die met de sync meereist. Een hernoemde coureur houdt zo één rating, en twee verschillende coureurs met dezelfde naam worden nooit per ongeluk samengevoegd. Coureurs worden nooit alleen op hun naam samengevoegd: een director beantwoordt de vraag 'Dezelfde persoon?', of koppelt ze door de **Club Sync-ID** van de coureur in de [Coureureditor](driver-editor.nl.md#club-sync-id) te plakken.
- **Vragen 'Dezelfde persoon?'**: Als de Naam, de Bijnaam of allebei overeenkomen met een coureur van een andere pc, vraagt het Sync-venster of het dezelfde persoon is. Klik **Dezelfde persoon** of **Verschillende personen**; het antwoord gaat met de volgende sync of het volgende USB-bestand naar alle pc's van de club. De sync-knop laat zien hoeveel er wachten ('2 te controleren'), en in de lijst **Gekoppelde coureurs** kun je een paar **ontkoppelen**.
- **Racegegevens voor de website**: Elke gesyncte race bevat ook hoe hij verreden is (op tijd of ronden, heats), de baan en de lengte van de banen, de totalen van elke coureur (ronden, snelste, gemiddelde en mediane ronde, constantheid, rondes aan kop, ronden en snelste ronde per baan, punten, valse starts, reactietijd) en de auto waarmee gereden is (naam, merk, klasse, schaal, motor; geen foto's of notities). Vink **Ook elke rondetijd delen op de website van de club** aan om ook elke rondetijd te sturen; standaard staat het uit. Rondetijden zijn alleen voor de website: andere pc's downloaden ze nooit.
- **Offline USB-pakket (`.rcelo.json`)**: Exporteer races naar USB, importeer pakketten van andere baan-PC's of stuur via een online PC een USB-bestand door naar de Cloud Hub.
- **Automatische Cloud / GitHub Hub**: Schakel **Cloud Hub** in om voltooide races automatisch te synchroniseren en je ranglijst online te publiceren (weergegeven op bijnaam, precies zoals ELO-verkenner ze berekent):
  - **Officiële RC AI Hub**: Laat **Cloud Hub-URL** en **Toegangssleutel** op de eerste PC leeg om automatisch te registreren en een sleutel te ontvangen (deel deze met andere club-PC's of klik op **Website openen**).
  - **Eigen Hub**: Vul je eigen Cloudflare Worker **Cloud Hub-URL** (`cloud/elo-sync-hub/`) en **Toegangssleutel** in om met je eigen GitHub-repository te synchroniseren.

Zie [Ranglijstwebsite](elo-website.md) voor wat de website toont, wat je club deelt en hoe je een eigen hub draait.
