# Baan-Editor

De **Baan-Editor** is de centrale configuratie-interface voor het modelleren van uw fysieke slotracebaan, het instellen van baanafmetingen en spoor-kleuren, en het configureren van de communicatie met tijdwaarnemingshardware, stroomrelais, sensoren en lichtsysteembediening.

Race Coordinator AI beschikt over een geavanceerde multi-interface-architectuur waarmee meerdere hardware-controllers (**Arduino**, **Trackmate**, **Phidget** en **DS**) gelijktijdig op één enkele baan kunnen functioneren.

---

## Overzicht & Automatisch Opslaan

De Baan-Editor biedt een uniforme interface voor het selecteren, bekijken, configureren en testen van uw slotcar-banen:

- **Baankiezer**: Dit vervolgkeuzemenu in de bovenste koptekst naast de paginatitel toont alle geconfigureerde banen en stelt u in staat snel tussen banen te schakelen.
- **Alleen-lezen Modus**: Standaard worden bij het openen van de editor de baaneigenschappen, spoorindelingen en hardware-interfaces in de alleen-lezen modus weergegeven. Formuliervelden, spoorbeheer en interface-acties zijn vergrendeld om onbedoelde wijzigingen te voorkomen.
- **Bewerkingsmodus**: Als u op het pictogram **Bewerken** (potlood) op de werkbalk klikt, worden alle configuratieknoppen, spoorvolgordes en hardware-instellingen ontgrendeld. In de bewerkingsmodus blijft de baankiezer vergrendeld om te voorkomen dat u niet-opgeslagen wijzigingen per ongeluk verlaat.
- **Continu Automatisch Opslaan**: Terwijl u wijzigingen aanbrengt (hernoemen, spoorlengtes aanpassen, sporen herschikken of pintoewijzingen wijzigen), worden uw bewerkingen automatisch op de achtergrond op de server opgeslagen zonder de bewerkingsmodus te verlaten.
- **Bewerken Voltooien**: Als u op het pictogram **Bewerken voltooien** (vinkje) klikt, worden uw wijzigingen gevalideerd, definitief opgeslagen op de server en keert de editor terug naar de alleen-lezen modus.
- **Wijzigingen Verwerpen**: Als u probeert de editor te verlaten met niet-opgeslagen of ongeldige wijzigingen, vraagt een dialoogvenster om bevestiging. Bij verwerpen worden alle bewerkingen teruggedraaid naar de laatst opgeslagen versie en wordt de alleen-lezen modus hersteld.

### De weg vinden {: #section-menu }

De Baan-Editor werkt net als de [Race-editor](race-editor.md): de baannaam, de opgeslagen banen en een onderdelenmenu staan in de linkerkolom, en de instellingen zijn kaarten aan de rechterkant, in twee groepen:

- **Baan:** Algemeen (baansekties en schaal) en Rijbanen.
- **Hardware:** Interface toevoegen, en daarna één kaart voor elke interface op de baan, zoals **Arduino 1**. Hier wijst u pinnen en kanalen toe aan baanfuncties, stelt u adresseerbare RGB-LED-strips in en test u sensoren en relais direct in real-time.

Elke kaart toont in de kop een samenvatting van één regel; klik op de kop om de kaart open of dicht te klappen. Klik op een onderdeel in het menu om het te openen en ernaartoe te scrollen; elke interface heeft een eigen regel in het menu.

De lijst **Opgeslagen banen** onder de baannaam toont al uw banen. Klik op een baan om die te openen; heeft u niet-opgeslagen wijzigingen, dan wordt u eerst iets gevraagd. Bij meer dan zes banen verschijnt een filtervak, en de lijst klapt net als het onderdelenmenu in tot één regel.

Met de knop **«** bovenaan de linkerkolom klapt u die in tot een smalle strook, zodat de kaarten de volle breedte krijgen; **»** haalt hem terug. Elke editor met een onderdelenmenu onthoudt deze keuze.

