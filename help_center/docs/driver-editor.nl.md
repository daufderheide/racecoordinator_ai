# Coureureditor

Met de **Coureureditor** kunt u coureurprofielen, bijnamen, avatars en gepersonaliseerde audiomeldingen aanmaken, bekijken en aanpassen.

## Overzicht

De Coureureditor combineert het selecteren en bewerken van coureurs in één overzichtelijke interface:

- **Coureurkiezer**: Dit dropdown-menu bovenaan naast de paginatitel toont alle bestaande coureurs en maakt het eenvoudig om tussen hen te wisselen.
- **Alleen-lezen modus**: Standaard opent de editor in een alleen-lezen modus. De velden zijn vergrendeld om onbedoelde wijzigingen te voorkomen, terwijl geluidsfragmenten wel kunnen worden afgespeeld.
- **Bewerkingsmodus**: Door op het **Bewerken**-icoon (potlood) op de werkbalk te klikken, worden de invoervelden ontgrendeld. Tijdens de bewerkingsmodus is de coureurkiezer vergrendeld om gegevensverlies te voorkomen.
- **Wijzigingen opslaan**: Door op het icoon **Klaar met bewerken** (vinkje) te klikken, worden de wijzigingen gevalideerd, opgeslagen op de server en keert de editor terug naar de alleen-lezen modus.
- **Wijzigingen verwerpen**: Als u de editor verlaat met niet-opgeslagen wijzigingen, vraagt het bevestigingsvenster om akkoord. Bij verwerpen keren alle gegevens terug naar de laatst opgeslagen versie.

### De weg vinden {: #section-menu }

De Coureureditor werkt net als de [Race-editor](race-editor.md): de naam van de coureur, de opgeslagen coureurs en een onderdelenmenu staan in de linkerkolom, en de instellingen zijn kaarten aan de rechterkant, in twee groepen:

- **Coureur:** Profiel, Labels en Clubsync.
- **Geluiden:** Persoonlijke Ronde Geluiden, Race ronde geluiden, Algemeen / Baan Beste Ronde Geluiden en Evenement Geluiden.

Elke kaart toont in de kop een samenvatting van één regel, bijvoorbeeld hoeveel van de geluiden aan staan ("3 van 5 aan"). Klik op de kop van een kaart om die open of dicht te klappen. Klik op een onderdeel in het menu om het te openen en ernaartoe te scrollen; het vak **Onderdeel zoeken** filtert het menu.

De lijst **Opgeslagen coureurs** onder de naam toont al uw coureurs. Klik op een coureur om die te openen; heeft u niet-opgeslagen wijzigingen, dan wordt u eerst iets gevraagd. Bij meer dan zes coureurs verschijnt een filtervak, en de lijst klapt net als het onderdelenmenu in tot één regel.

Met de knop **«** bovenaan de linkerkolom klapt u die in tot een smalle strook, zodat de kaarten de volle breedte krijgen; **»** haalt hem terug. Elke editor met een onderdelenmenu onthoudt deze keuze.

## Werkbalkacties

De bovenste werkbalk biedt de volgende opties:

- **Terug**: Keert terug naar het vorige scherm of de racedaginstellingen.
- **Coureur toevoegen (+)**: Maakt een nieuw coureurprofiel aan en activeert de bewerkingsmodus.
- **Coureur kopiëren**: Dupliceert het geselecteerde profiel naar een nieuwe sjabloon.
- **Bewerken / Klaar**: Schakelt tussen alleen-lezen modus en bewerkingsmodus (sneltoets: Cmd/Ctrl+E).
- **Coureurs importeren**: Opent het dialoogvenster om coureurprofielen, avatars en audio-instellingen te importeren uit externe bestanden.
- **Coureurs exporteren**: Opent het dialoogvenster om coureurs en hun bijbehorende audio- en avatarbestanden te exporteren naar een downloadbaar ZIP-archief in CSV-, Excel- of JSON-formaat.
- **Alles uitvouwen / samenvouwen**: Klapt alle kaarten in één keer open of dicht.
- **Coureur verwijderen**: Verwijdert het geselecteerde coureurprofiel na bevestiging.
- **Help (?)**: Start de interactieve rondleiding door de verschillende onderdelen van de editor.

