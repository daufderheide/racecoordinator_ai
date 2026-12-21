# Audiosysteem

Race Coordinator AI beschikt over een intelligente tweekanaals audio-engine die rijke geluidseffecten, dynamisch gesproken commentaar en cruciale raceleidingsmeldingen levert zonder storende overlap of gemiste signalen.

---

## Tweekanaals Audio-architectuur

De audio-engine scheidt geluid in twee afzonderlijke kanalen:

```
                      ┌────────────────────────────────────────┐
                      │            Audio Dispatcher            │
                      └───────────────────┬────────────────────┘
                                          │
                  ┌───────────────────────┴───────────────────────┐
                  ▼                                               ▼
     ┌────────────────────────┐                      ┌────────────────────────┐
     │  Geluidseffecten (SFX) │                      │     Spraakberichten    │
     │  (Korte Niet-Verbale)  │                      │    (TTS & Commentaar)  │
     └────────────┬───────────┘                      └────────────┬───────────┘
                  │                                               │
                  ▼                                               ▼
        Polyfone Weergave                            Eén Prioritaire Stem
    (Gelijktijdige weergave)                         ("Afspelen, Voorrang,    
                  │                                         Negeren")         
                  │◄─────────── Automatische Volumeverlaging ─────┤
                  │ (SFX worden automatisch gedempt naar 20%      │
                  │   volume terwijl er een spraakbericht klinkt) │
```

### 1. Geluidseffecten (SFX)
- **Onderdelen:** Korte, niet-verbale tonen zoals rondesignalen (`default_beep`), voorbijrijgeluiden (`default_driveby`) of belsignalen.
- **Polyfone Weergave:** Geluidseffecten spelen direct af via HTML5-audio. Als meerdere wagens tegelijk over de finishlijn rijden, klinkt voor elke wagen tegelijk het eigen rondesignaal zonder elkaar af te kappen.
- **Automatische Demping (Audio Ducking):** Wanneer er een spraakbericht wordt uitgesproken, wordt het volume van gelijktijdige geluidseffecten automatisch gedimd naar **20%**. Zodra de stem klaar is, herstelt het SFX-volume direct naar 100%.

### 2. Gesproken Meldingen (Voice Callouts)
- **Onderdelen:** Tekst-naar-spraak (TTS) en opgenomen gesproken audiobestanden (commentaar, gele vlag sirenes, pitstopmeldingen en aftellingen).
- **Enkele Stem:** Gestuurd via de **"Afspelen, Voorrang of Negeren"**-logica zodat stemmen nooit door elkaar heen praten.

---

## Het Prioriteitssysteem

Tijdens een race gebeuren er veel dingen gelijktijdig. Race Coordinator AI hanteert een hiërarchie met 5 prioriteitsniveaus:

### Prioriteitsniveaus