Alle wijzigingen in de Baan-Editor worden **automatisch gevalideerd en opgeslagen**. Wanneer een ongeldige configuratie wordt vastgesteld (zoals een lege of dubbele baannaam of een ontbrekende pin-toewijzing), wordt het opslaan tijdelijk gepauzeerd en wijzen waarschuwingsmarkeringen op de te corrigeren velden.

---

## Algemene Baanconfiguratie {: #track-settings }

De baannaam bovenaan de linkerkolom en de kaart **Algemeen** definiëren de basiseigenschappen van uw circuit:

### Baannaam (Track Name)
De unieke aanduiding van uw baan in de Race Coordinator AI database. Elke baan moet een eigen naam hebben.

### Aantal Baansekties (Number of Track Sections)
Bepaalt in hoeveel segmenten uw baan is onderverdeeld. Dit heeft twee belangrijke toepassingen:

1. **Gedeeltelijke Rondetelling bij Heat-Einde**:
   - De standaardwaarde **100** staat voor een procentuele verdeling, waarmee wedstrijdleiders deelrondes met twee decimalen nauwkeurig kunnen toekennen (bijv. $14{,}65$ ronden) op basis van de stilstandpositie van de auto na afloop van een tijdheat.
   - Heeft u fysieke markeringspaaltjes of strepen langs de baan geplaatst, vul dan het exacte aantal markeringen in (bijv. 20 markeringen op een baan van 18 meter). Na de heat noteren baancommissarissen de laatst gepasseerde markering per auto.
2. **Sectortijden / Tussentijden**:
   - Indien tussentijdsensoren zijn geïnstalleerd, bepaalt deze waarde de logische sectorverdeling van het circuit.

### Baanschaal (Track Scale)
Selecteer de schaal van uw baan in het keuzemenu:

- **1:1 (Werkelijke Schaal)**
- **Schaal 1:24** (Grote commerciële slotcars / hard-body modellen)
- **Schaal 1:32** (Standaard club- en thuisbanen, Carrera, Scalextric, Policar)
- **Schaal 1:43** (Compacte analoge en digitale circuits)
- **Schaal 1:64 (HO)** (HO-slotcars, AFX, Auto World, Tyco)

!!! info "Schaalsnelheid-Telemetrie"
    Race Coordinator AI combineert de **Baanschaal** met de individuele **Spoorlengte** om authentieke schaalsnelheden (in km/u of mph) te berekenen voor weergave op schermen, rijdersstations en XLS-exports.

---

## Spoorconfiguratie (Lane Configuration) {: #lane-configuration }

In de kaart **Rijbanen** stelt u de geometrie, startvolgorde en kleuren van elk spoor in. De sporen staan naast elkaar; elk spoor toont zijn nummer en lengte in de eigen kleuren van het spoor, met de twee kleurkiezers eronder.

### Sporen Toevoegen en Verwijderen
- **Spoor Toevoegen (`+`)**: Klik op **`+`** in de kop van de kaart **Rijbanen** om een nieuw spoor toe te voegen. Race Coordinator AI kiest automatisch geschikte contrasterende kleuren.
- **Spoor Verwijderen**: Klik op de rode verwijderknop (<span class="material-icons">delete</span>) van een spoor om het te wissen. Alle hardware-interfaces werken hun pin-toewijzingen automatisch bij.

### Volgorde Wijzigen via Verslepen (Drag-and-Drop)
Pak in de bewerkingsmodus de handgreep (<span class="material-icons">drag_indicator</span>) van een spoor vast en sleep het naar een nieuwe plek in de volgorde. Het wijzigen van de volgorde werkt direct door in heat-rotatieschema's, rijdersposities en scoreborden.

### Spoorlengte (Voet / Meter)
Vul de fysieke lengte van de hartlijn van elk spoor in in **voet (ft)**.