## Coureurprofiel {: #driver-profile }

De naam van de coureur staat bovenaan de linkerkolom; de kaart **Profiel** bevat de avatar en de bijnaam, en de kaart **Labels** de coureur-labels:

- **Avatar**: Kies een afbeelding of pictogram voor de coureur. Klik in de bewerkingsmodus op de avatar-kiezer om een afbeelding te uploaden of een bestaand bestand te kiezen.
- **Naam**: De volledige officiële naam van de coureur zoals getoond op scoreborden en rapporten.
- **Bijnaam**: Een korte of gesproken naam voor tekst-naar-spraak (TTS) meldingen.
- **Koppel naam & bijnaam**: Indien ingeschakeld, wordt de ingevoerde naam automatisch overgenomen als bijnaam.
- **Coureur-labels**: Wijs kleurgecodeerde labels toe (vergelijkbaar met GitHub-issuelabels) om coureurs in aangepaste groepen te organiseren (zoals "Pro", "Rookie" of "Klasse A"). Coureurs kunnen tot meerdere groepen behoren. Klik in de bewerkingsmodus op **Labels beheren** om labels te maken, bewerken, van kleur te veranderen, verwijderen of toe te wijzen. Op het scherm Racedag-configuratie kunt u beschikbare deelnemers op label filteren om snel startvelden samen te stellen.

## Club Sync-ID {: #club-sync-id }

De kaart **Clubsync** toont de **Club Sync-ID** van de coureur. Elke opgeslagen coureur heeft er een: een globale ID die met zijn races meereist als je club zijn ELO-ratings synchroniseert. Elke pc geeft zijn eigen coureurs een eigen ID. Dezelfde persoon op twee pc's heeft dus twee ID's, en Club Sync voegt ze nooit alleen op naam samen.

- **Kopiëren**: kopieert de ID, om op een andere pc van je club te plakken.
- **Coureur van een andere pc koppelen** (directors, met Club Sync aan): plak de ID van dezelfde coureur van de andere pc en klik **Controleren**. RC AI laat zien van wie die ID is; klik **Koppelen** om er één coureur van te maken. De koppeling gaat met de volgende sync of het volgende USB-bestand naar alle pc's van de club.
- **Ontkoppelen**: haalt een gekoppelde coureur weer los.

De ID is geen wachtwoord: hij staat ook in de gesynchroniseerde racebestanden. Alleen een director kan coureurs koppelen, en alleen voor zijn eigen club.

## Audiomeldingen & Geluiden {: #audio-callouts-sounds }

Configureer aangepaste geluidseffecten of TTS-meldingen voor deze coureur. De groep **Geluiden** heeft vier kaarten; elke kop telt hoeveel van de geluiden aan staan. Kies in de bewerkingsmodus **Alles op Geen zetten** om alle audio-slots van de coureur in één keer te dempen en gebruik **Ongedaan maken** om eerdere instellingen in één stap te herstellen:

### Wat is een vooraf ingesteld geluid (Preset Sound)? {: #preset-sound }

**Vooraf ingesteld geluid (Preset Sound)** speelt **elk willekeurig los geluidsbestand uit Assetbeheer** af — zowel de standaard meegeleverde geluiden (zoals `Beep`, `Driveby` of `Cheer`) **als** eigen geüploade `.wav`-, `.mp3`- of `.ogg`-bestanden in Assetbeheer (of rechtstreeks naar de audiokiezer gesleept).

### Persoonlijke Ronde Geluiden {: #personal-lap-sounds }

- **Rondemelding**: Wordt afgespeeld bij het voltooien van een standaardronde wanneer er geen prioriteitsrecord is.
- **Persoonlijk ronderecord**: Wordt afgespeeld wanneer de coureur zijn beste ronde van de huidige sessie rijdt.