| Niveau | Gewicht | Typische Gebeurtenissen | Gedrag bij Gelijktijdigheid |
| :--- | :---: | :--- | :--- |
| **`critical`** (Kritiek) | 5 | Overtreding minimale rondetijd (`audio.min_lap_time`). | **Onderbreekt** actieve `urgent`-meldingen en alle lagere prioriteiten direct (inclusief gele-vlag-audio). Wanneer **Pauze bij minimale rondetijd** de race automatisch pauzeert, onderdrukt dit geluid `audio.yellowflag` zodat niet beide geluiden afspelen. Negeert de pauze tussen berichten direct. |
| **`urgent`** (Urgent) | 4 | Gele vlag, heat afgelopen, race afgelopen, valse start, drift-ronde, pitstop, brandstofwaarschuwingen (waarschuwing, kritiek, leeg), startaftelling groen / START (`audio.countdown`), **Witte vlag / Laatste ronde** (`audio.laps_left` met resterende ronden <= 1, bijv. "Laatste ronde" of 0 resterend "Leider gefinisht") en **Kritieke resterende tijd** (`audio.seconds_left` met resterende seconden <= 5s, bijv. "Nog 3 seconden / Witte vlag - maak je ronde af"). | **Onderbreekt** lagere prioriteiten direct. Als er al een urgent bericht klinkt, worden nieuwe urgente berichten in de **Urgente Wachtrij** geplaatst in plaats van genegeerd. Negeert de pauze tussen berichten direct. |
| **`high`** (Hoog) | 3 | Absoluut baanrecord, baanvakrecord, nieuwe raceleider, beste raceronde, **Heat-tijd / Resterende seconden** (`audio.seconds_left` met resterende seconden > 5s of verstreken, bijv. 15s, 30s, 60s), **Halverwege** (`audio.seconds_left.halfway`). | **Onderbreekt** berichten van niveau `normal` of `low`. Doorbreekt de pauze tussen berichten als het spraakkanaal vrij is. Indien in de wachtrij geplaatst terwijl een bericht van gelijke of hogere prioriteit klinkt, komt het in de sequentiële **Berichtenwachtrij** om na de actieve stem te spelen in plaats van te worden genegeerd. |
| **`normal`** (Normaal) | 2 | Rondetelling leider / Resterende ronden (`audio.laps_left` met resterende ronden > 1 of verstreken, bijv. "Nog 10 ronden"), Resterende seconden automatische start (`audio.auto_start`, bijv. "Heat start over 30 seconden"), Resterende seconden automatische doorgang (`audio.auto_advance`), beste heatronde, beste baandeelronde, nieuwe heatleider, persoonlijk record van de rijder (in TTS-modus). | **Onderbreekt** berichten van niveau `low`. Kan in de sequentiële berichtenwachtrij worden geplaatst, of worden genegeerd als een niet-gewachtrijd bericht arriveert terwijl een `urgent`, `high` of ander `normal` bericht klinkt. |
| **`low`** (Laag) | 1 | Standaard rondemelding van de rijder (in TTS-modus). | Speelt alleen als er geen andere stem actief is. Kan in de wachtrij worden geplaatst met automatische deduplicatie per rijder/spoor zodat bij snelle ronden alleen de nieuwste tijd wordt gemeld. Wordt direct **onderbroken** zodra er een melding van een hoger niveau binnenkomt. |

### Regels bij Conflicten

1. **Voorrang (Preemption):** Heeft een inkomende gebeurtenis een hogere prioriteit dan het actieve spraakbericht, dan stopt het huidige bericht direct en begint het nieuwe bericht met hogere prioriteit.
2. **Urgente Doorbraak en Wachtrij:** In tegenstelling tot lagere niveaus zijn `urgent` meldingen cruciaal voor de raceveiligheid en wedstrijdleiding. Een `urgent` melding doorbreekt direct de stempauze van 500 ms en onderbreekt elke actieve stem met een lagere prioriteit. Als er een urgente melding binnenkomt terwijl een andere urgente melding spreekt, komt deze in de **Urgente Wachtrij** en speelt af zodra het actieve urgente bericht is voltooid.
3. **Hoge Prioriteit Doorbraak bij Vrij Kanaal:** Als het spraakkanaal vrij is maar de stempauze van 500 ms nog loopt, doorbreken berichten met `high` prioriteit (mijlpalen, halverwege, resterende seconden) deze pauze direct voor maximale alertheid.
4. **Sequentiële Wachtrij vs Direct Negeren:** Niet-urgente gesproken meldingen (zoals tijdsaankondigingen, gewachtrijde rondecommentaren en standaard rondetijden) maken gebruik van de **Berichtenwachtrij**. Als er een stem spreekt, wachten inkomende berichten netjes in de wachtrij en spelen af zodra de actieve stem en de stempauze voorbij zijn, zodat er geen aankondigingen verloren gaan.
5. **Deduplicatie in de Wachtrij:** Om gesproken commentaar actueel en overzichtelijk te houden zonder achterstanden:
   - **Timer- en aftelberichten** (`widgetType: "timer"`, `widgetType: "countdown"`) vervangen automatisch eerdere nog wachtende tijdsaankondigingen (bijvoorbeeld: "nog 10 seconden" vervangt een nog wachtende "nog 15 seconden").
   - **Rondemeldingen van rijders** (`widgetType: "lane-view"`) vervangen automatisch eerdere wachtende rondetijden van dezelfde rijder of hetzelfde spoor.
