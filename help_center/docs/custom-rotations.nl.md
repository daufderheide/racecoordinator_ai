# Aangepaste Rotatiesets

## Overzicht {: #overview }

Met de **Editor voor Aangepaste Rotatiesets** kunt u op maat gemaakte heatrotatieschema's voor uw baan ontwerpen, bewerken en organiseren. Waar Race Coordinator AI standaard algoritmische rotaties biedt—zoals **Round Robin**, **Europees Round Robin**, **Enkele Heat** en **Step Up Races**—bieden aangepaste rotatiesets wedstrijdleiders volledige handmatige controle, baan voor baan, over de planning van rijders, de volgorde van heats en de baantoewijzingen.

Een **Aangepast Rotatieset-Asset** vertegenwoordigt een verzameling (of set) van individuele rotatieconfiguraties die specifiek zijn afgestemd op het fysieke baanaantal van een circuit (zoals 2, 4, 6 of 8 banen). Binnen één enkel aangepast rotatieset-asset kunt u meerdere rotatiepatronen definiëren die zijn geoptimaliseerd voor verschillende aantallen deelnemers.

Aangepaste rotatiesets zijn ideaal voor:

- **Afwijkende Baanconfiguraties:** Banen met specifieke baankenmerken, handicapinstellingen of pitstraatvereisten.
- **Clubformaten en Huisregels:** Traditionele clubrotatieschema's waarbij specifieke rijderskoppels of baanvolgordes strikt moeten worden gehandhaafd.
- **Vaste Fasen- en Stintreeksen:** Speciale demonstratieraces, derby's of teamformaten waarbij algoritmische Round Robin-schema's niet overeenkomen met het wedstrijdreglement.

---

## Hoe Aangepaste Rotatiesets Werken {: #how-custom-rotations-work }

### Maximale Rijderscapaciteit per Rotatie {: #maximum-driver-capacity }

Een aangepast rotatieset-asset definieert niet slechts één enkel statisch schema; het bevat een **set van rotaties**, waarbij **elke rotatie een rotatie voor een maximaal aantal rijders** (`numDrivers`) specificeert.

Binnen elke rotatie:

- **Virtuele Rijders-Plaatsingsnummers:** Rijders worden aangeduid met plaatsingsnummers: `Rijder 1`, `Rijder 2`, ... tot en met `Rijder N` (waarbij `N` de maximale rijderscapaciteit van de rotatie is).
- **Baantoewijzingen:** Voor elke heat krijgt elke fysieke baan een specifiek virtueel plaatsingsnummer toegewezen (bijv. Baan 1: Rijder 1, Baan 2: Rijder 2), of blijft deze leeg/niet-toegewezen.
- **Deelnemersindeling:** Wanneer een race begint, worden de geregistreerde rijders toegewezen aan de plaatsingen 1 tot en met $M$ volgens hun kwalificatievolgorde (of willekeurige loting).

Een asset "4-Bans Club Sprint" kan bijvoorbeeld bevatten:

- Een **4-Rijders Rotatie:** Een schema van 4 heats waarin 4 rijders elk eenmaal op elk van de 4 banen rijden.
- Een **5-Rijders Rotatie:** Een schema van 5 heats waarbij 5 rijders roteren over de 4 banen, met in elke heat één rustende rijder.
- Een **6-Rijders Rotatie:** Een schema van 6 heats dat een evenwichtige baantijd garandeert.
- Een **8-Rijders Rotatie:** Een schema van 8 heats voor grotere deelnemersvelden.

---

### Algoritme voor Rotatieselectie {: #rotation-selection-algorithm }

Wanneer een race met een aangepast rotatieformaat start (of tijdens het genereren van het live heatoverzicht in de race-editor), bepaalt Race Coordinator AI automatisch welke rotatie uit de set van het asset wordt gebruikt.

Het systeem telt het aantal actieve deelnemende rijders (`driverCount`) en kiest de optimale rotatie via een strikte **prioriteringsstrategie met drie niveaus**:

#### 1. Niveau 1: Exacte Overeenkomst {: #selection-tier-1 }
Het systeem zoekt eerst naar een rotatie waarvan het geconfigureerde maximum aantal rijders (`numDrivers`) **exact gelijk is** aan het actieve aantal rijders (`numDrivers == driverCount`).