### Race- en heat-rondegeluiden {: #race-lap-sounds }

- **Race ronderecord**: Wordt afgespeeld wanneer de coureur de snelste ronde van de actieve race rijdt.
- **Baanvak ronderecord in race**: Wordt afgespeeld wanneer de coureur de snelste ronde op zijn baanvak neerzet.
- **Heat ronderecord**: Wordt afgespeeld bij de snelste ronde in de huidige heat.
- **Nieuwe raceleider**: Wordt afgespeeld wanneer de coureur de leiding in het algemeen klassement overneemt.
- **Nieuwe heatleider**: Wordt afgespeeld wanneer de coureur de leiding in de heat pakt.

### Algemeen / Baan Beste Ronde Geluiden {: #overall-best-lap-sounds }

- **Algemeen baanrecord**: Wordt afgespeeld wanneer de coureur het all-time baanrecord verbreekt.
- **Algemeen baanvakrecord**: Wordt afgespeeld wanneer de coureur het all-time record voor een specifiek baanvak verbreekt.

### Evenement Geluiden {: #event-sounds }

- **Pitstraat in**: Wordt afgespeeld wanneer de coureur de pitstraat binnenrijdt om bij te tanken.
- **Brandstofniveau**: Gesproken waarschuwingen of geluiden voor brandstofniveaus (bv. Waarschuwing, Laag, Leeg, Vol).
- **Valse start / Straf**: Wordt afgespeeld bij een valse start of straf.
- **Driftronde**: Wordt afgespeeld wanneer een auto bij uitgeschakelde baanstroom binnen het drifttijd-venster over de finishlijn uitrolt.

## Coureurs importeren

Race Coordinator AI ondersteunt het batchgewijs importeren van coureurs uit externe bestanden, inclusief bulkaanmaak, conflictoplossing, aangepaste media en standaardinstellingen voor lege audioslots.

### Ondersteunde bestandsindelingen

- **CSV (`.csv`)**: Door komma's, puntkomma's of tabs gescheiden tekstbestanden. Kolomkoppen worden flexibel gekoppeld (ongevoelig voor hoofdletters, spaties en liggende streepjes).
- **Excel (`.xlsx`, `.xls`)**: Microsoft Excel-werkbladen. Het eerste blad wordt verwerkt op basis van de kolomkoppen.
- **JSON (`.json`)**: Een array van coureurobjecten of een object met een `"drivers"`-array.
- **ZIP-pakket (`.zip`)**: Een ZIP-archief met een gegevensbestand (`drivers.csv`, `drivers.xlsx` of `drivers.json`) samen met bijbehorende audio- (`.wav`, `.mp3`, `.ogg`) en avatar-afbeeldingsbestanden (`.png`, `.jpg`, `.jpeg`).

### Kolom- en veldtoewijzing

De volgende kolommen en JSON-velden worden herkend:

| Veld | Herkende kolomaliassen | Beschrijving | Standaard / Terugval |
| :--- | :--- | :--- | :--- |
| **Naam** | `Name`, `Driver`, `Driver Name`, `Full Name` | Volledige naam van de coureur (verplicht). | Geen (rij-fout indien leeg) |
| **Bijnaam** | `Nickname`, `Nick`, `Callout`, `Display Name` | Korte of gesproken naam voor omroep. | Neemt de **Naam** over indien leeg. Gecontroleerd op duplicaten. |
| **Avatar** | `Avatar`, `Image`, `Avatar URL`, `Photo` | Relatieve bestandsnaam (bijv. `john.png`), mediatitel of URL. | Geen |
| **Standaard audio** | `Default Audio`, `Blank Audio`, `Audio Default` | Instructie voor lege slots: `none` / `muted` of `system` / `default`. | Van bestandsinstructie of modale kiezer |
| **Rondemelding** | `Lap Audio`, `Lap Sound`, `Lap`, `Lap Callout` | Geluid afgespeeld bij het voltooien van een ronde. | Standaard volgens audiomodus |
| **Persoonlijk record** | `Personal Best Audio`, `PB Audio`, `Personal Best`, `PB` | Geluid bij een nieuw persoonlijk ronderecord. | Standaard volgens audiomodus |
| **Baanrecord** | `Track Record Audio`, `Track Record`, `Record Audio` | Geluid bij het verbreken van het baanrecord. | Standaard volgens audiomodus |
| **Leider in de race** | `Race Lead Audio`, `Race Leader`, `Leader Audio` | Geluid bij het overnemen van de leiding in de race. | Standaard volgens audiomodus |
| **Minimale rondetijd**| `Min Lap Time Audio`, `Min Lap`, `Under Min Lap` | Geluid bij rijden onder de minimale rondetijd. | Standaard volgens audiomodus |
| **Driftronde** | `Drift Lap Audio`, `Drift Audio`, `Drift Sound` | Geluid tijdens een driftronde. | Standaard volgens audiomodus |
| **Valse start** | `False Start Audio`, `False Start`, `Penalty Audio` | Geluid bij een valse start of tijdstraf. | Standaard volgens audiomodus |
| **Pitstraat in** | `Pit In Audio`, `Pit In`, `Pit Stop` | Geluid bij binnenrijden van de pitstraat. | Standaard volgens audiomodus |
| **Brandstofwaarschuwing** | `Fuel Warning Audio`, `Fuel Warning`, `Low Fuel` | Geluid bij laag brandstofpeil. | Standaard volgens audiomodus |
| **Brandstof op** | `Fuel Out Audio`, `Fuel Out`, `Out of Fuel` | Geluid wanneer het voertuig zonder brandstof stilvalt. | Standaard volgens audiomodus |

### Syntaxis voor audioslots

Audiowaarden kunnen in de volgende indelingen worden opgegeven:
- **`none`** of **`off`** / **`mute`**: Slot is gedempt (geen geluid).
- **`tts:<tekst>`** of **`${nickname} neemt de leiding`**: Tekst-naar-spraakmelding (TTS). Accolades `{nickname}` en `${driver}` worden ondersteund.
- **`preset:<geluid>`**: Kiest een geluidsbestand uit Assetbeheer — zowel standaardgeluiden als eigen geüploade bestanden (bijv. `preset:beep`, `preset:driveby`, `preset:cheer`).
- **Bestandsnaam (bijv. `cheer.wav`, `v8_rev.mp3`)**: Verwijst naar een meegestuurd mediabestand via upload of ZIP-pakket.

### Bestandsinstructies voor lege audioslots

U kunt direct in het bestand aangeven hoe met lege audioslots moet worden omgegaan:
- In CSV: `# default-audio: none` of `# default-audio: system` in commentaarkoppen.
- In JSON: `"default_audio": "none"` op hoofdobjectniveau.
- In Excel/CSV: Geef een kolom `Default Audio` op per coureurrij.
- In de interface: Gebruik het dropdown-menu **Lege audioslots** in het importvenster.

### Automatische import van media en bestanden

Bij het importeren van coureurs met aangepaste avatars of geluiden:
1. **Meerdere bestanden slepen**: Sleep uw `.csv`- of `.xlsx`-bestand tegelijkertijd met de bijbehorende `.wav`-, `.mp3`-, `.png`- of `.jpg`-bestanden naar het uploadgebied.
2. **ZIP-pakket**: Bundel uw gegevensbestand en mediabestanden in een `.zip`-archief en upload dit archief.
3. **Automatische registratie**: De server neemt de mediabestanden op in het Mediabeheer, berekent SHA-256-hashes en koppelt de bestanden automatisch aan de juiste coureuravatars en audioslots.

### Conflictoplossing