6. **Witte Vlag en Urgentie van de Laatste Ronde:** In wedstrijden is de witte vlag (1 ronde te gaan of <= 5 seconden resterend) cruciaal. Zelfs als een rijder een ronde voltooit die een mijlpaal triggert (zoals een snelste ronde of leiderswissel), zorgt de `urgent` prioriteit van de witte vlag ervoor dat deze wint bij gelijktijdigheid en elk actief routineus rondespraakbericht direct onderbreekt.
7. **Pauze tussen Berichten (Callout Spacing):** Na elk gesproken bericht wordt een korte stilte ingelast voordat een volgend niet-urgent bericht mag starten, waardoor spraak natuurlijk en verstaanbaar blijft. Urgente meldingen negeren deze pauze onmiddellijk.

### Prioriteit en Terugvaloptie bij Mijlpalen (Milestone Priority & Fallback)

Rijdt een deelnemer een ronde die een of meer mijlpalen activeert (zoals een baanrecord, beste ronde in de heat of leiderswissel):

1. **Prioriteitscascade bij gelijktijdige gebeurtenissen:** Mijlpaalgeluiden worden beoordeeld in strikte prioriteitsvolgorde (Baanrecord -> Baanrecord per spoor -> Nieuwe raceleider -> Nieuwe heatleider -> Snelste raceronde -> Snelste raceronde per spoor -> Snelste heatronde -> Persoonlijk record). Als het geluid met de hoogste prioriteit is ingesteld op `none` (of niet geconfigureerd), gaat het systeem naar het volgende geluid met de hoogste prioriteit dat tijdens die ronde is getriggerd en speelt dat af indien geconfigureerd.
2. **Genegeerde meldingen bij bezet spraakkanaal:** Wordt een geselecteerde spraakmelding **genegeerd** omdat een melding met hogere prioriteit klinkt (of tijdens een spraakpauze), dan worden er voor die ronde geen verdere spraakmeldingen geprobeerd. In plaats daarvan valt het systeem direct terug op het **persoonlijk recordgeluid** (indien PR-ronde) of het **standaard rondesignaal**.
3. **Polyfone SFX-terugval:** Is dit reservegeluid een geluidseffect (SFX), dan speelt dit polyfoon af, zodat de rijder altijd direct akoestische bevestiging krijgt bij de finishlijn.

---

## Audio-configuratieopties

Globale instellingen vindt u in de **UI Editor** onder het gedeelte **Audio-instellingen**:

### Hoofdvolume (Master Volume)
- **Bereik:** 0% tot 100% (Standaard: `100%`)
- **Beschrijving:** Bepaalt het maximale volume voor de gehele toepassing, zowel voor effecten als spraak.

### Time-out Urgente Wachtrij (TTL)
- **Opties:** `3 seconden`, `5 seconden (Standaard)`, `10 seconden`
- **Beschrijving:** Maximale bewaartijd voor een urgent bericht in de wachtrij. Verlopen meldingen worden gewist om achterhaalde waarschuwingen te voorkomen.

### Tussenruimte Berichten (Spraakpauze)
- **Opties:** `Geen (0s)`, `Kort (500ms - Standaard)`, `Normaal (1000ms)`, `Ontspannen (1500ms)`
- **Beschrijving:** Minimale stilte tussen opeenvolgende gesproken berichten. Urgente meldingen omzeilen deze pauze onmiddellijk.

---

## Tekst-naar-Spraak (TTS) Configuratie

Race Coordinator AI maakt gebruik van de ingebouwde Web Speech API van de browser, waardoor spraak zonder vertraging en zonder internetverbinding lokaal wordt gegenereerd.

### TTS-Spraakparameters