Op circuits zonder spoorcompensatiebruggen zijn de binnensporen korter dan de buitensporen. Het nauwkeurig invoeren van de lengte per spoor zorgt ervoor dat:
- Schaalsnelheidsberekeningen (km/u) kloppen voor elk spoor afzonderlijk.
- Rondestatistieken en brandstofverbruik overeenkomen met de werkelijk gereden afstand.

!!! tip "Omrekenen van Meters naar Voet"
    Heeft u uw baan in meters opgemeten, reken dan om naar voet via:
    
    $$\text{Lengte (voet)} = \text{Lengte (meter)} \times 3{,}28084$$
    
    $$(1\text{ voet} = 0{,}3048\text{ meter})$$

### Spoorkleuren (Achtergrond en Tekst)
Elk spoor beschikt over twee kleurkiezers:

- **Achtergrondkleur**: De primaire herkenningskleur van het spoor (bijv. Rood, Wit, Blauw, Geel, Oranje, Groen, Paars, Zwart).
- **Tekstkleur / Voorgrond**: De contrastkleur voor teksten en nummers op de spoorbalken.

!!! note "Hardware-Kleursynchronisatie"
    Het wijzigen van de achtergrondkleur synchroniseert automatisch met geconfigureerde Arduino FastLED RGB-strips, waardoor statuslampen en tankindicaties aansluiten bij uw baan.

---

## Hardware-Interface Architectuur {: #hardware-interfaces }

Race Coordinator AI ondersteunt het gelijktijdig koppelen van meerdere hardware-systemen.

### Multi-Interface Ondersteuning
U kunt verschillende controllers op dezelfde baan combineren:
- Gebruik een **Trackmate**-module voor uiterst nauwkeurige optische rondetelling en baanstroomafsluiting.
- Sluit gelijktijdig een **Arduino** aan met de Race Coordinator AI sketch voor adresseerbare FastLED RGB-startlichten, pitstop-vulmeters en gelevlag-knipperlichten.
- Sluit een **Phidget**-module aan voor rijders-pauzetoetsen (chaos) of tussentijdsensoren.

### Interfaces Toevoegen & Snelle Navigatie
In de bewerkingsmodus heeft de kaart **Interface toevoegen** bovenaan de groep **Hardware** een knop voor elk type interface: **+ Arduino**, **+ DS**, **+ Phidget** en **+ Trackmate**. Elke interface die u toevoegt krijgt een eigen kaart eronder, zoals **Arduino 1**, met een verwijderknop in de kop. Elke interface heeft ook een eigen regel in het onderdelenmenu; klik erop om direct naar de kaart van die controller te springen.

### Live Verbindingsstatus
Elke interfacekaart toont een duidelijke statusindicator:

| Indicator | Betekenis | Actie |
| :--- | :--- | :--- |
| **Verbonden** (Groen) | Actieve verbinding tot stand gebracht; data stroomt bidirectioneel. | Gereed voor racen en interactieve tests. |
| **Geen Gegevens** (Oranje) | Apparaat op poort gedetecteerd, maar geen datastroom of heartbeat. | Controleer baudrate, USB-kabel of sketch-versie. |
| **Niet Verbonden** (Grijs / Rood) | Hardware niet gevonden, poort bezet of stroom ontbreekt. | Controleer COM-poort, USB-aansluiting en voeding. |

---

## Ondersteunde Hardware-Interfaces

Onder **Baan-Editor → Interfaces** ondersteunt Race Coordinator AI vier primaire baan-interfaces (afzonderlijk of gecombineerd op dezelfde baan):

