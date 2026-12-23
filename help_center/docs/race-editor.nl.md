# Race-editor

Met de **Race-editor** kunt u raceconfiguraties maken, aanpassen en beheren. Hier kunt u scoringsregels, heat-rotaties, brandstofsimulaties en race-opties instellen.

---

## Overzicht & Automatisch opslaan

De Race-editor biedt een geïntegreerde interface voor het selecteren, bekijken, configureren en testen van uw raceformaten:

- **Raceselector**: Deze dropdown bovenaan naast de paginatitel toont alle geconfigureerde races en maakt snel wisselen mogelijk.
- **Alleen-lezenmodus**: Standaard toont de editor race-eigenschappen, scoreregels en instellingen in alleen-lezenmodus. Formuliervelden zijn vergrendeld om onbedoelde wijzigingen te voorkomen, terwijl accordeons en heat-voorbeelden interactief blijven.
- **Bewerkingsmodus**: Door op het **Bewerken**-icoon (potlood) op de werkbalk te klikken worden alle invoervelden ontgrendeld. Tijdens het bewerken is de raceselector vergrendeld.
- **Continu automatisch opslaan**: Alle wijzigingen worden automatisch op de achtergrond op de server opgeslagen zonder de bewerkingsmodus te verlaten.
- **Bewerkingsmodus verlaten**: Door op het **Klaar**-icoon (vinkje) te klikken worden wijzigingen gevalideerd en keert u terug naar de alleen-lezenmodus.
- **Wijzigingen verwerpen**: Door op Verwerpen te klikken worden alle wijzigingen hersteld naar de laatst opgeslagen versie en verlaat u de bewerkingsmodus.

De werkruimte is verdeeld in twee gesynchroniseerde panelen:

- **Linkerpaneel (Raceconfiguratie)**: Algemene race-eigenschappen, formaat, scoremethoden, rotatietype, groepsopties en analoge/digitale brandstofsimulatie.
- **Rechterpaneel (Live heat-voorbeeld)**: Genereert dynamisch de volledige lijst met heats op basis van het actieve rotatietype en het aantal rijders.

---

---

## Race-instellingen {: #race-setup }

Het linkerpaneel configureert het basisformaat en de bijbehorende baan voor uw race:

- **Racenaam**: Unieke naam om het raceformaat te identificeren op de racedag en in statistieken.
- **Baan**: De fysieke baan die aan deze race is gekoppeld. Bepaalt of analoge of digitale brandstofsimulatie beschikbaar is.
- **Lay-out**: De UI-lay-out die tijdens deze race wordt getoond.
- **Heat-rotatieformaat**: Kies tussen standaard rotaties (**Round Robin**, **Ladder**, **Toernooi**) of aangepaste reeksen.
- **Aantal heat-doorgangen**: Geeft aan hoe vaak elke coureur de complete heat-rotatie doorloopt.
- **Omgekeerde heats**: Draait de volgorde van de heats om zodat coureurs in omgekeerde volgorde rijden.
- **Voorbeeld coureursaantal**: Toont een dynamisch voorbeeld van de gegenereerde heatlijst op basis van het ingestelde coureursaantal.

Het rechterpaneel toont het **Live heat-voorbeeld**, dat de volledige lijst met heats, coureursrotaties en baantoewijzingen in realtime bijwerkt terwijl u instellingen aanpast.

---

## Onderdelenmenu {: #navigation-tabs }

Het menu in de linkerkolom, onder de racenaam, toont de race-instellingen in groepen: **Race** (Algemeen, Heats, Groepen, Teams, Crash and Learn), **Start en scoring** (Startmethode, Scoring), **Punten** (Puntentelling, Seizoenspunten), **Brandstof** (Analoge brandstof, Digitale brandstof) en **Extra's** (Technische keuring). De instellingen volgen dezelfde volgorde, onder dezelfde groepsnamen.

- Klik op een onderdeel om het te openen en ernaartoe te scrollen. Het onderdeel dat je bekijkt is gemarkeerd, en het vak **Optie zoeken** doorzoekt alle configuratie-opties in alle onderdelen zodat je direct naar elke overeenkomende instelling kunt springen.
- **Aan** of **Uit** naast Groepen, Crash and Learn, de brandstofonderdelen en de Technische keuring laat zien of die functie aan staat.
- Het menu klapt in tot één balk **Onderdelen** met de pijl rechts. De balk noemt nog steeds het onderdeel dat je bekijkt.
- De knop **«** bovenaan de linkerkolom klapt de hele kolom in tot een smalle strook, zodat de kaarten de volle breedte krijgen; **»** haalt hem terug. Deze keuze wordt onthouden voor elke editor met een onderdelenmenu.

## Onderdeelkaarten {: #section-cards }

Elk onderdeel is een kaart. De kop vat de belangrijkste instellingen samen op één regel, zoals de rotatie, het aantal heats en de autostarttijd, zodat je ziet wat er is ingesteld zonder hem te openen. Binnenin staan de instellingen onder kleine kopjes, schakelaars staan rechts met een korte uitleg, en ronden en seconden tonen hun eenheid.

Groepen, Crash and Learn, Analoge brandstof, Digitale brandstof en de Technische keuring hebben een schakelaar in hun kaartkop. Zolang een functie uit staat, blijft de kaart dicht; aanzetten opent hem. Een brandstofschakelaar werkt alleen als de baan de bijpassende brandstofhardware heeft.

## Heatvoorbeeld {: #heat-preview }

Het **Heatvoorbeeld** onderaan de kaart **Heats** toont de heats van de race: een rij per heat en een kolom per baan, in de baankleuren. Stel het aantal coureurs in met **−** en **+**. Dit zijn voorbeeldcoureurs: de echte kies je in de Racedag-instellingen.

---

## Algemene instellingen {: #general-settings }

Het uitklapgedeelte Algemene instellingen regelt de presentatie, tijdfilters en het gedrag van de wedstrijdleider:

- **Lay-outselectie**: Selecteer welke racedag-lay-out bij deze race hoort.
- **Spraakmeldingen**: Automatische gesproken meldingen voor positiewisselingen, snelste rondes, pitstops en finishes.
- **Minimale rondetijd (s)**: Minimale toegestane rondetijd om sensorstoringen of valse triggers weg te filteren.
- **Automatisch geel bij min. rondetijd**: Standaard uitgeschakeld. Indien ingeschakeld gedraagt een detectie onder de minimale rondetijd zich als een callbutton-druk op dat spoor: naar Racing Yellow (indien ingeschakeld) of naar de gepauzeerde status.
- **Drifttijd (s)**: Detectievenster voor driftende of glijdende auto's over de finishlijn.
- **Rondes met drift uitsluiten van records**: Indien ingeschakeld, worden rondes met drift uitgesloten van race-, heat- en coureurrecords.
- **Gebruiken voor de coureursranglijst**: standaard aan. Zet het uit voor races die de coureursranglijst niet mogen veranderen, zoals kwalificaties of funraces. Met **Practice** gaat het uit, dus oefenraces tellen alleen mee als je het weer aanzet. Pas je het later aan, dan geldt dat ook voor de races die al met deze race gereden zijn. Zie [Coureur ELO-ranglijst](elo-rankings.nl.md) voor meer uitleg over de berekening.
- **Gele-vlagregels**: Automatische of handmatige onderbrekingen met stroomonderbreking op de baan.
- **Aangepaste UI-opties**: Selecteer gespecialiseerde ranglijsten en telemetrie-widgets.

### Driftmechanica & Timing van Uitrollen {: #drifting-and-drift-timing }

Bij slotcar-racen worden de auto's aangedreven door elektrische spanning via geleidende strips of stroomrails in de baan. Wanneer de baanbaanvoeding wordt onderbroken – zoals bij een gele vlag (pauze), aan het einde van een heat (**Heat Over**) of bij het einde van de race (**Race Over**) –, komen de auto's niet ogenblikkelijk met nulsnelheid tot stilstand. Door traagheid, massa, motormagneten en baanwrijving blijven rijdende auto's na het uitschakelen van de stroom nog een stukje voorwaarts uitrollen.