| Instelling | Bereik / Opties | Standaard | Beschrijving |
| :--- | :--- | :---: | :--- |
| **TTS-stem** | Browser- / Systeemstemmen | `-- Systeemstandaard --` | Selecteert de geïnstalleerde spraakstem (inclusief taalcodes zoals `nl-NL`, `en-US`). |
| **Spraaksnelheid (Rate)** | `0.1x` tot `2.0x` | `1.0x` | Regelt de spreeksnelheid. Een iets hogere snelheid (`1.1x`–`1.3x`) is prettig op snelle banen. |
| **Toonhoogte (Pitch)** | `0.0x` tot `2.0x` | `1.0x` | Past de toonhoogte van de stem aan. |
| **TTS-volume** | `0%` tot `100%` | `100%` | Eigen volume voor spraak, geschaald door het Hoofdvolume (`masterVolume * ttsVolume`). |
| **Stem Testen** | Knop | — | Laat direct een voorbeeldzin horen met de huidige instellingen. |

### Dynamische TTS-Variabelen

TTS-teksten ondersteunen dynamische variabelen tussen `{...}` of `${...}`:
- `{driver.name}`, `{driver.nickname}`: Naam en bijnaam van de rijder.
- `{driver.lastLapTime}`, `{driver.bestLapTime}`: Rondetijden (afgerond op 3 decimalen).
- `{driver.totalLaps}` / `{driver.lapCount}`: Aantal voltooide ronden.
- `{driver.gapLeader}`, `{driver.gapPosition}`: Verschil met de leider of voorganger.
- `{race.name}`, `{track.name}`, `{heat.number}`: Race-informatie.

Raadpleeg de [Tekst-naar-Spraak (TTS) Handleiding](tts.md) voor meer voorbeelden.

---

## Audiorelevantie en Schermfiltering

Bij opstellingen met meerdere beeldschermen (hoofdscherm, rijdersstations, pitmonitors) zorgt **Audiorelevantie** ervoor dat niet elk scherm alle geluiden tegelijk laat horen.

### 1. Audio-associaties (Audio Associations)
Elk geluid bevat contextgegevens:
- **`widgetType`**: Functiedomein (`'lane-view'`, `'countdown'`, `'timer'`, `'flag'`).
- **`laneIndex`**: Baannummer (0-gebaseerd).
- **`driverId`**: Uniek ID van de rijder.

### 2. Schermfiltering op het Hoofdscherm
- **Baanweergave (`lane-view`):** Bevat het actieve scherm geen baan-widget, dan worden rijder-rondesignalen gedempt.
- **Aftelling (`countdown`):** Zonder aftel-widget worden startpiepjes gedempt.
- **Timer (`timer`):** Zonder timer-widget worden tijdsmeldingen gedempt.
- **Vlaggen (`flag`):** Zonder vlag-widget worden gele vlag- en finishsignalen gedempt.

### 3. Rijdersstations in Beperkte Modus (`scoped`)
Op een rijdersstation (`/driver-station/:lane`):
- Werkt het filter in de **`scoped`**-modus.
- Klinken alleen de signalen, records en brandstofmeldingen van de **toegewezen rijder**.
- Geluiden van concurrenten worden gefilterd om de rijder niet af te leiden.
- Algemene racegebeurtenissen (startsignaal, gele vlag, einde heat) blijven hoorbaar.
- **Audio-activering op mobiele apparaten**: Op mobiele telefoons en tablets (zoals bij het scannen van de QR-code van het rijdersstation met een iPhone of Android-apparaat) vereist de browserbeveiliging een eerste tik op het scherm om audio en spraak in te schakelen. Er verschijnt een melding (**Tik op het scherm om audio in te schakelen**) totdat erop wordt getikt. Daarna houdt Race Coordinator AI een actieve audiosessie in stand zodat alle volgende ronde-aankondigingen zonder extra tikken worden afgespeeld. Zorg er bij iPhones voor dat de fysieke stilschakelaar is uitgeschakeld.

### 4. Gescheiden Audio-engines per Tabblad
Elk venster gebruikt een eigen `AudioService`-instantie (`providers: [AudioService]`). Geluid op een rijdersstation interfereert nooit met de wedstrijdleiding.