- **Arduino** (zelfbouw Uno/Mega of commerciële uitvoeringen via [Viasue](https://viasue.com/))
- **Trackmate** (Trackmate USB- en seriële RS-232-tijdmeetborden)
- **Phidget** (Phidgets USB/VINT digitale en analoge I/O- en relaismodules)
- **DS** (`DS-030`, `DS-200`, `DS-200B`, `DS-300` en `DS-300RC` tijdmeetunits)

Ondersteunde randapparatuur en sensoren zijn onder meer IR-/optische sensoren, reed-schakelaars, dead strips, baan- en spoorpauzeknoppen, hoofd- en perspoor-stroomrelais, analoge LED's en adresseerbare FastLED RGB-LED-strips.

### 1. Arduino-Interface {: #arduino-interface }

De **Arduino**-interface is de meest veelzijdige oplossing in Race Coordinator AI (`115200` baud). Met een Arduino Uno, Mega of compatibel bord beheert u rondetelling, baanstroomrelais, baantoetsen, sectortijden, gaspedaaltelemetrie en FastLED RGB-verlichting.

- **Sketch-Compatibiliteit**: De **Race Coordinator AI Sketch (`v2.1.0.x`)** ondersteunt FastLED RGB, spanningsdelers en live telemetrie; de **1.0 Sketch (`v1.0.0.x`)** ondersteunt ronden, relais en knoppen (RGB uitgeschakeld).

### Arduino — Hoofdconfiguratie (Main Configuration) {: #arduino-main-config }

De sectie **Hoofdconfiguratie** bundelt het bordtype, de seriële verbinding, ontdendering, pitstop-gedrag en signaalpolariteit:

- **Bordtype (Board Type)**: **Arduino Uno** (14 digitale pinnen 2–13, 6 analoge ingangen A0–A5; 2–4 sporen) of **Arduino Mega** (54 digitale pinnen 2–53, 16 analoge A0–A15; 6–8 sporen of complexe setups).
- **COM-Poort**: Selecteer de USB-COM-poort van uw Arduino (groen statuslampje bij verbinding).
- **Debounce-Tijd ($\mu\text{s}$)**: Ontdendering in microseconden ($1\text{ ms} = 1000\,\mu\text{s}$): **100–500 $\mu\text{s}$** voor optische/IR-sensoren en **1000–5000 $\mu\text{s}$** voor mechanische contacten of dead strips.
- **Pitstop-Gedrag op Rondepin**: Laat start/finish-sensoren pitstops registreren (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Normally Closed Sensoren**: Inschakelen als optische/IR-sensoren in rust HOOG zijn en LAAG worden bij passage; uitschakelen bij dead strips of reeds.
- **Normally Closed Relais**: Inschakelen als relais bekrachtigen om stroom uit te schakelen en in rust stroom doorlaten.
- **Actief-laag Analoge Leds**: Inschakelen als analoge leds (gemeenschappelijke anode) aangaan op LAAG (`0V`) in plaats van HOOG (`5V`).

### Arduino — Digitale & Analoge Pinnen

- **Pin-Toewijzingen**: Wijs elke pin toe (`Lap Sensor`, `Master Relay`, `Lane Relay`, `Track Call Button`, `Lane Call Button`, `Sector / Split`, `Pit In / Pit Out`, `RGB LED String` of `Unused`) met live indicatorlampjes en handmatige relaistest.

### Arduino — Spanningsdelers & FastLED RGB

- **Spanningsdelers**: Live meting ($0\text{--}1023$) van gaspedaalspanning, **Max Voltage**, **Max op Indicator Instellen**, **Reset Max** en **Sporen Koppelen**.
- **FastLED RGB-Verlichting**: Configureer aantal leds, helderheid ($0\text{--}255$), knippersnelheid, type (`WS2812B`, `WS2811`, `SK6812`), kleurvolgorde (`GRB`, `RGB`, `BGR`) en led-functies.

---

### 2. Trackmate-Interface {: #trackmate-interface }

Directe ondersteuning voor Trackmate-kaarten via seriële COM-poorten (USB of RS-232).

### Trackmate — Hoofdconfiguratie (Main Configuration) {: #trackmate-main-config }

- **COM-Poort**: Seriële poort van de Trackmate-kaart met live verbindingsindicator.
- **Ontdenderfilter (Debounce 1–4)**: Hardwarefilter tegen dubbele pulsen (niveau `2` of `3` aanbevolen voor 1:32 en 1:24).
- **Pitstop-Gedrag op Rondepin**: Gebruik rondesensoren voor pitstops (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Normally Closed Sensoren**: Inverteert sensorpolariteit voor lichtsluizen versus dead strips.
- **Normally Closed Relais**: Inverteert relaispolariteit om baanstroom te onderbreken.
- **Relais per Spoor (Per-Lane Relays)**: Inschakelen bij een externe 4- of 8-kanaals relaiskaart in plaats van één hoofdrelais.

### Trackmate — Read / Write Configuratie

- **8 Kanalen, Relais & Baanknop**: Wijs de 8 sensorkanalen toe, test hoofd-/spoorrelais handmatig en stel de baanknop in.

---

### 3. Phidget-Interface {: #phidget-interface }

Aansturing van Phidgets USB- en VINT-modules (InterfaceKit 0/16/16, 8/8/8, 1014 Relais). Vereist **Phidget22**-drivers.

### Phidget — Hoofdconfiguratie (Main Configuration) {: #phidget-main-config }

- **Apparaat (Device)**: Kies het herkende Phidget-bord op naam, serienummer en VINT-hubpoort (met live statuslampje).
- **Pitstop-Gedrag op Rondepin**: Pit-modus via rondesensor (`None`, `Pit In`, `Pit Out`, `Pit In/Out`) zodra digitale ingangen beschikbaar zijn.
- **Normally Closed Sensoren**: Inverteert digitale sensoringangen.
- **Normally Closed Relais**: Inverteert relaisuitgangen.
- **Actief-laag Analoge Leds**: Stuurt analoge leds met gemeenschappelijke anode LAAG (`0V`) aan.

### Phidget — Digitale Ingangen, Uitgangen & Analoge Sensoren

- **Digitale & Analoge Kanalen**: Wijs optisch geïsoleerde ingangen, relais/sirenes en analoge gas- of brandsensoren toe.

---

### 4. BART-Interface (Policar Bluetooth Timer) {: #bart-interface }

Draadloze Bluetooth Low Energy (BLE)-verbinding met Policar BART tijdwaarnemingsbruggen.

### BART — Hoofdconfiguratie (Main Configuration) {: #bart-main-config }

- **Apparaatnaam (Device Name)**: Selecteer het automatisch gevonden BART BLE-apparaat zonder COM-poort (met statuslampje).
- **Minimale Rondetijd (Min Lap Time ms)**: Hardwarematige drempelwaarde ter onderdrukking van stoorpulsen.
- **Pitstop-Gedrag op Rondepin**: Bepaalt of BART-passages het tanken aansturen (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).

### BART — Sensorkanalen

- **Tot 32 Kanalen**: Koppel gedetecteerde BART-kanalen aan sporen of pits met directe groene flitsbevestiging.

---

### 5. DS-Interface {: #ds-interface }

Native ondersteuning voor DS-tijdmeetunits (`DS-030`, `DS-200`, `DS-200B`, `DS-300`, `DS-300RC`) via een seriële COM-poort.

### DS — Hoofdconfiguratie (Main Configuration) {: #ds-main-config }

- **COM-Poort**: Seriële poort verbonden met de DS-console met live statuslampje.
- **DS-Modeltype**: Kies `DS-030` (`4800` baud), `DS-200` (`4800` baud), `DS-200B` (`57600` baud), `DS-300` (standaard, `57600` baud) of `DS-300RC` (`57600` baud) met automatische baudsnelheid-herverbinding.
- **Hardwarematige Racebesturing**: DS-units bedienen start, pauze, reset en heateinde via fysieke knoppen en vergrendelen handmatige softwareknoppen.

### DS — Spoorstatus & Aanbevolen Raceconfiguratie

- **8-Sporen Indicatie**: Licht 1 seconde groen op bij elke passage.
- **Onbeperkte Heatduur**: Stel **Tijdgestuurd** met `0` (**Onbeperkt**) in zodat `END_HEAT` van de DS-unit de heat beëindigt en bedien via **START**, **STOP** en **RESET**.

---

### 6. Demo- / Simulatie-Interface

Ideaal om raceformats, rotaties, thema's, audio-oproepen en schermen te testen zonder aangesloten hardware.

- **Realistische Simulatie**: Berekent rondetijden, verschillen en pitstops op basis van uw geconfigureerde sporen.
- **Geen Installatie Nodig**: Werkt direct op elke baan.

---

## Bediening & Werkbalk

De bovenste werkbalk van de Baan-Editor biedt essentiële beheertools:

- **Terug**: Keert terug naar het vorige scherm of de Racedag Setup.
- **Baan toevoegen (+)**: Maakt een nieuw baansjabloon aan en activeert de bewerkingsmodus.
- **Baan dupliceren**: Maakt een identieke kopie onder een unieke naam om variaties te testen zonder vanaf nul te beginnen.
- **Bewerken / Bewerken voltooien (`Cmd/Ctrl+E`)**: Schakelt tussen alleen-lezen modus en bewerkingsmodus. Bij het verlaten van de bewerkingsmodus worden wijzigingen gevalideerd en opgeslagen.
- **Alles uitvouwen / samenvouwen**: Klapt alle kaarten, ook de kaarten van de hardware-interfaces, in één keer open of dicht.
- **Baan verwijderen**: Verwijdert de geselecteerde baan na bevestiging.
- **Ongedaan Maken (`Ctrl+Z`) / Opnieuw (`Ctrl+Y`)**: Eenvoudig herstellen van afmetingen, kleuren of pinnen.
- **Help (`?`)**: Start een interactieve rondleiding langs alle bedieningselementen op het scherm.

---

## Probleemoplossing voor Hardware

### Baanstroom Verkeerd Om (Relais Geïnverteerd)
- **Symptoom**: Baan heeft stroom bij geel en valt uit bij groen.
- **Oplossing**: Wijzig de instelling **Normally Closed Relais**.

### Oneindig Tanken
- **Symptoom**: Auto's blijven continu tanken zodra ze de baan opgaan.
- **Oplossing**: Wijzig de instelling **Normally Closed Spoorsensoren**.

### Analoge Leds Geïnverteerd (Aan wanneer ze uit horen te zijn)
- **Symptoom**: Startlichten, vlaggen of heat-leaderleds branden in rust en gaan uit tijdens actieve sequenties.
- **Oplossing**: Schakel de optie **Actief-laag analoge leds (Active Low Analog LEDs)** in uw interfaceconfiguratie (Arduino of Phidget) in.

### Dubbele Tellingen of Gemiste Ronden
- **Oplossing**: Verhoog de ontdendering (Debounce) bij dubbeltellingen; verlaag deze bij gemiste ronden van snelle auto's en controleer de uitlijning van de fotocellen.

### FastLED RGB-Strips Gaan Niet Aan
- **Oplossing**: Zorg dat de officiële **Race Coordinator AI sketch (`v2.1.0.x`)** is geladen, controleer het LED-type en de kleurvolgorde, en controleer of de massa (GND) van de externe 5V-voeding verbonden is met de massa van de Arduino.

### Interface Verbinding Verbreekt Tussen Heats (USB Slaapstand / Energiebesparing)
- **Symptoom**: De interface (Arduino, Phidget of Trackmate) verbreekt de verbinding tijdens pauzes tussen heats of bij inactiviteit en herstelt zich bij de start met de melding *"De verbinding met de interface is hersteld."*
- **Oplossing**: Windows, Linux en macOS schakelen inactieve USB-poorten en HID-apparaten uit, zelfs als de pc wakker is. Raadpleeg het gedeelte [USB-interface Slaapstand & Verbindingsverlies](troubleshooting.nl.md#usb-sleep-prevention) in Probleemoplossing om energiebesparing in Apparaatbeheer uit te schakelen.

