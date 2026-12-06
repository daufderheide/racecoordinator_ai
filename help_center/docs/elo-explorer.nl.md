# ELO-ranglijst Verkenner

Met de **ELO-verkenner** bekijk, controleer, simuleer en reset je ELO-ratings **buiten een actieve race om**. Open deze via **Racevoorbereiding → Bestand → ELO-verkenner**, vanuit het venster **ELO-ranglijst**, of rechtstreeks vanuit **Seizoenseditor**, **Seizoensresultaten**, **Coureureditor** en **Race-editor**.

---

## Bereik & Filters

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

## Club ELO-sync (Offline USB & Cloud Hub)

Standaard draait ELO-verkenner in **Enkele-PC-modus**. Wedstrijdleiders kunnen optioneel **Club Sync** inschakelen via de balk bovenin om standen tussen meerdere clubbanen te delen:

- **Automatische `(Naam, Bijnaam)`-koppeling**: Exacte combinaties koppelen automatisch; deelconflicten worden gemeld in het Sync-venster.
- **Offline USB-pakket (`.rcelo.json`)**: Exporteer races naar USB, importeer pakketten van andere baan-PC's of stuur via een online PC een USB-bestand door naar de Cloud Hub.
- **Automatische Cloud / GitHub Hub**: Stel Club-ID, baannaam, sleutel en Hub-URL in voor automatische synchronisatie met lokale wachtrij wanneer u offline bent.

---

## Community-ranglijst {: #community-rankings }

Toon de ranglijst van je club op de website **Race Coordinator AI Driver Rankings**, naast andere clubs. Open het sync-venster met **Club Sync** en gebruik de kaart **RC AI community-ranglijst** bovenaan:

- Zet **Onze ranglijst delen met de community** aan, vul de **Clubnaam** in (en eventueel een plaats) en klik op **Opslaan**. De club registreert zichzelf; geen account of instellingen nodig.
- De website toont de ratings **precies zoals de ELO Explorer**: daar wordt niets herberekend. Coureurs staan er met hun bijnaam.
- De app verstuurt de ranglijst bij het starten en na elke race. **Nu versturen** stuurt hem meteen, en **Website openen** opent de pagina van je club.
- Zet het uit om te stoppen met versturen. Zolang de website nog niet online is, toont de kaart **Binnenkort**.