---

---

## Volledige Audio-resourcecatalogus

De onderstaande tabellen geven een gedetailleerd overzicht van alle audiogebeurtenissen in Race Coordinator AI, inclusief geluidstype (niet-verbaal geluidseffect vs. gesproken spraakbericht), prioriteitsniveau en schermbereik.

### Rijdersaudiogebeurtenissen (Geconfigureerd in de Rijders Editor)

| Rijdersaudiogebeurtenis | Wanneer afgespeeld | Standaard Bestand / Asset | Geluidstype | Prioriteitsniveau | Relevantie & Schermweergave |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Ronde Geluid** | Wordt afgespeeld bij elke reguliere ronde (of als fallback als een mijlpaalgeluid wordt overgeslagen of niet beschikbaar is). | `default_beep` | **SFX** (Preset) / **Spraakbericht** (TTS) | `low` (Gewicht 1 bij TTS; Polyfoon bij preset-SFX) | `lane-view`: Klinkt op het Hoofdscherm (indien Baan-widget aanwezig) en op het Rijdersstation van die specifieke baan/rijder. |
| **Persoonlijk Beste Ronde Geluid** | Wordt afgespeeld wanneer de rijder diens snelste ronde in de huidige heat of sessie neerzet. | `default_driveby` | **SFX** (Preset) / **Spraakbericht** (TTS) | `normal` (Gewicht 2 bij TTS; Polyfoon bij preset-SFX) | `lane-view`: Klinkt op het Hoofdscherm (indien Baan-widget aanwezig) en op het Rijdersstation van die specifieke baan/rijder. |
| **Race Beste Ronde Geluid** | Wordt afgespeeld bij de snelste ronde over alle heats en sporen van de huidige race. | `default_best_race_lap` | **Spraakbericht** | `high` (Gewicht 3) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Race Baan Beste Ronde Geluid** | Wordt afgespeeld bij de snelste ronde op dat specifieke spoor tijdens de huidige race. | `default_best_race_lane_lap` | **Spraakbericht** | `normal` (Gewicht 2) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Heat Beste Ronde Geluid** | Wordt afgespeeld bij de snelste ronde onder alle rijders in de actieve heat. | `default_best_heat_lap` | **Spraakbericht** | `normal` (Gewicht 2) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Geluid nieuwe raceleider** | Wordt afgespeeld wanneer een rijder de leiding in het algemeen raceklassement overneemt. | `default_new_race_leader` | **Spraakbericht** | `high` (Gewicht 3) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Geluid nieuwe heatleider** | Wordt afgespeeld wanneer een rijder de leiding in de actieve heat overneemt. | `default_new_heat_leader` | **Spraakbericht** | `normal` (Gewicht 2) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Algemeen Baanrecord Ronde Geluid** | Wordt afgespeeld wanneer het absolute baanrecord over alle sporen en eerdere races wordt verbroken. | `default_record_lap` | **Spraakbericht** | `high` (Gewicht 3) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Baanrecord per Spoor Ronde Geluid** | Wordt afgespeeld wanneer het historische baanrecord voor dat specifieke spoor wordt verbroken. | `default_record_lane_lap` | **Spraakbericht** | `high` (Gewicht 3) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Pit In Geluid** | Wordt afgespeeld wanneer de auto de pitstraat of tankzone binnenrijdt. | `default_pit_in` | **Spraakbericht** | `urgent` (Gewicht 4) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Brandstofniveau Geluiden** | Wordt afgespeeld wanneer de brandstof daalt naar waarschuwings-, kritiek- of leegdrempels. | `default_fuel_level` (Audioset) | **Spraakbericht** | `urgent` (Gewicht 4) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Valse Start Geluid** | Wordt afgespeeld wanneer een valse start of overtreding bij de start wordt gedetecteerd. | `default_penalty` | **Spraakbericht** | `urgent` (Gewicht 4) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |
| **Drift-ronde geluid** | Wordt afgespeeld wanneer een auto bij uitgeschakelde baanstroom binnen het drifttijd-venster over de finishlijn uitrolt. | TTS (`Drift lap for {driver.nickname}`) | **Spraakbericht** | `urgent` (Gewicht 4) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. |