In Race Coordinator AI en in het slotrace-jargon wordt dit stroomloze uitrollen aangeduid als **"driften"**.

!!! note "Driften Gedefinieerd"
    Bij slotcar-racen betekent "driften" **niet** het zijdelings dwarsgooien van de achterkant, powersliden door bochten of stunten. Het verwijst uitsluitend naar het voorwaarts uitrollen van een auto door restbeweging nadat de stroom van de baan is uitgeschakeld.

Wanneer een auto de start/finishlijn of sensorgantry nadert precies op het moment dat de stroom uitvalt, kan zijn vaart hem over de sensor dragen voordat hij volledig stilstaat. Race Coordinator AI biedt uiterst nauwkeurige hardwaretiming en speciale regelinstellingen om deze situaties volkomen eerlijk en betrouwbaar af te handelen.

#### Het Cruciale Verschil: "Drift-ronde" vs. "Ronde met Drift Erin"

Er bestaat een fundamenteel onderscheid in Race Coordinator AI tussen een **Drift-ronde** (`isDrift = true`) en een **Ronde met Drift Erin** (`driftInvolved = true`):

##### 1. Een "Drift-ronde" (`isDrift = true`)
Een **Drift-ronde** is een ronde die fysiek wordt geregistreerd en geteld wanneer een auto de start/finishlijn of sensor passeert **TERWIJL de baanstroom is UITGESCHAKELD** (concreet tijdens de statussen `Paused` / gele vlag, `HeatOver` of `RaceOver`), binnen het ingestelde **Drifttijd**-venster.

- **Fysieke Gebeurtenis**: De auto passeert de lijn puur op eigen uitrolsnelheid zonder baanstroom.
- **Visuele Indicator**: De baankolom op het hoofdscherm van de racedag en het ronde-inspectievenster tonen een duidelijke **`DRIFT`**-badge naast de rondetijd.
- **Gesproken Melding**: Triggert het ingestelde **Drift-ronde geluid** (`driftLapAudio`) van de coureur met de hoogste urgente prioriteit (`urgent`) (bijv. *"Drift lap for {driver.nickname}"*).
- **Rondetoekenning**: De ronde wordt toegekend aan het rondetotaal van de coureur voor de heat en het algemeen klassement. De geregistreerde rondetijd combineert de opgebouwde deeltijd van vóór de onderbreking met de fractie van de uitrol over de sensor.
- **Statistieken**: Verhoogt de teller van drift-rondes in de racestatistieken (`driftLapCount`). Automatisch berekende deelsegmenten worden gereset.

##### 2. Een "Ronde met Drift Erin" (`driftInvolved = true`, maar `isDrift = false`)
Een **Ronde met Drift Erin** is een ronde die onder **normale GROENE-VLAG-omstandigheden met ingeschakelde stroom** is voltooid en geregistreerd, maar waarvan de totale verstreken tijd een onderbreking of overgedragen tijd bevat als gevolg van een pauze of heat-wissel.

- **Fysieke Gebeurtenis**: De auto passeert de finishlijn met **ingeschakelde** stroom op volle racesnelheid. Tijdens het verloop van diezelfde ronde werd de stroom echter tussentijds onderbroken en later weer hersteld.
- **Typische Scenario's**:
    - **Pauze bij Gele Vlag & Hervatting Halverwege een Ronde**: Een coureur heeft 3,2 seconden van een ronde van 5,0 seconden gereden wanneer geel wordt gezwaaid. De stroom valt weg en de auto rolt uit op het achterste rechte stuk (hij passeert de sensor *niet*, dus het is geen drift-ronde). De hardware-timer stopt en de 3,2 seconden worden opgeslagen in de openstaande tijd van de coureur, met een interne markering voor drifttijd (`markDriftTime()`). Bij de herstart onder groen starten de timers weer vanaf nul. De auto rijdt de resterende 1,8 seconde onder stroom en passeert de finish. De rondetijd is 5,0 seconden ($3{,}2\,\text{s} + 1{,}8\,\text{s}$). Omdat de auto onder groen over de streep kwam, is dit **geen Drift-ronde** (geen `DRIFT`-badge, normaal rondetoongeluid), maar het is wel een **Ronde met Drift Erin** omdat de duur werd gesplitst door een onderbreking.
    - **Doorlopend Rijden over Meerdere Heats (`Start at Current`)**: Bij continue heat-formats (`start_at_current = true`), waarbij auto's aan het einde van een heat blijven staan waar ze zijn en in de volgende heat vanaf die exacte positie verder rijden, wordt de onvoltooide deeltijd van de vorige heat meegenomen. Wanneer de coureur zijn eerste ronde van de nieuwe heat onder groen voltooit, bevat die ronde de tijd van de vorige heat: het is een **Ronde met Drift Erin**.

---

#### De Twee Race-instellingen

In het uitklapgedeelte **Algemene instellingen** biedt Race Coordinator AI twee specifieke opties om het driften en de geldigheid voor records in te stellen:

```
+---------------------------------------------------------------------------------+
| Minimale rondetijd (s): [ 2.0 ]      Drifttijd (s): [ 0.5 ]                     |
|                                                                                 |
| [ ] Oefenmodus   [X] Rondes met drift uitsluiten van records                    |
+---------------------------------------------------------------------------------+
```

##### Optie 1: Drifttijd (`drift_time`)
- **Type Instelling**: Decimaal getal in seconden (bijv. `0.0`, `0.5`, `1.0`, `2.0`).
- **Standaardwaarde**: `0.5` seconden.
- **Omschrijving**: Bepaalt het maximale tijdsvenster onmiddellijk na een stroomonderbreking (gele vlag, heat-einde, race-einde) waarin een sensorpassage wordt geaccepteerd als een geldige uitrolronde.

!!! warning "Banen zonder Relais voor Stroombediening"
    Indien uw baan niet beschikt over hardware-relais om de baanstroom te onderbreken, blijft de baan onder stroom tijdens pauzes, heat-eindes en race-eindes. Op dergelijke banen **moet de drifttijd worden ingesteld op `0` (geen drift-rondes)**. Wordt dit niet gedaan, dan zouden coureurs die tijdens een pauze blijven doorrijden met ingedrukte regelaar ten onrechte drift-rondes kunnen toegekend krijgen.

Zodra de stroom uitvalt, legt het systeem het exacte milliseconde-tijdstempel vast. Wordt er tijdens baanstilstand een sensorpuls gedetecteerd, dan geldt:

$$\Delta t = \text{Tijdstip van Detectie} - \text{Tijdstip van Stop}$$

$$\begin{aligned}
\text{Als } \Delta t \le \text{Drifttijd} &\implies \textbf{Geaccepteerd als Drift-ronde } (\text{isDrift} = \text{true}) \\
\text{Als } \Delta t > \text{Drifttijd} &\implies \textbf{Geweigerd en genegeerd}
\end{aligned}$$

- **Waarom een Drifttijd-limiet Noodzakelijk Is**:
    - **Eerlijkheid voor Uitrollende Auto's**: Een auto die zich centimeters voor de finish bevond toen de gele vlag viel, verdient de ronde als zijn vaart hem een fractie van een seconde later over de streep draagt.
    - **Voorkomen van Valse Rondes door Baancommissarissen**: Zonder tijdslimiet zou een baancommissaris die een gecrashte auto terugzet, de auto per ongeluk seconden of minuten later over de sensor kunnen duwen en zo een onverdiende ronde toekennen.
- **Insteladvies voor de Praktijk**:
    - **Banen zonder Stroomrelais**: Indien uw baan geen relais heeft om de baanstroom uit te schakelen, **moet de Drifttijd op `0` (0.0s) worden ingesteld** (geen drift-rondes). Omdat de stroom nooit wegvalt, kunnen auto's onder stroom blijven rijden; een drifttijdvenster groter dan nul zou deze gemotoriseerde rondes onterecht als drift-rondes meetellen.
    - **Magneetauto's (HO, 1/32 met magneet)**: De sterke magnetische remwerking tegen stalen rails stopt auto's zeer snel. Aanbevolen: `0.3` tot `0.8` seconden.
    - **Zonder Magneet / Zwaardere Klassen (1/24, houten banen)**: Auto's hebben een grote traagheid en geen magneetrem, waardoor ze aanzienlijk verder uitrollen. Aanbevolen: `1.0` tot `2.5` seconden.
    - **Uitgeschakeld (`0.0s`)**: Schakelt drift-rondes volledig uit; elke sensorpuls bij stroomloze baan wordt genegeerd.