- **Resultaat:** De exact passende rotatie wordt geselecteerd.
- **Baantoewijzing:** Elke deelnemende rijder komt 1:1 overeen met diens virtuele plaatsingsnummer (Rijder 1 rijdt als Plaatsing 1, Rijder 2 als Plaatsing 2, enz.). Er zijn geen lege banen, tenzij de rotatie zelf expliciet met onbezette banen is ontworpen.

#### 2. Niveau 2: Dichtstbijzijnde Bovenliggende (Kleinste Rotatie Groter dan Aantal Rijders) {: #selection-tier-2 }
Als geen enkele rotatie overeenkomt met het exacte rijdersaantal, zoekt het systeem naar alle rotaties in de set met een capaciteit **groter dan** het actieve rijdersaantal (`numDrivers > driverCount`). Hieruit selecteert het de rotatie met het **kleinste verschil**:

$$\min(\text{numDrivers} - \text{driverCount})$$

- **Resultaat:** De dichtstbijzijnde grotere rotatie wordt gekozen om te garanderen dat alle aanwezige rijders kunnen racen.
- **Afhandeling van Lege Banen:** Omdat er minder rijders aanwezig zijn dan waarvoor de rotatie is ontworpen, wordt elke baanplek die is toegewezen aan een plaatsingsnummer hoger dan het actieve rijdersaantal (`Plaatsing > driverCount`) automatisch ingevuld met een **lege rijdersplek** (`Driver.EMPTY_DRIVER`). Die baan blijft in die heat onbezet, terwijl alle deelnemende rijders op hun geplande posities rijden.

#### 3. Niveau 3: Dichtstbijzijnde Onderliggende (Grootste Rotatie Kleiner dan Aantal Rijders) {: #selection-tier-3 }
Indien het actieve rijdersaantal de maximale capaciteit van **elke** rotatie in de set overschrijdt (bijvoorbeeld als er 9 rijders meedoen, maar de grootste rotatie in de set maximaal 8 rijders ondersteunt), valt het systeem terug op de rotatie met de **grootste capaciteit onder het actieve rijdersaantal**:

$$\min(\text{driverCount} - \text{numDrivers})$$

- **Resultaat:** De dichtstbijzijnde kleinere rotatie wordt geselecteerd.
- **Capaciteitsbeperking:** Alleen rijders van wie het plaatsingsnummer binnen de capaciteit van de geselecteerde rotatie valt (Rijders 1 tot en met `numDrivers`), worden in heats ingedeeld. Rijders met hogere plaatsingsnummers worden niet ingepland.

!!! tip "Ontwerptip: Dek Alle Deelnemersaantallen Af"
    Om te waarborgen dat alle rijders racen zonder niet-ingeplande deelnemers of onverwachte lege banen, maakt u binnen hetzelfde aangepaste rotatieset-asset voor elke verwachte veldgrootte (bijv. 4, 5, 6, 7 en 8 rijders) een eigen rotatie aan.

---

### Praktijkvoorbeelden van Selectie {: #selection-examples }

Stel dat uw aangepaste rotatieset-asset drie rotaties bevat: **4 Rijders**, **6 Rijders** en **8 Rijders**. De onderstaande tabel toont welke rotatie Race Coordinator AI selecteert afhankelijk van het deelnemersaantal:

| Geregistreerde Rijders | Beschikbaar in Set | Geselecteerde Rotatie | Selectieregel | Gedrag Baan & Lege Banen |
| :---: | :---: | :---: | :---: | :--- |
| **4 Rijders** | 4, 6, 8 | **4-Rijders Rotatie** | **Niveau 1 (Exacte Overeenkomst)** | Perfecte aansluiting. Alle banen bezet; alle 4 rijders racen. |
| **5 Rijders** | 4, 6, 8 | **6-Rijders Rotatie** | **Niveau 2 (Dichtstbijzijnde Bovenliggende)** | Plaatsing 6-posities zijn lege banen. Rijders 1–5 racen. |
| **6 Rijders** | 4, 6, 8 | **6-Rijders Rotatie** | **Niveau 1 (Exacte Overeenkomst)** | Perfecte aansluiting. Alle banen bezet; alle 6 rijders racen. |
| **7 Rijders** | 4, 6, 8 | **8-Rijders Rotatie** | **Niveau 2 (Dichtstbijzijnde Bovenliggende)** | Plaatsing 8-posities zijn lege banen. Rijders 1–7 racen. |
| **8 Rijders** | 4, 6, 8 | **8-Rijders Rotatie** | **Niveau 1 (Exacte Overeenkomst)** | Perfecte aansluiting. Alle banen bezet; alle 8 rijders racen. |
| **9 Rijders** | 4, 6, 8 | **8-Rijders Rotatie** | **Niveau 3 (Dichtstbijzijnde Onderliggende)** | Rijders 1–8 racen. Rijder 9 wordt niet ingepland. |

---

## Een Aangepaste Rotatieset Aanmaken {: #creating-custom-rotations }

Om een nieuw aangepast rotatieset-asset aan te maken:

1. Open **Assetbeheer** vanuit het hoofdmenu of instellingenscherm.
2. Klik in de linkerkolom op de knop **Nieuwe aangepaste rotatieset** (of kies **Aangepaste rotatiesets** in de lijst **Bibliotheek** en klik op een bestaande kaart om deze te bewerken).
3. De **Rotatie-editor** wordt geopend:
   - Een nieuwe set begint leeg, met een korte uitleg en een link **Meer informatie over aangepaste rotatiesets** naar deze pagina.
   - Voer bovenaan de linkerkolom een unieke **Naam set** in.
   - Kies daaronder uw **Baan** (het circuit). Die bepaalt het aantal banen voor alle rotaties in de set.