### Thema-audiogebeurtenissen (Geconfigureerd in de Thema Editor)

| Audioslot | Standaardsleutel | Geluidstype | Prioriteitsniveau | Relevantie & Schermweergave |
| :--- | :--- | :--- | :---: | :--- |
| **Startaftelling** | `audio.countdown` | **Spraakbericht** / Audioset | `urgent` | `countdown`: Klinkt op het Hoofdscherm (indien Aftel-widget aanwezig) en op alle Rijdersstations. |
| **Groen Licht / START** | `audio.countdown.green` | **Spraakbericht** / Signaaltoon | `urgent` | `countdown`: Klinkt op het Hoofdscherm (indien Aftel-widget aanwezig) en op alle Rijdersstations. |
| **Gele Vlag** | `audio.yellowflag` | **Spraakbericht** (Waarschuwingssirene) | `urgent` (Gewicht 4) | `flag`: Klinkt op het Hoofdscherm (indien Vlag-widget aanwezig) en op alle Rijdersstations. |
| **Resterende Seconden Automatische Start** | `audio.auto_start` | **Spraakbericht** / Audioset (Standaard: TTS) | `normal` (Gewicht 2) | `timer`: Klinkt op het Hoofdscherm (indien Timer-widget aanwezig) en op alle Rijdersstations. |
| **Heat-tijd / Resterende Seconden** | `audio.seconds_left` | **Spraakbericht** / Audioset | `urgent` (Gewicht 4, <= 5s resterend / Witte vlag); `high` (Gewicht 3, > 5s resterend of verstreken) | `timer`: Klinkt op het Hoofdscherm (indien Timer-widget aanwezig) en op alle Rijdersstations. Kondigt resterende of verstreken seconden van de heat aan; resterende tijden <= 5s worden als urgent behandeld om te garanderen dat de witte vlag / finish-waarschuwing klinkt. |
| **Rondetelling Leider / Resterende Ronden** | `audio.laps_left` | **Spraakbericht** / Audioset | `urgent` (Gewicht 4, <= 1 ronde resterend / Witte vlag / Leider gefinisht); `normal` (Gewicht 2, > 1 ronde resterend of verstreken) | `timer`: Klinkt op het Hoofdscherm (indien Timer-widget aanwezig) en op alle Rijdersstations. Kondigt resterende ronden voor de leider aan; een waarde van 1 meldt de witte vlag (urgent) en 0 meldt wanneer de leider het aantal ronden heeft bereikt (bijv. "Leider gefinisht" in races met uitrijden toegestaan). |
| **Halverwege** | `audio.seconds_left.halfway` | **Spraakbericht** | `high` (Gewicht 3) | `timer`: Klinkt op het Hoofdscherm (indien Timer-widget aanwezig) en op alle Rijdersstations bij het bereiken van de helft van de heat (op basis van tijd of wanneer de leider de helft van het aantal ronden heeft voltooid). |
| **Heat Beëindigd** | `audio.heat_over` | **Spraakbericht** | `urgent` (Gewicht 4) | `flag`: Klinkt op het Hoofdscherm (indien Vlag-widget aanwezig) en op alle Rijdersstations. |
| **Resterende Seconden Automatische Doorgang** | `audio.auto_advance` | **Spraakbericht** / Audioset (Standaard: TTS) | `normal` (Gewicht 2) | `timer`: Klinkt op het Hoofdscherm (indien Timer-widget aanwezig) en op alle Rijdersstations. |
| **Race Beëindigd** | `audio.race_over` | **Spraakbericht** | `urgent` (Gewicht 4) | `flag`: Klinkt op het Hoofdscherm (indien Vlag-widget aanwezig) en op alle Rijdersstations. |
| **Minimale Rondetijd** | `audio.min_lap_time` | **Spraakbericht** | `critical` (Gewicht 5) | `lane-view`: Klinkt op het Hoofdscherm en op het Rijdersstation van die specifieke baan/rijder. Heeft voorrang boven `audio.yellowflag` en onderdrukt deze wanneer **Pauze bij minimale rondetijd** de race automatisch pauzeert. |