Wanneer een coureur in het bestand overeenkomt met een bestaande naam of bijnaam in de database, toont de interactieve voorvertoningstabel het conflict met drie keuzes:
- **Automatisch hernoemen**: Hernoemt de nieuwe coureur (bijv. `Alice Walker (1)`), zodat bestaande profielen behouden blijven.
- **Bestaande overschrijven**: Werkt het bestaande profiel bij met de nieuw geïmporteerde gegevens, avatars en audioconfiguraties.
- **Overslaan**: Slaat de betreffende rij over tijdens de import.

U kunt de actie per rij bepalen, op alle rijen tegelijk toepassen of namen en bijnamen direct in de tabel bewerken.

## Coureurs exporteren

Race Coordinator AI stelt u in staat om uw coureurs te exporteren naar een draagbaar ZIP-pakket dat kan worden geïmporteerd op elke andere computer met Race Coordinator AI of worden gebruikt voor massale bewerking in spreadsheets.

### Exportformaat kiezen

Wanneer u op **Coureurs exporteren** in de werkbalk klikt, kunt u kiezen uit drie gegevensformaten:
- **CSV (`.csv`)**: Kommagescheiden indeling, ideaal voor spreadsheettoepassingen of teksteditors.
- **Excel (`.xlsx`)**: Microsoft Excel-werkmapindeling met gestijlde kolomkoppen en opgemaakte gegevensrijen.
- **JSON (`.json`)**: Gestructureerde JSON-array met volledige coureurprofielen en audioconfiguratie-objecten.

### Logisch sorteren en exporteren van labels

- **Logisch sorteren**: In alle exportformaten (CSV, Excel en JSON) worden coureurs logisch op naam gesorteerd, zodat numerieke reeksen natuurlijk worden geordend (bijv. `Coureur 9` komt vóór `Coureur 10`).
- **Eigen labelkolommen**: Elk beschikbaar coureurslabel in het systeem krijgt een eigen kolom (`Label 1`, `Label 2`, `Label 3`, enz.), logisch gesorteerd op labelnaam. Als een coureur dat label heeft, bevat de cel de labelnaam; zo niet, dan blijft deze leeg.
- **Labels in JSON**: Bij JSON-exports bevat elke coureur een `labels`-array met toegewezen labels en afzonderlijke eigenschappen `label1`, `label2`, enz.
- **Automatische aanmaak van labels bij import**: Bij het importeren van coureurs uit elk formaat worden kolommen zoals `Label 1..N`, `labels` (door komma's gescheiden lijst) of kolommen met een bestaande labelnaam automatisch herkend. Labels die nog niet in de database voorkomen, worden automatisch aangemaakt en gekoppeld bij het voltooien van de import, waarbij willekeurige kleuren worden toegewezen om ze te onderscheiden van bestaande en nieuw geïmporteerde labels.

### Bündeling van audio- en mediabestanden

- Alle audiobestanden en avatar-afbeeldingen (zowel aangepaste media als standaardsysteemsounds of -helmen) waarnaar de geëxporteerde coureurs verwijzen, worden automatisch verzameld en verpakt in het ZIP-archief naast het gegevensbestand (`drivers.csv`, `drivers.xlsx` of `drivers.json`). Standaardbestanden worden meegebundeld om het archief volledig zelfstandig te maken, wat een naadloze import garandeert, zelfs als de standaardactiva op het doelsysteem zijn verwijderd of gewijzigd.
- **Ontdubbeling**: Als twee of meer coureurs hetzelfde geluidseffect of dezelfde avatar gebruiken, wordt het bestand **slechts één keer** opgenomen in het ZIP-archief. Relatieve verwijzingen in het gegevensbestand verwijzen naar de gedeelde bestandsnaam.
- **Presets & TTS behouden**: Gedempte slots en aangepaste tekst-naar-spraak (TTS) oproepen blijven behouden in het geëxporteerde bestand.
- **Klaar voor herimport**: Het resulterende ZIP-pakket kan direct worden gesleept en neergezet in het dialoogvenster **Coureurs importeren** op elke computer.