4. Klik op **+ Rotatie** om uw eerste rotatie toe te voegen (zie [Rotaties aan de Set Toevoegen](#adding-rotations)).

### De weg vinden {: #section-menu }

De Rotatie-editor heeft drie kolommen:

- **Links:** de **Naam set**, de **Baan**, de lijst **Opgeslagen rotatiesets** en het palet **Coureurs** van de geopende rotatie.
- **Midden:** een tabblad per rotatie, de balk van de geopende rotatie en het **heatraster**.
- **Rechts:** live controles van de geopende rotatie: **Baanverdeling**, **Rust tussen heats** en **Veldgroottes**.

De lijst **Opgeslagen rotatiesets** toont al uw rotatiesets. Klik op een set om die te openen; heeft u niet-opgeslagen wijzigingen, dan wordt u eerst iets gevraagd. Bij meer dan zes sets verschijnt een filtervak, en de lijst kan worden ingeklapt tot één regel.

Met de knop **«** bovenaan de linkerkolom klapt u die in tot een smalle strook, zodat het raster meer ruimte krijgt; **»** haalt hem terug.

---

## Heats & Banen Ontwerpen {: #designing-heats }

### Rotaties aan de Set Toevoegen {: #adding-rotations }

Elke rotatie heeft een eigen tabblad boven het raster, genoemd naar het aantal rijders (bijvoorbeeld **6 coureurs**). Klik op een tabblad om die rotatie te openen.

1. Klik op **+ Rotatie** achter het laatste tabblad (of op `+` in de titelbalk). De nieuwe rotatie krijgt het laagste aantal rijders, vanaf het aantal banen, dat nog niet in de set zit, en één lege heat.
2. Stel **Coureurs** in de balk onder de tabbladen in. Dit is de maximale rijderscapaciteit van de rotatie; het palet **Coureurs** volgt dit aantal.
3. Voer desgewenst een **Beschrijving** in om de rotatie te herkennen (bijv. `EURO D18 G3-666 X>1`, `Sprintformaat` of `Exhibitie`). Een nieuwe rotatie begint leeg; een geïmporteerde rotatie krijgt de bestandsnaam.
4. Klik op **Vullen als round robin** om de heats te vervangen door een round robin: één heat per rijder, en elke rijder schuift per heat één baan op. Met minstens evenveel rijders als banen rijdt elke rijder elke baan één keer.

De balk toont ook het aantal heats en heeft de knoppen **+ Heat**, **Exporteren**, **Baangelijkheid** en **Rotatie verwijderen**.

### Heats Toevoegen en Herschikken {: #adding-heats }

Het **heatraster** heeft één rij per heat en één kolom per baan in de kleur van die baan. Wanneer rijders een heat niet rijden, worden ze getoond in een rij **Rust** direct onder de banen van die heat en kunnen ze worden aangeklikt om te markeren of naar een willekeurige baan worden gesleept.

- **Heat Toevoegen:** klik op **+ Heat** in de rotatiebalk.
- **Heatlabel:** elke rij toont **Heat k**, de groep (en de trede, als de rotatie treden gebruikt) en `#n`, het oorspronkelijke heatnummer. De `#n` blijft bij de heat als u die verplaatst; nieuwe heats tonen `#--`.
- **Heats Herschikken:** sleep een rij aan de greep (`drag_indicator`) rechts.
- **Heat Verwijderen:** klik op het prullenbakje aan het eind van de rij.

### Rijders aan Banen Toewijzen {: #assigning-drivers }

Het palet **Coureurs** in de linkerkolom heeft een fiche voor elke rijder van de geopende rotatie (1 tot N). De kleine **×k** op een fiche is het aantal heats dat die rijder rijdt. Onder de fiches staat de rij **Promotie** met de promotiefiches (zie [Pool van Promotiecoureurs](#step-up-driver-pool)).

- **Slepen en neerzetten:** sleep een fiche naar een baan.
- **Toetsenbord:** klik op een baan en typ 1–9 om die rijder te plaatsen, of `s` en dan een nummer voor een promotiecoureur. Na een nummer gaat de selectie naar de volgende baan. Delete of Backspace maakt de baan leeg, de pijltoetsen verplaatsen de selectie en Escape heft hem op. Nummers boven het aantal rijders van de rotatie worden genegeerd.
- **Wisselen:** typt of plaatst u een rijder die al in die heat zit, dan wisselen de twee van baan. Sleep een rijder van de ene baan naar een andere om ze te wisselen, ook tussen heats.
- **Baan Legen:** dubbelklik op een baan om die leeg te maken.
- **Rijder Markeren:** klik op een fiche (of op een rijdernaam in de controles rechts) om die rijder in alle heats te markeren. Heats zonder die rijder worden gedimd, en heats met een gemarkeerde rijder krijgen een gekleurde stip. U kunt meerdere rijders markeren, elk in een eigen kleur; klik nogmaals op een rijder om de markering weg te halen.

### Groepstoewijzingen {: #group-assignments }

Elke heatrij heeft naast de sleepgreep een vakje voor het **Groep**-nummer:

- Wijs heats toe aan verschillende groepsnummers (bijv. Groep 1, Groep 2) bij races met meerdere groepen.
- Rijders in verschillende groepen racen onafhankelijk van elkaar, en klassementen kunnen in de raceconfiguratie per groep worden gescheiden.
- Gebruikt de rotatie groepen of treden, dan verschijnt boven het raster een filterbalk waarmee u één groep of trede tegelijk toont.

### Controle op Baangelijkheid {: #lane-equality-validation }

Eerlijkheid is cruciaal bij slotcar-racing. Race Coordinator AI controleert de baanverdeling van elke rotatie terwijl u werkt:

- **Tabbladicoon:** elk rotatietabblad toont een groen vinkje als elke rijder elke baan even vaak rijdt, en een oranje waarschuwing als dat niet zo is.
- **Baanverdeling:** het paneel rechtsboven toont hoe vaak elke rijder elke baan rijdt. Groen is een gelijk aandeel, oranje is te weinig (vaak 0), rood is te veel (2 of meer). Boven de tabel staat of elke rijder elke baan even vaak rijdt, of hoeveel rijders niet.
- **Gelijkheidsrapport:** klik op **Baangelijkheid** in de rotatiebalk om het **Rapport baangelijkheid** te openen. Dat noemt per baan welke rijders die vaker of minder vaak rijden dan de anderen.

### Rust tussen heats {: #rest-between-heats }

Het paneel **Rust tussen heats** heeft per rijder een strook met één blokje per heat; de gevulde blokjes zijn de heats die die rijder rijdt. De gaten tonen hoe lang een rijder wacht, en als u over een strook beweegt ziet u de langste wachttijd. Zo ziet u snel wie heats direct achter elkaar rijdt of te lang moet wachten.

### Veldgroottes {: #field-sizes }

Het paneel **Veldgroottes** toont voor elk aantal rijders welke rotatie van de set een race zou gebruiken:

- **exact:** de set heeft een rotatie voor precies dat aantal rijders.
- **k leeg:** de dichtstbijzijnde grotere rotatie wordt gebruikt, en de k extra rijderplaatsen rijden als lege banen.
- **k rijden niet:** er zijn alleen kleinere rotaties, dus de dichtstbijzijnde wordt gebruikt en k rijders racen niet.

Dit is dezelfde regel als het [Algoritme voor Rotatieselectie](#rotation-selection-algorithm). Rijen die de geopende rotatie gebruiken, zijn gemarkeerd.

### Rotaties Sorteren & Organiseren {: #sorting-rotations }

- **Rotaties Sorteren:** klik op de knop **Rotaties sorteren op aantal coureurs** (`swap_vert`) in de titelbalk om de rotatietabbladen oplopend op aantal rijders te zetten (bijv. 4 rijders, dan 5, dan 6).

---

## Step Up Races & Promotieladders {: #step-up-races }

Race Coordinator AI biedt volledige ondersteuning voor **Step Up races** (ook bekend als ladder-, hoofdrace-progressie of bump-up races) binnen aangepaste rotatiesets. In een step up-formaat is de competitie opgedeeld in oplopende treden of rondes—zoals **D-Finale $\rightarrow$ C-Finale $\rightarrow$ B-Finale $\rightarrow$ A-Finale**. Lager geplaatste deelnemers starten in de eerdere treden en de beste rijders promoveren ("Step Up") naar volgende rondes om het op te nemen tegen de reeds hoger geplaatste coureurs.

### Pool van Promotiecoureurs {: #step-up-driver-pool }

Het palet **Coureurs** heeft onder de rijderfiches een rij **Promotie**:

- **Aantal Promotieplaatsen Instellen:** het getalvakje op de rij **Promotie** bepaalt hoeveel promotiefiches er zijn. Het staat standaard op het hoogste promotienummer dat in de rotatieset voorkomt, of op `2` als er geen worden gebruikt, en kan van 1 tot 99 worden ingesteld.
- **Promotiefiches:** promotiecoureurs tonen een pijl omhoog (`arrow_upward`) en een nummer (`Promotie 1`, `Promotie 2`, enz.).
- **Toewijzen aan Banen:** sleep een promotiefiche naar een baan in Trede 2 of hoger, of klik op de baan en typ `s` en dan het nummer. Tijdens de race worden deze plaatsen gevuld door de rijders die uit de vorige trede doorstromen.

### Promotiegrenzen & Treden {: #step-up-boundaries }

De overgang tussen treden wordt geregeld door **Promotiegrenzen**:

- **Een Trede Beëindigen:** beweeg tussen twee heats en klik op **+ trede hier beëindigen**. Er verschijnt een paarse rij, zoals *"Trede 1 eindigt hier · de beste finishers gaan door naar trede 2"*. De heat erboven is de laatste heat van die trede.
- **Grens Verwijderen:** klik op **Verwijderen** in de paarse rij.
- **Automatische Tredeberekening:** elke heat na een grens in die groep schuift door naar de volgende trede (Trede 1, dan **Trede 2**, **Trede 3**, enz.). De trede staat in het label van elke heat (`Trede N`), en met de filterbalk toont u één trede tegelijk.
- **Dynamische Promotie op de Racedag:** Zodra de aangewezen grensheat op de racedag is voltooid, berekent de race-engine het tussenklassement van die trede en plaatst de best geklasseerde rijders direct op de startposities `Promotie 1`, `Promotie 2`, enz. van de volgende trede.

### Variabele Promoties per Trede {: #variable-step-ups }

Waar standaard algoritmische step up races een vast promotieaantal hanteren voor elke ronde (bijv. telkens precies 2 rijders die doorstromen), ondersteunen aangepaste rotatiesets **variabele promoties per trede**:

- **Aangepaste Doorstroomschema's:** U kunt per trede een afwijkend aantal doorstromers instellen. Bijvoorbeeld:
  - **Trede 1 (D-Finale):** De beste 2 rijders stromen door naar Trede 2 (`Promotie 1` en `Promotie 2`).
  - **Trede 2 (C-Finale):** De beste 3 rijders stromen door naar Trede 3 (`Promotie 1`, `Promotie 2` en `Promotie 3`).
  - **Trede 3 (B-Finale):** Slechts de beste 1 rijder stroomt door naar de A-Finale (`Promotie 1`).
- De race-engine analyseert de geplaatste promotiefiches in elke trede en promoveert exact het benodigde aantal deelnemers.

### Promotieregels & Validatie {: #step-up-validation }

De editor handhaaft strenge regels om een eerlijk en correct wedstrijdverloop te garanderen:

- **Geen Promotiecoureurs in Trede 1:** Trede 1 is de openingsronde waarin alle deelnemers regulier ingeschreven rijders moeten zijn. Een promotiecoureur toewijzen in Trede 1 is ongeldig omdat er geen voorafgaande ronde bestaat om uit te kwalificeren. De editor toont een waarschuwingsicoon (`warning`) met de melding *"Trede 1 mag geen promotiecoureurs bevatten."*, en het opslaan van ongeldige toewijzingen in trede 1 wordt door de server geweigerd.
- **Onafhankelijke Groepen:** Wanneer meerdere groepen worden gebruikt (bijv. Groep 1 en Groep 2), verlopen de ladders en promoties binnen elke groep geheel onafhankelijk van elkaar.
- **Bescherming van Volgorde:** Step Up races vereisen een strikt chronologische afhandeling van heats zodat doorstromende rijders bekend zijn voordat de volgende trede start. Daarom worden opties zoals **Volledige Heatcycli** ($> 1$) en **Heats Omkeren** bij step up races automatisch uitgeschakeld om het klassement te waarborgen.

---

## Rotaties Importeren & Exporteren {: #importing-exporting }

U kunt rotaties uitwisselen tussen computers of archiveren:

- **Volledig Asset Exporteren:** Klik op **Exporteren** in de bovenste werkbalk om het volledige aangepaste rotatieset-asset als `.json`-bestand te downloaden.
- **Enkele Rotatie Exporteren:** klik op **Exporteren** in de rotatiebalk om alleen de geopende rotatie te exporteren.
- **Rotaties Importeren:** Klik op **Importeren** om `.json`-rotatiebestanden of oudere Race Coordinator-bestanden (`.txt` in RC1-formaat) in uw asset te laden. De beschrijving van de rotatie krijgt automatisch de geïmporteerde bestandsnaam als standaardwaarde.

---

## Aangepaste Rotatiesets in Races Gebruiken {: #using-in-races }

Nadat uw aangepaste rotatieset-asset is opgeslagen:

1. Open de [Race-editor](race-editor.md).
2. Stel in de sectie **Race-instellingen** in het linkerpaneel het **Heatrotatieformaat** in op **Aangepaste rotatieset**.
3. Selecteer uw aangepaste rotatieset-asset in het dropdownmenu **Aangepaste rotatieset**.
4. Pas de race-instellingen naar wens aan:
   - **Volledige Heatcycli:** Herhaalt de gehele aangepaste rotatiereeks $N$ keer (uitgeschakeld bij step up races).
   - **Heats Omkeren:** Keert de heatvolgorde om (uitgeschakeld bij step up races).
5. **Integratie met Step Up:** Bevat uw aangepaste rotatieset promotiegrenzen en promotiecoureurs, dan verzorgt Race Coordinator AI de promoties tijdens de wedstrijd geheel automatisch. In het **Live Heatoverzicht** tonen de begintreden de regulier geplaatste rijders, terwijl hogere treden promotiefiches bevatten die op de wedstrijddag dynamisch worden ingevuld.
6. Gebruik de schuifregelaar voor het **Voorbeeld Aantal Rijders** en inspecteer het **Live Heatoverzicht** in het rechterpaneel om de baantoewijzingen vóór de racedag te controleren.