---

## Audiosets en Triggermodi

Een **Audioset** is een samengesteld audio-asset dat een verzameling geluidsbestanden of tekst-naar-spraak meldingen bevat die zijn gekoppeld aan numerieke drempelwaarden. Audiosets worden gebruikt in 5 thema-slots en bij de brandstofinstellingen:

1. **Startaftelling (`audio.countdown`):** Reekstonen en hoorns voorafgaand aan de start.
2. **Resterende seconden automatische start (`audio.auto_start`):** Gesproken meldingen voor aanvang van een heat.
3. **Heat-tijd / Resterende seconden (`audio.seconds_left`):** Tijdsmeldingen tijdens tijdgebonden heats.
4. **Rondetelling leider / Resterende ronden (`audio.laps_left`):** Rondemeldingen tijdens rondegebonden heats.
5. **Resterende seconden automatische doorgang (`audio.auto_advance`):** Meldingen tussen heats voor automatische doorgang.
6. **Brandstofniveau-geluiden (`fuelLevelAudio`):** Waarschuwings-, kritieke en voltankgeluiden op basis van percentages.

### Triggermodi: Resterend vs. Verstreken
Elke vermelding in een Audioset definieert een **Triggermodus**:

*   **Resterend (Aftellen):** Wordt geactiveerd naarmate de race het einde of de tijdslimiet nadert (bijv. 10 resterende ronden, 30 seconden resterend). Dit is de standaardmodus voor aftellingen.
*   **Verstreken (Optellen):** Wordt geactiveerd naarmate de race vordert vanaf de start (bijv. 10 voltooide ronden, 30 verstreken seconden).

### Dubbele triggers met identieke numerieke waarden
Race Coordinator AI ondersteunt het configureren van twee vermeldingen in dezelfde Audioset met exact dezelfde numerieke waarde (bijv. waarde `10`):
- Een vermelding geconfigureerd als **Verstreken** klinkt wanneer de leider 10 ronden of seconden vanaf de start bereikt.
- Een vermelding geconfigureerd als **Resterend** klinkt wanneer de leider nog 10 ronden of seconden te gaan heeft tot de finish.

### Natuurlijke raceverloop-voorvertoning
Bij het voorbeluisteren van een Audioset in de Asset Manager of Audiokiezer worden de vermeldingen in chronologische racevolgorde afgespeeld:
1. Alle **Verstreken** vermeldingen spelen eerst in oplopende volgorde (0 → N).
2. Alle **Resterend** vermeldingen spelen vervolgens in aflopende aftelvolgorde (N → 0).

---

## Waar Audio Wordt Geconfigureerd

| Onderdeel | Wat u hier kunt instellen |
| :--- | :--- |
| **UI Editor -> Audio-instellingen** | Hoofdvolume, time-out urgente wachtrij, tussenruimte berichten, TTS-stem, snelheid, toonhoogte, TTS-volume en testknop. |
| **Thema Editor** | Systeemgeluiden: startaftelling, groen licht, gele vlag sirene, resterende tijd, halverwege, einde heat, einde race en minimumtijd. |
| **Rijders Editor** | Rijderspecifieke geluiden: Ronde Geluid, Persoonlijk Beste Ronde Geluid, Race Beste Ronde Geluid, Race Baan Beste Ronde Geluid, Heat Beste Ronde Geluid, Geluid nieuwe raceleider, Geluid nieuwe heatleider, Algemeen Baanrecord Ronde Geluid, Baanrecord per Spoor Ronde Geluid, Pit In Geluid, Brandstofniveau Geluiden, Valse Start Geluid en Drift-ronde geluid. |
| **Asset Manager** | Uploaden en beheren van WAV-, MP3- en OGG-bestanden, en het configureren van audiosets met contextafhankelijke triggerwaarden (seconden, ronden of percentage) met directe voorbeluistering. |