##### Optie 2: Rondes met drift uitsluiten van records (`adjust_drift_laps`)
- **Type Instelling**: Selectievakje (`true` / `false`).
- **Standaardwaarde**: Uitgeschakeld (`false`).
- **Omschrijving**: Bepaalt of rondes waarbij op enigerlei wijze drift betrokken was, mogen meetellen voor persoonlijke, heat-, race- of baanrecords.

Bij het voltooien van een ronde controleert de software:

$$\text{driftInvolved} = \text{isDrift} \lor \text{hasDriftTime}$$

$$\text{countTowardsRecords} = \neg(\text{adjust\_drift\_laps} \land \text{driftInvolved})$$

- **Indien Ingeschakeld (`true`)**:
    - Elke ronde met drift-betrokkenheid – of het nu een **Drift-ronde** is (`isDrift = true`) OF een **Ronde met Drift Erin** (pauze of heat-overdracht) – wordt gediskwalificeerd voor records (`countTowardsRecords = false`).
    - De ronde wordt uitgesloten van:
        1. **Persoonlijke Beste Rondetijd van Coureur (`bestLapTime`)**: De persoonlijke toptijd wordt niet bijgewerkt.
        2. **Beste Rondetijd van de Heat**: Telt niet mee als snelste ronde van de huidige heat.
        3. **Beste Rondetijd van de Race**: Telt niet mee als snelste ronde van de race.
        4. **Baan- en Baanvakrecords**: Komt niet in de historische recordtabellen van de baan.
        5. **Gesproken Recordmeldingen**: Feestelijke aankondigingen voor records worden onderdrukt.
    - **Cruciaal Principe**: De ronde **telt voor de volle 100% mee voor het rondetotaal van de coureur, de positie in de heat en de eindstand**. Alleen de vermelding in het recordboek wordt geweigerd.
- **Indien Uitgeschakeld (`false`)**:
    - Elke ronde die voldoet aan het minimale rondetijdfilter kan records vestigen, zelfs als de ronde door een pauze werd onderbroken of stroomloos uitrollend werd voltooid.
- **Waarom Officiële Competities Dit Inschakelen**:
    - Onderbroken rondes beïnvloeden de temperatuur van banden en motoren; optrekken vanuit stilstand wijkt wezenlijk af van een vliegende ronde op vol vermogen onder groen.
    - Ook uitrollen over de finish weerspiegelt geen echt racetempo.
    - Deze optie waarborgt dat baanrecords uitsluitend worden gevestigd door pure, ononderbroken rondes op topsnelheid.

---

#### Samenvattende Vergelijkingstabel

| Kenmerk / Gedrag | Reguliere Ronde onder Groen | Drift-ronde (`isDrift = true`) | Ronde met Drift Erin (`hasDriftTime = true`, `isDrift = false`) |
| :--- | :--- | :--- | :--- |
| **Baanstroom bij Finishsensor** | **AAN** (Groene Vlag) | **UIT** (Gele Vlag, Einde Heat/Race) | **AAN** (Groene Vlag) |
| **Sensordetectie-omstandigheid** | Onder stroom op racesnelheid | Uitrollend binnen `drift_time` | Onder stroom na pauze of heat-overdracht |
| **Data-vlag `isDrift`** | `false` | `true` | `false` |
| **Interne Status `driftInvolved`** | `false` | `true` | `true` |
| **Badge op Racedag-scherm** | Geen | **`DRIFT`**-badge in baankolom | Geen |
| **Geluidsmelding** | Standaard ronde-/recordsound | **Drift-ronde geluid** (`urgent`) | Standaard geluid (geen drift-melding) |
| **Telt voor Rondetotaal & Klassement** | **Ja** (volledig) | **Ja** (volledig) | **Ja** (volledig) |
| **Geldig voor Records (`adjust_drift_laps` = UIT)** | **Ja** | **Ja** (indien sneller) | **Ja** (indien sneller) |
| **Geldig voor Records (`adjust_drift_laps` = AAN)** | **Ja** | **Uitgesloten / Gediskwalificeerd** | **Uitgesloten / Gediskwalificeerd** |

---

## Trainingsvorm {: #practice-format }

Schakel **Practice** in met de schakelaar in de kop van de sectie en kies hoe de training loopt:

- **Vrije training**: Eén sessie. Geen coureurs nodig: iedereen kan op elke baan.
    - **Doorgaan tot ik stop**: Zet dit uit om de sessie na een vaste tijd te laten eindigen.
- **Sessies met coureurs**: Meerdere sessies met een pauze ertussen. De gekozen coureurs rijden om de beurt.
    - **Doorgaan tot ik stop**: na elke pauze begint een nieuwe sessie, tot je de race beëindigt. Zonder deze keuze stel je het aantal sessies in.
    - **Wie rijdt wanneer**: Coureurs krijgen de banen in de volgorde van Racedag Instellen.
    - **Coureurs wisselen van baan**: Aan: iedereen rijdt op elke baan. Uit: coureurs blijven op hun baan en wie wacht, rijdt om de beurt.
    - **Pauze tussen sessies**: Auto-doorstroom tijd (s), Auto-start tijd (s). Zet er een op 0 en hij wacht op jouw klik.

Dit zijn dezelfde instellingen als bij Heats en Scoren: een wijziging bij de een zie je ook bij de ander. In een training betekent 0 keer doorlopen onbeperkt.

Je kunt een training zonder coureurs starten. Banen zonder coureur heten Lane 1, Lane 2 enzovoort en tellen ronden. Klik op het racescherm op een baannummer om er een coureur op te zetten; tijdens een pauze geldt dat voor de volgende sessie.

Elke baan geeft geluid, ook zonder coureur. Kies de geluiden bij Coureuraudio-overschrijvingen.

---

## Heat-opties {: #heat-options }

Het uitklapgedeelte Heat-opties regelt geautomatiseerde timing, herhalingscycli en de heat-volgorde:

- **Automatische doorlooptijd (s)**: Aantal seconden wachten na het einde van een heat voordat automatisch naar de volgende heat wordt gegaan.
- **Afkoeltijd voor doorlopen (s)** (`auto_advance_warmup_time`): Periode met baanstroom aan het **einde van het automatisch doorlopen**, vlak voordat de volgende heat start.
- **Automatische starttijd (s)**: Aftelvertraging voordat de volgende heat automatisch van start gaat.
- **Opwarmtijd voor start (s)** (`auto_start_warmup_time`): Periode met baanstroom aan het **begin van de automatische start**, voordat de baanstroom uitgaat voor het startaftellen.
- **Ronden tellen tijdens opwarmen/afkoelen** (`allow_warmup_lap_counting`): Bepaalt of ronden geregistreerd worden (standaard aan). Ronden werken alleen het live heatscherm bij en tellen nooit mee voor heatscore, algemeen klassement of records.

### Opwarm- en afkoeltijden (Warmup & Cooldown) {: #warmup-cooldown-timing }

Tijdens zowel **opwarmtijd** als **afkoeltijd** blijft de **baanstroom ingeschakeld**, zodat coureurs kunnen oefenen zonder dat dit meetelt voor hun heatscore, eindstand of records:

- De **afkoeltijd** vindt plaats aan het **einde van automatisch doorlopen** (vlak voor de overgang naar de volgende heat).
- De **opwarmtijd** vindt plaats aan het **begin van automatisch starten** (direct na de overgang, vóór het startaftellen).
- **Doorlopende oefenperiode:** Samen vormen zij één **aaneengesloten periode met stroom op de baan** tussen heats door om vrij te oefenen zonder invloed op de score.
- **Aantal heat-doorgangen**: Bepaalt hoe vaak elke coureur de complete heat-rotatie doorloopt.
- **Omgekeerde heats**: Draait de volgorde van de heats om zodat coureurs in omgekeerde volgorde rijden.
- **Auto's blijven in hun baan (IROC)**: standaard uit. Elke auto blijft de hele race in zijn baan en de coureurs rouleren door de banen. Je kiest de auto per baan in de racedag-voorbereiding, en de uitslagen tonen welke coureur met welke auto reed. Alleen nuttig als de [slotcardatabase](car-editor.md) auto's bevat. Zie [Auto's blijven in hun baan](car-editor.md#cars-in-lanes).
- **Baanselectie coureur**: Bepaalt of het scherm Heats wijzigen (Modify Heats) automatisch opent in de Baankeuze-modus zodat coureurs hun startbanen kunnen kiezen:
    - **Ingeschakeld**: Opent automatisch het wijzigingsscherm in Baankeuze-modus wanneer baanselecties nodig zijn (bij de start van de race voor standaardraces en groepsraces zonder ladder, en bij de start van elke stap/groep bij ladderraces). Bij groepsraces zonder ladder maken alle groepen hun baankeuzes aan het begin van de race via de groepstabbladen (die aangeven welke groepen klaar zijn of nog keuzes nodig hebben), zodat het scherm niet opnieuw opent bij de eerste heat van volgende groepen. Coureurs kiezen hun startbaan (of wachtpositie) in volgorde van plaatsing/seed, waarna alle heats voor die set worden gegenereerd op basis van hun keuzes.
    - **Uitgeschakeld** (Standaard): De heats volgen de standaardtussentijdse rotatie zonder het Baankeuze-scherm te openen.
    - **Interactie met automatische starttimer**: Wanneer baanselectie actief is, loopt een eventuele automatische starttimer normaal door terwijl het wijzigingsscherm openstaat. Als de timer afloopt terwijl het scherm openstaat, start de heat niet automatisch; zodra het scherm gesloten wordt, start de gebruiker de heat handmatig.
---

## Scoringsregels {: #scoring-rules }

#### Ronde- en Tijdaanpassingen (Impact op Rangschikking en Statistieken)

- **Rangschikkingsmethode heats**: Rangschik coureurs in elke heat op basis van **Meeste ronden**, **Snelste ronde** of **Snelste totale tijd**, met instelbare tiebreakers.
- **Finishmethode**: Bepaalt hoe het einde van een heat wordt vastgesteld (op basis van **Rondenaantal** of verstreken **Tijd** in seconden).
- **Finish toestaan**: Kies hoe auto's hun rondes voltooien wanneer de leider finisht of de tijd verstrijkt (bijv. direct einde, iedereen laten finishen, enkele ronde of automatische segmenten). Zie [Finish-opties en automatische segmentberekeningen](#allow-finish-options) hieronder voor uitgebreide details.
- **Rangschikkingsmethode eindstand**: Rangschik de algemene race-eindstand over alle voltooide heats op basis van **Rondenaantal**, **Snelste ronde**, **Totale tijd**, **Gemiddelde ronde** of **Punten**, met aanpasbare tiebreakers (inclusief **Rondenaantal**) en schrapresultaten.
- **Promotie (Step-Up)**: Configureert een progressieve laddereace. Standaardwaarde is `0` (uitgeschakeld). Bij waarden $S > 0$ worden heats verdeeld in opeenvolgende treden, waarbij coureurs op hogere treden wachten op gepromoveerde coureurs van lagere treden.

### Ladderraces (Step-Up)

Wanneer **Promotie (Step-Up)** is ingesteld op een positief geheel getal ($S > 0$), herstructureert Race Coordinator AI heats en standen in een progressieve ladder:

- **Laddertreden**: Coureurs worden op basis van plaatsing ingedeeld in opeenvolgende treden. Coureurs met de laagste plaatsing racen in Trede 1 (de onderste trede).
- **Coureursverdeling**:
  - De onderste trede bevat tussen 2 en het aantal banen van het circuit ($2 \le N_{bottom} \le L$) coureurs.
  - Elke volgende hogere trede bevat $L - S$ geplaatste coureurs en $S$ promotieplaatsen gereserveerd voor de gepromoveerde coureurs van de vorige trede.
  - De bovenste trede is de Finale, waar de hoogst geplaatste coureurs wachten op de gepromoveerde deelnemers.
- **Volledige rotaties per trede**: Elke trede doorloopt de volledige heatrotatie volgens de raceconfiguratie (bijv. Round Robin of een aangepaste rotatie).
- **Promotie en score-reset**: Zodra een trede is afgerond (gemarkeerd door de tredegrensheat), promoveren de beste $S$ coureurs naar de volgende trede. De algemene statistieken van gepromoveerde coureurs worden gereset: alleen heats in de hoogst bereikte trede tellen mee voor de eindstand.
- **Gelaagde eindstand**: Coureurs op lagere treden kunnen in de eindstand nooit hoger eindigen dan coureurs op hogere treden, ongeacht hun rondes of tijden. De winnaar van de finaletrede wint de race.
- **Groepsraces**: Bij groepsraces met promotie doorloopt elke groep zelfstandig zijn eigen ladder.
- **Ondersteuning in Heats bewerken**: In het scherm Heats bewerken kunnen promotiecoureurs en groepstoewijzingen worden geïsoleerd met behulp van **Groeps- en Stap-filtertabbladen**, tredegrenzen kunnen worden bekeken en aangepast, en heats kunnen opnieuw worden toegewezen tussen groepen via aangepaste selectiekeuzemenu's.

### Finish-opties en automatische segmentberekeningen {: #allow-finish-options }

De instelling **Finish toestaan** bepaalt hoe auto's een heat beëindigen zodra de primaire finishconditie optreedt: wanneer de leider het vereiste aantal ronden heeft gereden (in een race **op ronden**) of wanneer de afteltimer nul bereikt (in een race **op tijd**).

Binnen het slotracen hanteren verschillende competities en verenigingen afwijkende regels voor de finish. Sommige schakelen de stroom direct uit en laten auto's stilvallen waar ze staan. Andere laten achteropkomende auto's hun huidige ronde afmaken, of kennen deelfracties van ronden toe op basis van baansegmenten (zoals in Europese of commerciële segmentraces). Race Coordinator AI ondersteunt vijf verschillende modi voor **Finish toestaan**, inclusief twee geavanceerde opties die **automatisch deelsegmenten berekenen zonder dat er iemand handmatig langs de baan hoeft te lopen**:

```
+---------------------------------------------------------------------------------+
| Finish toestaan: [ Finish toestaan (enkele ronde) (autom. segmenten)          v]|
|   - Finish niet toestaan                                                        |
|   - Finish toestaan                                                             |
|   - Finish toestaan (enkele ronde)                                              |
|   - Finish niet toestaan (automatische segmenten)                               |
|   - Finish toestaan (enkele ronde) (automatische segmenten)                     |
+---------------------------------------------------------------------------------+
```

#### De vijf finish-modi

##### 1. Finish niet toestaan (`None`)
- **Basisprincipe**: De heat stopt onmiddellijk voor alle coureurs op de exacte milliseconde dat aan de finishconditie wordt voldaan.
- **Races op ronden**: Zodra de eerste coureur de finishlijn passeert op de doelronde (`finish_value`), wordt de baanstroom direct voor de hele baan uitgeschakeld. Achteropkomende coureurs behouden alleen de volledige ronden die vóór de stroomonderbreking zijn geregistreerd.
- **Races op tijd**: Zodra de klok op nul staat (`raceTime <= 0`), schakelt de baanstroom direct uit. Alleen volle ronden die voor tijdsuitval zijn voltooid (of uitrolronden binnen `drift_time`), tellen mee.
- **Baanstroom**: Hoofdchassisrelais schakelt de stroom op alle banen tegelijkertijd uit.
- **Automatische segmenten**: Geen (`0.0`). Geen toekenning van deelrondes.

##### 2. Finish toestaan (`Allow`)
- **Basisprincipe**: Elke actieve coureur mag de volledige geplande afstand of ronde voltooien.
- **Races op ronden**: Wanneer de leider het vereiste rondenaantal behaalt, wordt de stroom van diens individuele baan uitgeschakeld (**OFF**), toont de baan de rode vlag **Coureur gefinisht** en klinkt een audio-oproep. Voor alle andere actieve banen blijft de stroom aan (**ON**). Achteropkomende coureurs racen door tot ook zij de volledige doelafstand hebben bereikt. Zodra een coureur finisht, schakelt diens baan uit. Wanneer iedereen over de streep is, valt de hoofdstroom uit en eindigt de heat.
- **Races op tijd**: Bij tijdsuitval blijft de stroom op alle banen aan. Coureurs rijden door tot ze de start/finishlijn passeren om hun huidige ronde af te maken. Bij de doorkomst telt de ronde als een volle ronde, schakelt de baan uit en wordt de coureur gemarkeerd als gefinisht.
- **Baanstroom**: Vereist individuele baanrelais om banen onafhankelijk uit te schakelen.
- **Automatische segmenten**: Geen (`0.0`). Alle toegekende ronden zijn volledige fysieke ronden.

##### 3. Finish toestaan (enkele ronde) (`SingleLap`)
- **Basisprincipe**: Zodra de finishconditie optreedt, mogen alle overige actieve coureurs **alleen hun huidige ronde voltooien** (één extra sensordoorkomst) en moeten daarna stoppen.
- **Races op ronden**: De leider voltooit de doelafstand en finisht (diens baan schakelt uit). Achteropkomende coureurs mogen hun *huidige* ronde afmaken. Bij de volgende sensordoorkomst wordt deze als **volle ronde** geteld, schakelt de baan uit en is de coureur gefinisht.
- **Races op tijd**: Bij tijdsuitval blijft de stroom aan. Iedere coureur rijdt door tot de volgende doorkomst over de finishlijn, waarna deze ronde vol meetelt en de baan uitschakelt.
- **Baanstroom**: Individuele baanstroomonderbreking per coureur bij doorkomst.
- **Automatische segmenten**: Geen (`0.0`). De finishronde telt als een volle 1.0 ronde.

##### 4. Finish niet toestaan (automatische segmenten) (`NoneAutoSegments`)
- **Basisprincipe**: De stroom valt direct uit bij de finish, maar achteropkomende coureurs krijgen **automatisch een deelronde-tegoed (automatische segmenten)** toegekend op basis van hoe ver ze op hun onvoltooide ronde waren gevorderd!
- **Races op ronden**: Zodra de leider wint, valt de stroom voor iedereen uit. De server berekent voor elke achteropkomer de automatische segmenten op basis van de verstreken tijd in hun laatste ronde.
- **Races op tijd**: Bij tijdsuitval valt de stroom direct uit. De server berekent de automatische segmenten per coureur op basis van de tijd die is verstreken voordat de timer op nul kwam.
- **Baanstroom**: Hoofdchassisrelais schakelt alle banen direct uit.
- **Segmenten bij gele vlag / pauze**: Tijdens een neutralisatie onder gele vlag berekent en verzendt de server tijdelijke pauzesegmenten, zodat het live scorebord de werkelijke stilstandposities op de baan toont. Bij de herstart onder groen worden deze tijdelijke segmenten weer verwijderd. Als de heat tijdens de pauze wordt overgeslagen, blijven de segmenten behouden voor de einduitslag.

##### 5. Finish toestaan (enkele ronde) (automatische segmenten) (`SingleLapAutoSegments`)
- **Basisprincipe**: De ultieme combinatie! Maakt het inspecteren van de baan overbodig en laat auto's onder stroom veilig over de finishlijn rijden:
  1. Op het exacte moment dat de finishconditie intreedt (tijd om of winst van de leider), **bevriest en registreert Race Coordinator AI de exacte deeltijd** van elke actieve coureur op de baan.
  2. De hoofdstroom **blijft AAN**.
  3. Coureurs rijden onder stroom **één laatste uitloop-/finishronde** terug naar de start/finishlijn.
  4. Wanneer een coureur de finishsensor passeert:
     - De doorkomst telt **NIET** als een volle ronde (`lapCount` wordt niet verhoogd).
     - De server kent in plaats daarvan het automatisch berekende fractietegoed toe ($\text{Auto-Calculated Laps}$) op basis van de bevroren deeltijd.
     - De stroom van die specifieke baan schakelt **UIT**, de baanvlag wisselt naar **Coureur gefinisht** (Rood) en de auto stopt veilig voorbij de lijn.
     - Achteropkomende coureurs rijden door tot ook zij de finishlijn passeren en hun segmenttegoed ontvangen.
  5. Wanneer alle coureurs over de finish zijn, schakelt de hoofdstroom uit en is de heat beëindigd.
- **Voordelen voor verenigingen**:
  - Auto's vallen nooit stil in onbereikbare hoeken, tunnels of viaducten.
  - Niemand hoeft met een klembord langs de baan te lopen om stickers of markeringen af te lezen.
  - De uitslag bevat nauwkeurige deelfracties zonder vertraging of menselijke leesfouten.
- **Gele vlag tijdens de finishronde**: Als er tijdens de finishronde een baancall optreedt, blijft de racetijd vergrendeld op `0.0s`, blijft de finishvlag actief en blijven reeds gefinishte banen uitgeschakeld. Bij herstart wordt de stroom alleen ingeschakeld voor de banen die nog niet over de streep zijn.

---

#### Werking van de automatische segmentberekening {: #auto-segments }

In competities met segmenttelling bestaat de score van een coureur uit diens voltooide ronden plus het baandeel dat in de laatste ronde is afgelegd (bijv. $142{,}65\text{ ronden}$).

##### Wiskundige formule

Race Coordinator AI berekent het segmenttegoed op de server:

$$\text{Auto-Calculated Laps} = \frac{\text{Deelronde-tijd}}{\text{Mediaan-rondetijd}}$$

Waarbij:
- **$\text{Deelronde-tijd}$**:
  - Bij `NoneAutoSegments`: De tijd die de auto in de onvoltooide ronde reed tot de stroomuitval ($\text{timeSinceLastLap}$, gecorrigeerd voor eventuele tijdsoverschrijding: $\max(0, \text{timeSinceLastLap} - \text{overshoot})$).
  - Bij `SingleLapAutoSegments`: De exacte tijd die werd bevroren op de milliseconde van de finishconditie ($\text{capturedPartialLapTime}$).
- **$\text{Mediaan-rondetijd}$**: De wiskundige mediaan van alle geldige fysieke rondetijden van die coureur op die baan in de huidige heat.

##### Waarom de mediaan-rondetijd? (Bescherming tegen uitschieters)

Race Coordinator AI kiest bewust voor de **mediaan** in plaats van het gemiddelde of de snelste ronde:
- **Immuun voor crashes en oponthoud**: Een baanafgang van 15 seconden zou het *gemiddelde* enorm verhogen, waardoor de afgelegde baanafstand sterk onderschat zou worden.
- **Immuun voor piekprestaties**: De *snelste* ronde is een uitschieter die niet representatief is voor het continue racetempo.
- **Betrouwbaar basistempo**: De mediaan geeft het werkelijke, karakteristieke racetempo op die baan weer en vormt een nauwkeurige schatting van de fysieke positie op het circuit.

##### Grenswaarden en veiligheidsregels

1. **Bovengrens op `0.99`**:
   $$\text{Auto-Calculated Laps} \le 0{,}99$$
   Zelfs als een auto langer reed dan zijn mediaantijd (door een spin vlak voor de finish), wordt de waarde afgetopt op maximaal **`0,99`**. Een volle ronde ($1{,}00$) kan nooit worden toegekend zonder fysieke sensordoorkomst.
2. **Ondergrens op `0.0`**:
   $$\text{Auto-Calculated Laps} \ge 0{,}0$$
   Negatieve waarden zijn uitgesloten.
3. **Geen eerdere ronden / Mediaan $\le 0$**:
   Zijn er nog geen geldige ronden gereden ($\text{Mediaan} \le 0$), dan is de waarde veilig `0,0`.
4. **Reeds gefinishte coureurs**:
   Coureurs die de volledige raceafstand hebben voltooid, ontvangen `0,0` segmenten.

##### Omrekening naar baansegmenten

In de **Baan-editor** kan het **Aantal baansecties** (`numTrackSections`, standaard `100`) worden ingesteld, overeenkomend met de markeringen op de baan:

$$\text{Auto Segments} = \text{round}(\text{Auto-Calculated Laps} \times \text{numTrackSections})$$

Op een baan met $100$ secties staat een waarde van $0{,}452$ ronden gelijk aan **$45\text{ segmenten}$** (weergave: `45 (0,45 ronden)`).

##### Totaal aangepaste ronden

$$\text{Aangepaste ronden} = \text{Fysieke ronden} + \text{Straf-ronden} + \text{Gebruikersronden} + \text{Auto-segmenten}$$

---

#### Vergelijkingstabel finish-modi

| Optie | Enum / Waarde | Baanstroom bij finishconditie | Actie in finishronde | Tegoed rondeteller | Automatische segmenten | Typische toepassing |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Finish niet toestaan** | `None` | **Direct UIT** (Hoofdstroom) | Auto's rollen uit | Geen (alleen volle ronden) | Geen (`0.0`) | Sprintraces, sudden-death tijdheats |
| **Finish toestaan** | `Allow` | **Baan voor baan UIT** bij finish | Doorraced tot volledige afstand/tijd | Volle ronde (+1 ronde) | Geen (`0.0`) | Gelijke-afstands-heats, kwalificaties |
| **Finish toestaan (enkele ronde)** | `SingleLap` | **Baan voor baan UIT** bij finishlijn | Alleen huidige ronde afmaken | Volle ronde (+1 ronde) | Geen (`0.0`) | NASCAR-stijl uitloopronde |
| **Niet toestaan (autom. segmenten)** | `NoneAutoSegments` | **Direct UIT** (Hoofdstroom) | Auto's rollen uit | Geen (alleen volle ronden) | **Ja** ($\text{Deeltijd} / \text{Mediaan}$) | Segmentraces met directe stroomuitschakeling |
| **Toestaan (enkele ronde) (autom. segm.)** | `SingleLapAutoSegments` | **Blijft AAN**; baan UIT bij streep | 1 uitloopronde naar de finishlijn | **Nee** (`lapCount` ongewijzigd) | **Ja** ($\text{Bevroren tijd} / \text{Mediaan}$) | Modern segmentracen (geen baanronde nodig) |

---

## Puntenscore {: #points-scoring }

Het uitklapgedeelte Puntenscore configureert de puntgebaseerde algemene racescore. Wanneer de rangschikkingsmethode voor de eindstand is ingesteld op **Punten**, verdienen coureurs in elke heat punten op basis van hun finishpositie en bonuscriteria, en wordt het algemene klassement gerangschikt op basis van het totale aantal punten.

> [!NOTE]
> Dit uitklapgedeelte is alleen ingeschakeld wanneer **Rangschikkingsmethode eindstand** is ingesteld op **Punten**. Wanneer een andere rangschikkingsmethode is geselecteerd, is het uitklapgedeelte uitgeschakeld met de melding "Geen puntenrace".

- **Positiepunten per heat**: Wijs punten toe die worden toegekend voor finishposities (of per baan) in elke individuele heat (bijv. 3 punten voor 1e, 2 voor 2e, 1 voor 3e, 0 voor 4e).
- **Algemene bonussen**:
    - *Snelste ronde*: Bonuspunten voor de coureur met de snelste individuele ronde van de hele race.
    - *Snelste ronde per baan*: Bonuspunten voor de snelste coureur op elke afzonderlijke baan.
    - *Ronde geleid*: Bonuspunten voor het leiden van ten minste één ronde tijdens de race.
    - *Meeste ronden geleid*: Bonuspunten voor de coureur die over de hele race de meeste ronden aan de leiding heeft gelegen.
    - *Limiet van één bonus*: Beperkt elke coureur tot maximaal één algemene bonus (de hoogste waarde).
- **Heatbonussen**:
    - *Overdracht %*: Percentage van de heatronden dat wordt opgeteld bij de heatscore.
    - *Snelste ronde*: Bonuspunten voor het neerzetten van de snelste ronde in een heat.
    - *Ronde geleid*: Bonuspunten voor het leiden van een ronde in een heat.
    - *Meeste ronden geleid*: Bonuspunten voor het leiden van de meeste ronden in een heat.
    - *Limiet van één bonus*: Beperkt elke coureur tot maximaal één bonus per heat.
- **Tiebreakers**: Wanneer coureurs eindigen met een gelijk aantal punten, wordt de stand beslist met instelbare tiebreakers, waaronder **Rondenaantal**, **Snelste rondetijd**, **Mediane rondetijd**, **Gemiddelde rondetijd** en **Totale tijd**.

---

## Groepen {: #groups-and-stages }

Het onderdeel **Groepen** verdeelt coureurs in afzonderlijke racegroepen (bijvoorbeeld klassen of A/B-groepen). Coureurs binnen een groep rijden hun eigen heats onafhankelijk volgens de ingestelde rotatie en racen op de baan niet tegen coureurs uit andere groepen:

- **Groepen inschakelen**: Schakelt de groepsindeling voor de race in of uit.
- **Maximaal aantal groepen**: Bepaalt het maximale aantal toegestane groepen voor de race.
- **Min. Doorstroming**: Plaatst de beste coureurs van elke groep automatisch bovenaan het algemene klassement.
- **Seeds balanceren**: Verdeelt geplaatste coureurs automatisch gelijkmatig over alle groepen.
- **Lege banen toestaan**: Staat heats met onbezette banen toe wanneer groepen niet precies overeenkomen met het aantal banen.
- **Veelvoud van maximum forceren**: Zorgt ervoor dat het totale aantal heats in veelvouden van de maximale groepscapaciteit wordt gereden.
- **Groepsheats afwisselen**: Wisselt heats tussen verschillende groepen af in plaats van eerst één groep volledig af te ronden.
- **Groepsnamen**: Wijst aangepaste namen toe aan elke groep (bijv. Pro, Semi-Pro, Groep A/B/C).

---

## Startmethoden {: #start-methods }

Schakel **Racing Yellow** in om met de hoofdtaster, een baanknop, de Track Call-widget of de spatiebalk een rijdende neutralisatie te starten. De wedstrijdklok en rondetelling lopen door. Gebruik de hoofdtaster, de widget of de spatiebalk om terug te keren naar groen. Kies **Heat Pauzeren** in het menu Racebesturing om de baanstroom uit te schakelen. De baanstroom blijft aan tijdens de neutralisatie, de coureurs rijden zelf langzamer.

Bij het beëindigen van de neutralisatie telt RC AI eerst af tot groen. De banner toont de resterende seconden, de gele vlaggen blijven staan en de heat loopt door. Stel de duur in bij **Aftellen tot groen (s)**; met `0` gaat het direct naar groen. Een Track Call tijdens het aftellen houdt de neutralisatie aan.

Het uitklapgedeelte Startmethoden regelt de start van heats, autoposities op de baan en startstraffen:

- **Start- / herstarttijd (s)**: Aftelduur voordat een heat start of herstart na een onderbreking.
- **Willekeurige vertraging (s)**: Willekeurige vertraging toegevoegd aan het aftellen om anticiperen te voorkomen.
- **Starten achter sensor**: Vereist dat auto's op ronde nul achter de start-/finishsensor worden opgesteld.
- **Starten op huidige positie**: Laat auto's na een onderbreking herstarten vanaf hun huidige positie op de baan.
- **Vliegende starts**: Houdt baanvoeding actief zodat auto's direct kunnen optrekken bij het startsignaal.
- **Herstarten bij valse start**: Stopt en herstart het aftellen automatisch wanneer een valse start optreedt.
- **Valse-startstraffen**: Stelt rondenaftrek of tijdstraffen in voor coureurs die te vroeg starten.
---

## Teamrace-opties {: #team-racing }

Het uitklapgedeelte Teamrace-opties maakt duurzaamheidsraces met meerdere coureurs per team mogelijk:

- **Teamracemodus**: Schakelt teamscoring in waarbij teamleden gezamenlijk heats rijden.
- **Wisselstrategie coureurs**: Wisselt coureurs automatisch in een round-robinvolgorde over opeenvolgende heats.
- **Wissels tijdens de heat**: Laat coureurs wisselen tijdens pitstops of bij bepaalde rondenaantallen.
- **Stintlimieten**: Minimale en maximale rijtijd per coureur om evenredige deelname te waarborgen.
- **Verplichte wissels**: Verplicht een minimumaantal pitstops en coureurswissels per heat of race.

---

## Race-editor - Analoge brandstofsimulatie {: #analog-fuel-simulation }

Analoge brandstof simuleert het verbruik **per ronde**. Omdat analoge banen auto's detecteren wanneer ze over de start/finish-tijdmeting rijden, wordt brandstof berekend en afgetrokken bij elke voltooide ronde.

#### Configuratieopties

- **Analoge brandstof inschakelen**: Hoofdschakelaar voor analoge brandstofmeting. Indien uitgeschakeld rijden auto's zonder brandstofbeperkingen.
- **Type brandstofverbruik**: Bepaalt de wiskundige curve waarmee het verbruik wordt berekend op basis van de rondetijd:
    - **Lineair**: Het verbruik schaalt lineair met de rondetijd. Snellere ronden verbruiken meer brandstof, terwijl tweemaal zo langzame ronden de helft van de basisbrandstof verbruiken.
    - **Kwadratisch**: Het verbruik schaalt met het omgekeerde kwadraat van de rondetijd, wat zeer snelle ronden zwaar bestraft.
    - **Kubisch**: Het verbruik stijgt steil bij snelle ronden en straft coureurs die jagen op ronderecords agressief af.
    - **Aangepaste curve**: Maakt het mogelijk de verbruikscurve punt voor punt interactief vorm te geven op de SVG-grafiek.
- **Snelste tijd (s)**: De snelste verwachte rondetijd voor de baan en autoklasse (in seconden).
- **Langzaamste tijd (s)**: De langzaamste rondetijd (in seconden) voor minimaal brandstofverbruik.
- **Max. brandstofverbruik per snelste ronde**: De brandstofeenheden die per ronde worden verbruikt bij het rijden op of sneller dan de **Snelste tijd**.
- **Min. brandstofverbruik per langzaamste ronde**: De brandstofeenheden die per ronde worden verbruikt bij het rijden op of langzamer dan de **Langzaamste tijd**.
    - Voor rondetijden tussen de snelste en langzaamste tijd verloopt het verbruik vloeiend volgens het geselecteerde **Verbruikstype** (Lineair, Kwadratisch, Kubisch of Aangepaste curve).
- **Capaciteit**: Het totale volume van de brandstoftank in willekeurige eenheden (bijv. 100).
- **Startniveau (%)**: Het percentage van de maximale brandstofcapaciteit bij de start van een heat (bijv. 100% voor een volle tank, of minder voor sprint-/handicap-heats).
- **Tanksnelheid (%/s)**: De snelheid waarmee brandstof wordt bijgetankt tijdens een pitstop, uitgedrukt als percentage van de totale capaciteit per seconde.
- **Pitstopvertraging (s)**: De verplichte stilstandtijd in seconden voordat het tanken begint nadat een auto de pitstraat is binnengereden.
- **Brandstof resetten bij start heat**:
    - **Aangevinkt**: Het brandstofniveau van elke coureur wordt aan het begin van elke heat teruggezet naar het geconfigureerde **Startniveau**.
    - **Uitgevinkt**: Resterende brandstof wordt meegenomen naar volgende heats tussen wissels, wat strategisch beheer over de hele race vereist.
- **Actie bij lege tank**: De strafmaatregel wanneer een coureur zonder brandstof komt te zitten (niveau bereikt 0):
    - **Ronden niet tellen**: De auto blijft rijden, maar ronden die met een lege tank worden gereden tellen niet mee tot er in de pits is getankt.
    - **Heat beëindigen**: De heat stopt onmiddellijk voor deze auto, de baanverlichting/stroom wordt uitgeschakeld en de coureur wordt als gefinisht aangemerkt.
    - **Vermogensstotteren (Power Stutter)**: Simuleert een sputterende motor bij brandstofgebrek door de stroom op de baan snel aan en uit te pulseren.
        - *Vereist baanrelais*: Alleen selecteerbaar als de baaninterface afzonderlijke stroomrelais per baan/sleuf heeft.
        - **Stroom aan-tijd (s)**: Duur waarin de stroom tijdens elke puls aan blijft.
        - **Stroom uit-tijd (s)**: Duur waarin de stroom tijdens elke puls wordt onderbroken.

#### Pitstops en racetijd bij analoge brandstof

Om te voorkomen dat tijd in de pitstraat wordt gezien als een extreem langzame ronde (wat het berekende verbruik onterecht zou verlagen), houdt Race Coordinator AI de **opgebouwde tanktijd** bij. De tijd die stilstaand in de pits wordt doorgebracht, wordt van de totale rondetijd afgetrokken vóór de berekening:

$$\text{Racetijd} = \text{Rondetijd} - \text{Opgebouwde tanktijd}$$

#### Grafische voorbeelden (Analoog)

- **Gelijktijdige modelvergelijking**: Alle 3 vooraf ingestelde wiskundige modellen (**Lineair**, **Kwadratisch** en **Kubisch**) worden gelijktijdig op beide grafieken weergegeven. Het geselecteerde type is vet gemarkeerd met een opvallende gloed, terwijl de overige modellen zichtbaar blijven als gedempte referentielijnen (~40% dekking).
- **Brandstofverbruik per ronde**: Toont het exacte verbruik over het hele rondetijdspectrum (van Snelste tijd tot Langzaamste tijd). In de modus Aangepaste curve maken handgrepen en herstelknoppen directe aanpassingen mogelijk terwijl de 3 basismodellen zichtbaar blijven ter referentie.
- **Tijd tot pitstop**: Schat de totale racetijd (of aantal ronden) tot de tank leeg is bij een constant rondetempo voor alle modellen.
- **Interactieve legenda en zichtbaarheid**: Klik met de linkermuisknop op een curve in de legenda om deze in of uit te schakelen. Het verbergen van een curve schaalt de grafiekassen dynamisch opnieuw, zodat u resterende curven gedetailleerder kunt inspecteren.
- **Vergelijkende hover-kaarten**: Beweeg over de grafieken om vergelijkende telemetrie te zien voor alle zichtbare curven op het aangewezen punt, compleet met kleurmarkeringen, waarden en een `(Actief)`-indicator op het geselecteerde model.

---

---

## Race-editor - Digitale brandstofsimulatie {: #digital-fuel-simulation }

Digitale brandstof simuleert het verbruik **continu in realtime** op basis van gastelemetrie die door digitale controllers en decoders wordt ver

---

## Seizoensscore {: #season-scoring }

Het uitklapgedeelte Seizoensscore definieert de toekenning van kampioenschapspunten:

- **Punten per positie**: Wijs kampioenschapspunten toe voor elke finishpositie (bijv. 25 voor 1e, 18 voor 2e, etc.).
- **Heat-punten**: Optioneel punten toekennen voor individuele heat-resultaten naast de eindstand.
- **Bonuspunten**:
    - *Snelste ronde*: Extra punten voor de coureur met de snelste ronde van de race.
    - *Pole position*: Bonuspunten voor de beste kwalificatiepositie.
    - *Meeste ronden aan de leiding*: Bonuspunten voor de coureur die de meeste ronden aan kop lag.
- **Kampioenschapsaggregatie**: Automatische puntentelling over het hele seizoen met ondersteuning voor schrapresultaten.

---

## Crash and Learn {: #crash-and-learn }

Het uitvouwbare paneel **Crash and Learn (CNL)** configureert regels en straffen voor deslots (crashes) tijdens een race:

- **Crash and Learn inschakelen**: Schakelt crash-detectie in of uit. Indien uitgeschakeld zijn alle onderliggende opties inactief.
- **Automatische crashtijd (seconden)**: Rondetijddrempel in seconden die een automatische crashdetectie activeert. Stel in op `0` om uit te schakelen.
- **Maximaal aantal crashes**: Toegestaan aantal crashes vóór diskwalificatie (DQ). Bijvoorbeeld bij `3` wordt een rijder bij de 4e crash gediskwalificeerd.
- **Heat pauzeren bij crash**: Activeert automatisch een gele vlag (pauze) bij een automatische crash of bij gebruik van een baancallknop.
- **Meerdere crashes per ronde toestaan**: Staat meerdere crashes in dezelfde ronde toe als de crashtijd opnieuw verstrijkt.
- **Crashes elke heat resetten**: Zet het crashaantal van elke rijder bij aanvang van elke heat op `0`.
- **Diskwalificatie elke heat resetten**: Heft de diskwalificatie op bij de volgende heat en zet de crashes weer op `0`.
- **Rondestraf per crash**: Aantal ronden dat per crash in mindering wordt gebracht.
- **Tijdstraf per crash (seconden)**: Straftijd in seconden die aan de totale heattijd wordt toegevoegd per crash.
- **Scorepercentage bij diskwalificatie**: Percentage van de score dat behouden blijft bij diskwalificatie (standaard `100%`). Gediskwalificeerde rijders eindigen onder niet-gediskwalificeerde rijders.

---

## Technische keuring {: #tech-inspection-flags }

Het onderdeel **Technische keuring** markeert in de race-uitslag racers die misschien een technische keuring waard zijn, voor clubs die auto's in beperkte klassen controleren. Een gemarkeerde racer krijgt een **tech-vlag** in de laatste kolom van de race-uitslag: een zwarte vlag met een oranje bol, zoals de vlag die in de autosport een auto de pits in roept; ga er met de muis op staan om te zien welke regel afging en met hoeveel. Het staat standaard uit, omdat op een thuisbaan vaak één racer een ronde voorligt.

- **Markeer racers voor een technische keuring in de uitslag**: zet de markeringen aan. Uit zijn de regels hieronder niet actief.
- **Toon de markeringen ook na elke heat**: standaard uit: de markeringen verschijnen pas als de race voorbij is, zodat een racer een markering niet ziet aankomen en in de laatste heat gas terugneemt. Zet het aan om ze ook na elke heat te tonen, op basis van de stand tot dan.
- **De leider ver voor op de 2e**: markeert de leider als de voorsprong op nummer 2 minstens dit deel van de race is (standaard `4`%). In een race van 60 ronden is 3 ronden 5%, zodat races van 40 en 60 ronden dezelfde instelling gebruiken. In dezelfde ronde wordt het tijdsverschil gedeeld door de gemiddelde ronde van nummer 2. Gaten verderop in het veld zijn voor de regel voor een groot gat.
- **Snelste ronde veel sneller dan de rest**: markeert de racer met de snelste ronde als die de op één na snelste ronde met minstens de marge verslaat. Kies een **Niveau**: **Mild** (2,0% sneller), **Gemiddeld** (1,5%, de standaard) of **Streng** (0,75%). Een lager percentage is strenger. Een percentage werkt op korte en lange banen hetzelfde. Met **Eigen %** en **Eigen seconden** vul je zelf een marge in. Een snelste ronde onder 60% van de eigen mediane ronde telt niet mee: een gemiste of dubbele detectie heeft die ronde ingekort.
- **Kopgroep los van het veld**: markeert de kopgroep (2 tot en met de **Grootste groep**, standaard `3`) als de laatste ervan minstens dit deel van de race voorligt op de volgende racer (standaard `4`%).
- **Groot gat in de bovenste plaatsen**: markeert een racer in de bovenste plaatsen (tot de **Grootste groep**) die minstens dit deel van de race voorligt op de volgende racer (standaard `6`%), gemeten in de gemiddelde ronde van beide racers. Verderop in het veld is een snelle auto voor een langzame geen reden voor een keuring.
- **Racers nodig voor kopgroep en groot gat**: de regels voor de kopgroep en een groot gat gelden alleen met minstens zoveel racers (standaard `6`). In een klein veld komen de gaten vooral door rijvaardigheid.
- **Veel sneller dan in eigen eerdere races**: markeert een racer wiens mediane ronde minstens zoveel sneller is dan zijn gewone tempo (standaard `8`%). Zijn gewone tempo is de mediaan over zijn laatste 10 eerdere keren in deze race, en de controle begint zodra hij er **Eerdere races nodig** heeft (standaard `3`). Zo valt een nieuwe auto of motor op, ook bij een racer die gewoon snel is. Is het hele veld sneller (een schone baan, meer grip), dan gaat de gewone verbetering van de anderen er eerst af. Teams worden niet gecontroleerd.

Ook de uitslagpagina van de racer (klik op de naam in de race-uitslag) toont de tech-vlag. Gaat de regel voor de snelste ronde af, dan krijgt die ronde zelf de tech-vlag in de rondelijst, op de pagina van de racer en in de heat-uitslag.

Het racescherm toont de tech-vlag standaard niet. Wil je hem erbij, zet dan met de UI-editor het onderdeel **Tech-vlag (keuring)** in een baankolom, bijvoorbeeld in een hoek van het rondetal. Hij verschijnt dan zodra de race voorbij is, zodat een official de auto apart kan zetten voor de keuring. Met **Toon de markeringen ook na elke heat** verschijnt hij ook na elke heat en blijft hij staan tot de volgende heat start. Tijdens een heat wordt hij nooit getoond, omdat de gaten verspringen terwijl racers over de streep komen.

De markeringen wijzen alleen op cijfers die een blik waard zijn; ze veranderen de uitslag niet.

---

## Raceconfiguratie exporteren & importeren {: #race-config-export-import }

De werkbalk van de Race Editor biedt mogelijkheden om configuraties te exporteren en importeren:

- **Configuratie exporteren**: Exporteert de huidige raceconfiguratie (puntentelling, rotatieformaten, brandstofsimulaties, startopties en seizoenspuntschema's) naar een `.rccfg.zip`-bestand.
- **Configuratie importeren**: Hiermee selecteert u een `.rccfg.zip`-bestand. Als er al een race met dezelfde naam bestaat, kunt u de bestaande **Overschrijven** of importeren met een automatisch hernoemd achtervoegsel (`<naam>_1`). Let op: voltooide racepakketten (`.rcpack`) die via de Seizoenseditor of de Racegeschiedenis worden geïmporteerd, importeren en reconciliëren ook automatisch hun onderliggende raceconfiguratie met dezelfde conflictresolutie-opties (**Automatisch hernoemen**, **Overschrijven** of **Bestaande gebruiken**).
---

## Afbeeldingen {: #media-images }

De sectie **Afbeeldingen** configureert alle visuele race-items (vlaggen, startlampen, brandstofmeter), die automatisch worden overgenomen door geopende nevenvensters:

- **Afbeeldingen & Audio kopiëren / plakken**: Kopieer afbeeldingen en audio-instellingen eenvoudig tussen verschillende raceconfiguraties.

---

## Audio {: #media-audio }

De sectie **Audio** configureert systeembrede racegeluiden, TTS-meldingen en audiosets voor deze race. Kies in de bewerkingsmodus **Alles op Geen zetten** om alle race-audio-slots in één keer te dempen.

---

## Coureuraudio-overschrijvingen {: #media-driver-audio }

De sectie **Coureuraudio-overschrijvingen** biedt exact dezelfde coureurspecifieke geluidsoverschrijvingen (ronden, records, koploperwisselingen, straffen, brandstof, drift) als de [Layout-editor](layout-editor.nl.md#driver-audio), op raceniveau:

- **Standaard overerven**: Lege slots erven automatisch het profiel uit de [Coureureditor](driver-editor.nl.md).
- **Voorrangsregels (`Coureur < Race < Lay-out`)**: Race-overschrijvingen gelden voor de geopende lay-out en nevenvensters, tenzij die lay-out zelf een slot instelt; in dat geval heeft de lay-out per slot voorrang.
- **Bulkacties**: Kies in de bewerkingsmodus **Alles op Geen zetten** om alle coureur-audio-slots voor de race te dempen, of **Alles resetten** om alle overschrijvingen te wissen.
