# Lay-out Editor

De **Lay-out Editor** biedt een speciale canvas-interface op volledig scherm voor het aanpassen, organiseren en ontwerpen van visuele schermlay-outs voor Race Coordinator 2. Deze deelt dezelfde uniforme werkbalk, objectselectie, alleen-lezen beveiliging en bewerkingsmodus-levenscyclus als de Coureur-, Baan- en Race-editors.

---

## Overzicht en Navigatie

De Lay-out Editor is toegankelijk vanaf verschillende locaties binnen de applicatie:

- **Racedag Instellingen Werkbalk**: Selecteer **Aanpassen > Lay-outeditor** (`/layout-editor` of `/layout-manager`).
- **Racedag-menu Aanpassen**: Selecteer **Aanpassen > Lay-outeditor** (`/layout-editor`). Navigeren tijdens een actieve race behoudt de raceverbinding en status.
- **UI Editor**: Klik op **Lay-out Editor openen** in het onderdeel UI Lay-outs in de UI Editor (`/ui-editor`).

### Alleen-lezen en Bewerkingsmodus

- **Alleen-lezen Modus (Standaard)**: Lay-outeigenschappen, canvaswidgets, afmetingen en inspectievelden zijn beveiligd tegen onbedoelde wijzigingen.
- **Bewerkingsmodus**: Door op het potloodpictogram (**Bewerken**) in de werkbalk te klikken, ontgrendelt u het lay-outcanvas, zoomknoppen, verplaatsen/formaat wijzigen van widgets en bewerking in de inspector.
- **Automatisch Opslaan en Validatie**: Bij het verlaten van de bewerkingsmodus worden wijzigingen gevalideerd (bijv. zorgen voor een unieke, niet-lege naam) en opgeslagen. Ongeldige configuraties tonen een melding en houden de editor in de bewerkingsmodus.
- **Wijzigingen Verwerpen**: Bij het verlaten of navigeren met niet-opgeslagen wijzigingen verschijnt het standaard bevestigingsvenster om gegevensverlies te voorkomen.
- **Ongedaan Maken / Opnieuw**: Volledig geïntegreerd met standaardsneltoetsen (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Cmd</kbd>+<kbd>Z</kbd> en <kbd>Ctrl</kbd>+<kbd>Y</kbd> / <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>).

Alle ingebouwde secundaire vensters (**Heatresultaten**, **Raceresultaten**, **Seizoensresultaten**, **Voorspellingsresultaten**, **ELO-ranglijst** en **Rijdersresultaten**) zijn bewerkbare Lay-outeditor-ontwerpen opgebouwd uit elementaire widgets (rasters, lijn-/staafgrafieken, heatkiezer, ELO-filters, statusbanners, labels en actieknoppen). Configureer de onderdelen en aangepaste lay-outs van het menu Weergave rechtstreeks in de **Menubalk**-widget.

---

## Werkbalkacties

De bovenste werkbalk biedt gestandaardiseerde beheeracties:

- **Lay-out Kiezer**: Vervolgkeuzemenu om elke systeem- of aangepaste lay-out te selecteren, natuurlijk gesorteerd met vertaalde standaardnamen (*Standaard Racedag UI*, *Standaard Training UI*, *Standaard Rijderspost UI*).
- **Bewerken / Gereed**: Schakelt tussen alleen-lezen en bewerkingsmodus.
- **Widgetbibliotheek (<span class="material-icons">widgets</span>)**: Schakelt de weergave van de zwevende gereedschapskist in of uit.
- **Widget-configuratie (<span class="material-icons">tune</span>)**: Schakelt de weergave van het zijpaneel Widget-configuratie in of uit.
- **Startlichten Voorvertoning (<span class="material-icons">visibility</span>)**: Schakelt een live voorvertoning van de startlichtenvolgorde op het canvas in of uit zonder een race te starten.
- **Lay-out Toevoegen (<span class="material-icons">add</span>)**: Opent een sjabloonselectievenster waarmee u een nieuwe lay-out kunt maken op basis van een standaard Race Coordinator 2-lay-out (*Racedag (RC2)*, *Oefening (RC2)*, *Brandstof (RC2)*, *Rijdersstation (RC2)*) of met een volledig lege lay-out kunt beginnen.
- **Lay-out Kopiëren (<span class="material-icons">content_copy</span>)**: Dupliceert de momenteel geselecteerde lay-out onder een unieke naam (bijv. *Lay-out Naam (Kopie)*).
- **Lay-out Verwijderen (<span class="material-icons">delete</span>)**: Verwijdert de huidige aangepaste lay-out na bevestiging. Standaardsysteemlay-outs zijn beveiligd en kunnen niet worden verwijderd.
- **Rondleiding (<span class="material-icons">help_outline</span>)**: Start een interactieve rondleiding die de lay-outkiezer, acties in de header, het canvas, de widgetbibliotheek en de widget-inspector toelicht.

---

## Canvas & Resolutiebediening {: #layout-controls }

Gelegen in de bedieningsbalk onder de werkbalk:

### Beeldverhouding & Resolutie Voorinstellingen
Kies een beeldverhouding (**16:9**, **16:10**, **4:3**, **21:9**, **Aangepast** of **Dynamische hoogte (1920px scrollbaar)**) om de basisafmetingen van het canvas automatisch in te stellen (bijv. 1920×1080, 1920×1200, 1440×1080). Bij **Dynamische hoogte** blijft de basisbreedte 1920 px, wordt de schaalmodus ingesteld op **Aanpassen aan Breedte** en past de paginahoogte zich automatisch aan alle widgets en uitklapbare inhoud aan.

### Schaalmodi
- **Automatisch Passend (Uniform Schalen)**: Behoudt de beeldverhouding van widgets en past ze in het doelscherm.
- **Uitrekken naar Scherm**: Rekt widgets onafhankelijk uit in breedte en hoogte.
- **Vast / 1:1 Pixelverhouding**: Behoudt exacte pixelcoördinaten zonder schaling.
- **Aanpassen aan Breedte (Scrollbaar Canvas)**: Schaalt de canvasbreedte mee met het venster en ondersteunt verticaal scrollen voor uitgebreide resultatenpagina's.

### Zoombediening
- Pas de zoom vloeiend aan van **25%** tot **400%** met de knoppen **-** en **+** of typ rechtstreeks een percentage.
- Klik op **Zoom Resetten** om 100% zoom te herstellen.
- Zoominstellingen worden per lay-out lokaal in de browser opgeslagen.

### Widgetbibliotheek & configuratieknoppen {: #widget-panels }

Open **Inhoud** in de widget **Heatlijst** en kies bij **Indeling** voor **Tabel** om één rij per heat te tonen. Je kunt de status, groepen en baantoewijzingen tonen. De baantoewijzingen gebruiken de actuele namen van rijders en teams. Baankleuren zijn apart uit te schakelen. Kies **Kaarten** om de heatkaarten en samenvattingen te gebruiken. Schakel **Uitklapbare heatdetails** in en kies een heatnummer om de baanindeling, live timing of uitslag te bekijken.

Voeg voor een recordpaneel labels toe en kies onder **Inhoudsbron** een recordhouder of waarde. Je kunt kiezen uit de beste rondetijd ooit, de beste score ooit, de snelste ronde van de huidige race en de snelste ronde van de huidige heat. Voor getallen kies je nul tot drie decimalen. Voor ontbrekende gegevens kies je streepjes, een lege waarde of eigen tekst. Gebruik gewone tekstlabels voor koppen en plaats elke widget op het canvas.

Kies **Racetimer** onder **Inhoudsbron** om de raceklok los te plaatsen. Het label volgt de ingebouwde timer, inclusief automatische aftellingen. De editor toont een voorbeeldtijd zodat je het label kunt plaatsen. Voeg een apart tekstlabel toe voor een kop.

Gelegen op de hoofdwerkbalk links van het startlichten-voorvertoningspictogram:
- **Widgetbibliotheek (<span class="material-icons">widgets</span>)**: Schakelt de weergave van de zwevende gereedschapskist in of uit. Een klik herstelt de gereedschapskist ook als deze geminimaliseerd is of buiten het zichtbare scherm is verplaatst.
- **Widget-configuratie (<span class="material-icons">tune</span>)**: Schakelt de weergave van het zijpaneel Widget-configuratie in of uit. Wanneer het verborgen is, kan het canvas zich over de volledige breedte van de pagina uitstrekken als de beeldverhouding van de lay-out dit toelaat (net als in de alleen-lezen-modus).
- **Donker / Geel paneel (<span class="material-icons">dark_mode</span> / <span class="material-icons">light_mode</span>)**: Geplaatst in de koptekst van de zwevende gereedschapskist om de Widgetbibliotheek te schakelen tussen het klassieke gele thema en de donkere modus (opgeslagen in uw browser).
- **Positie resetten (<span class="material-icons">restart_alt</span>)**: Geplaatst in de koptekst van de zwevende gereedschapskist om deze direct terug te zetten naar de standaardpositie linksboven `(0, 0)`.
- **Minimaliseren (<span class="material-icons">keyboard_arrow_up</span> / <span class="material-icons">keyboard_arrow_down</span>)**: Klapt de gereedschapskist in tot een compacte titelbalk om werkruimte op het canvas vrij te maken.

---

## Widget Canvas & Inspector {: #canvas-and-widgets }

Het canvas fungeert als een levensechte preview van uw lay-out, precies zoals coureurs en toeschouwers deze tijdens een race-evenement zullen ervaren. In **Bewerkingsmodus** kunt u de widgets die de lay-out vormen toevoegen, verwijderen, verplaatsen, schalen en configureren.

### Interacties op het Canvas
- **Plaatsing & Selectie**: Klik op een willekeurige widget op het canvas of selecteer deze uit het dropdownmenu **Widget Selecteren** in de bovenste bedieningsbalk.
- **Verplaatsen & Grootte Wijzigen**: Sleep widgets vrij binnen de canvasgrenzen. Gebruik het configuratiepaneel om exacte numerieke waarden in te voeren voor **X**, **Y**, **Breedte** en **Hoogte**.
- **Toetsenbordverplaatsing**:
  - <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Verplaatst de geselecteerde widget met 1px.
  - <kbd>Shift</kbd> + <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Verplaatst de geselecteerde widget met 10px.
  - <kbd>Delete</kbd> of <kbd>Backspace</kbd>: Verwijdert de geselecteerde widget.
- **Banen Repliceren**: Repliceer een geselecteerde baankolomkaart over alle actieve banen, posities, tussenstanden of coureurkwalificaties.
- **Gestapelde Kolommen Detectie & Reparatie**: De editor detecteert automatisch dubbele of overlappende kolommen in baangrids. Een waarschuwingsbalk biedt een **Snelle Oplossing** met één klik of **Problemen Beoordelen** in een interactief venster.

### Beschikbare Widgets & Configuratieopties

Race Coordinator 2 bevat een complete collectie ingebouwde widgets:

1. **Scorebord / Grid (Leaderboard)**:
   - **Doel**: Toont een realtime tabelklassement van coureurs, posities, ronden, telemetrische gegevens en tijdsverschillen.
   - **Configuratieopties**: Gegevensbron (**Heatgegevens** vs. **Algemene Racegegevens**), **Uitbreiden naar aantal banen** (past bij Heatgegevens-grids het raster tijdens de race automatisch aan het aantal banen van het circuit aan zodat één lay-out werkt voor 2, 4, 6 of meer banen), aangepaste kolomvolgorde en -zichtbaarheid, rijhoogtes, sorteerregels, automatische paginering en typografie.
2. **Baankolom (Modulaire Kaarten)**:
   - **Doel**: Geeft telemetrische data voor een enkele baan, finishpositie, algemene stand of (als losse kaart voor **Heat Baanoproepen** of **Algemene Baanonderbrekingen**) het totale aantal pauzes en baanoproepen van de heat of race weer.
   - **Configuratieopties**: Doelkoppeling (**Baan 1–8**, **Heatpositie**, **Algemene Stand** of **Coureurkwalificatie**; verborgen wanneer **Bereik** op **Totaal** staat bij losse baanoproep-widgets), tot 8 **Inzetslots** (voor avatars, secundaire statistieken of badges), titelbalk, voor-/achtergrondkleuren, randen, tekstuitlijning en lettergrootte.
3. **Timer & Totale Tijd**:
   - **Doel**: Toont de resterende heattijd, verstreken tijd of de totale duur van het evenement.
   - **Configuratieopties**: Weergave-voorinstellingen (**Dynamisch**, **Minuten & Seconden**, **Volledige Klok**, **Totale Seconden**), precisiedrempels voor fracties van seconden, voorbeeldweergave van de notatie, **Statustekst**-instellingen (hoofdschakelaar **Statustekst tonen**, **Hoofdletters**-opmaak en afzonderlijke opties voor **Tonen**, aangepaste tekst, positie **Boven** / **Onder**, **Buitenste gloed** [kleur, grootte, intensiteit] en **Pulseren** [cyclus, min. dekking, schaal] voor **Automatisch starten**, **Automatisch doorgaan**, **Opwarmen**, **Afkoelen** en **Finish Toestaan**) en afzonderlijke typografie- en lettergrootte-instellingen in de map **Tekst**.
4. **Aftelwidget (Startlichten)**:
   - **Doel**: Visuele startvolgorde van lichten met gesynchroniseerde startaudio.
   - **Configuratieopties**: Aantal lampen (1 tot 10), horizontale of verticale oriëntatie, fade-in animatie, achtergrondonscherpte en lampgloei-effecten.
5. **Actieknoppen**:
   - **Doel**: Interactieve aanraak- en klikknoppen voor racebesturing.
   - **Configuratieopties**: Acties (**Start/Pauze**, **Gele Vlag / Baanoproep**, **Geluidsoproep**, **Reset**, **Lay-out Wisselen**), aangepaste knoptekst, vector Material Icons en kleurstijlen.
6. **Records-widget**:
   - **Doel**: Toont baan- en sessierecords (all-time snelste ronde, snelste ronde per baan, totaal aantal ronden record) en coureurprestaties.
   - **Configuratieopties**: Recordmetriektypes, titelopmaak, typografie en achtergrondstijl.
7. **Afbeeldingswidget**:
   - **Doel**: Rendert circuitkaarten, sponsorbanners, clublogo's en grafische middelen.
   - **Configuratieopties**: Afbeeldings-URL of -pad van mediabeheer, schaalmodus (**Passend**, **Vullend**, **Uitrekken**), dekking en randstraal.
8. **Tekstinformatiewidgets (Heatinfo, Racenaam, Evenementnaam, Seizoensnaam, Baannaam)**:
   - **Doel**: Toont dynamische racemetadata (Racenaam, Huidige Heat, Baannaam, Evenementnaam en Seizoensnaam).
   - **Configuratieopties**: **Heatinfo** en **Racenaam** bieden opties om het voorvoegsel in **Inhoud** weer te geven of te verbergen (**Label tonen**) en aan te passen (**Labeltekst**), plus lettertype, grootte, stijl, uitlijning en kleuren.
9. **Menubalk-widget**:
   - **Doel**: Bovenste racedag-menubalk: **Start** (terug naar de voorbereiding, opslaan, exporteren, historie), **Racebesturing** (heatbediening, baanstroom, correcties), **Weergave** (extra vensters), **Aanpassen** (editors), **Instellingen** (taal) en **Help**. Een badge rechts toont wie er is ingelogd (Kijker, Race Directeur of Beheerder); klik erop om in of uit te loggen.
   - **Configuratieopties**: Zichtbaarheid schakelen voor **Start**, **Racebesturing**, **Weergave**, **Aanpassen** en **Instellingen** onder **Inhoud** (standaard allemaal ingeschakeld; **Help** wordt altijd weergegeven en kan niet worden verwijderd), plus typografie van de menutekst, kleuren, achtergrond, rand (inclusief **Randgloed**) en lay-outopties.
10. **Aankomende Heats (Volgende Heat & On Deck)**:
    - **Doel**: Informeert coureurs over de opstelling van de komende heat en geplande baanrotaties.
    - **Configuratieopties**: **Volgende Heat** biedt opties om de koptekst in **Inhoud** weer te geven of te verbergen (**Titel tonen**) en aan te passen (**Titeltekst**), plus titelgloed, rijschaduw, contrast van afwisselende rijen en typografie. Zowel **Volgende Heat** als **On Deck** ondersteunen een instelbare **Rijafstand** onder **Indeling** (**Auto**, **Compact** of **Aangepast** met **Tussenruimte rijen** en **Rij-opvulling** in pixels).
11. **Aangepaste Widgets**:
    - **Doel**: Laadt dynamisch externe webcomponenten en telemetriemeters uit uw map met aangepaste widgets.
    - **Configuratieopties**: Aangepaste eigenschapsvelden (kleuren, drempelwaarden, schakelaars, tekstlabels) gedefinieerd in het widgetmanifest.
12. **Drift-indicator Widget**:
    - **Doel**: Toont een indicator wanneer een coureur tijdens de heat een driftronde neerzet. Wanneer aanwezig op de lay-out (als zelfstandig widget, tabelkolom of inset-slot), vervangt deze automatisch de standaard "DRIFT"-markering onder de rondetijd.
    - **Configuratieopties**: Weergavemodus (**Statische tekst** met aanpasbare tekst, typografie en tekstkleur, of **Asset-afbeelding** geselecteerd uit uw afbeeldingenbibliotheek), baantoewijzing, achtergrondkleur (met optionele overname van baankleur), kaders en inset-plaatsing.
13. **Min. rondetijd-indicator Widget**:
    - **Doel**: Toont een indicator wanneer een coureur een gebeurtenis voor minimale rondetijd activeert tijdens de heat, en blijft zichtbaar tot de volgende geldige ronde. Ondersteunt zelfstandige widgets, tabelkolommen en inset-slots.
    - **Configuratieopties**: Weergavemodus (**Statische tekst** met aanpasbare tekst, typografie en tekstkleur, of **Asset-afbeelding** geselecteerd uit uw afbeeldingenbibliotheek), baantoewijzing, achtergrondkleur (met optionele overname van baankleur), kaders en inset-plaatsing.
14. **Valse start-indicator Widget**:
    - **Doel**: Toont een indicator wanneer een coureur een valse start veroorzaakt, en blijft zichtbaar totdat de coureur zijn volgende getelde ronde voltooit of een nieuwe heat begint. Ondersteunt zelfstandige widgets, tabelkolommen en inset-slots.
    - **Configuratieopties**: Weergavemodus (**Statische tekst** met aanpasbare tekst, typografie en tekstkleur, of **Asset-afbeelding** geselecteerd uit uw afbeeldingenbibliotheek), baantoewijzing, achtergrondkleur (met optionele overname van baankleur), kaders en inset-plaatsing.
15. **Klok-widget (Clock)**:
    - **Doel**: Toont de lokale pc-tijd (of elke gewenste IANA-tijdzone) in digitale, analoge of gecombineerde weergave.
    - **Configuratieopties**: Weergavestijl (**Digitaal**, **Analoog** of **Beide** gestapeld, naast elkaar of in de wijzerplaat), 12/24-uursnotatie of automatisch, seconden, voorloopnul, AM/PM, knipperend/aangepast scheidingsteken, cijfers met vaste breedte, gloed, optionele datumweergave (boven, onder of op één lijn met voorinstellingen of eigen patroon), tijdzone-label, wijzerplaatstijlen (*Klassiek*, *Modern*, *Zwitserse stationsklok*, *Motorsport-chronograaf*, *Retro vintage*), vorm, cijfers, streepjes, wijzerstijlen, tik- of vloeiende secondewijzer en afzonderlijke typografie en kleuren voor elk onderdeel.

16. **Grafieken, Analyse & Elementaire Vensterwidgets**:
    - **Racelijngrafiek (`race-line-graph`)**, **Rondestaafdiagram (`lap-bar-chart`)**, **ELO-historiegrafiek (`elo-history-graph`)**, **Baanrecords (`track-records`)**, **Heat-Baandetails (`heat-expanders`)**, **Rijdersresultaten (`driver-profile`, `driver-stats`, `driver-overall-standing`, `driver-heat-participations`)**, **Heatkiezer (`heat-selector`)**, **ELO-filterbalk (`elo-filter-bar`)**, **Statusbanner (`status-banner`)**, **Seizoensrace-overzicht (`season-race-breakdown`)**, **ELO-confrontaties (`elo-matchups`)**, **ELO-tabel (`elo-table`)** en **Voorspellingstabel (`prediction-table`)** (inclusief algemene en baanrecords).
    - Rasters ondersteunen **Autonaam (`car.name`)**, **Heatbron**, **Rijklikactie** (*Rijdersresultaten openen*) en **Uitbreiden met inhoud (pagina verschuiven)** voor verticale rasters en resultatentabellen (actief op Resultaten-, Seizoen-, Voorspelling- en ELO-pagina's voor één paginaschuifbalk); de **Menubalk** ondersteunt instelbare **Items in het Weergave-menu**.

17. **Laatste Rondetijd-indicator Widget (Heat- & Algemene Gegevens)**:
    - **Doel**: Toont een groene of rode richtingspijl die de laatste rondetijd van een coureur vergelijkt met een instelbare referentiewaarde (zoals persoonlijk gemiddelde, mediaan, vorige ronde, persoonlijk beste, heat-/algemeen leider, spoor-/baanrecords of een aangepaste doeltijd). Beschikbaar onder zowel **Heatgegevens** (`lastLapTimeIndicator`) als **Algemene Racegegevens** (`overallLastLapTimeIndicator`) voor losse kaarten, rasterkolommen, `lane-view` en insets.
    - **Configuratieopties**: **Vergelijkingswaarde**, **Doeltijd (s)** (voor aangepast doel), **Pijlrichting** (**Groen Omhoog / Rood Omlaag** of **Groen Omlaag / Rood Omhoog**), koppeling, uitlijning en randstijl.

Voor volledige details over widgetstijlen, formules en de ontwikkeling van aangepaste widgets, zie de [UI Editor Gids](ui-editor.nl.md) en de [Handleiding Aangepaste Widgets](custom-widgets.nl.md).

---

## Importeren, Exporteren & Migratie

- **Lay-out Importeren**: Importeer een bestaand lay-out JSON-bestand via bestandsselectie.
- **Lay-out Exporteren**: Download de actieve lay-out als een zelfstandig JSON-bestand.
- **Back-ups Vóór Migratie**: Herstel back-upsnapshots van vóór migratie voor lay-outs die vanuit eerdere versies zijn bijgewerkt, of exporteer migratiediagnostiek.
---

## Canvasachtergrond {: #canvas-background }

Elke lay-out heeft een eigen achtergrondinstelling. Klik in de **Bewerkingsmodus** op een lege plek op het canvas of op **Achtergrond** (<span class="material-icons">wallpaper</span>):

- **Presets**: Kies uit kant-en-klare stijlen (*RC Blauw*, *Carbon Pit*, *Cyber Neon*, *Karmozijn*, *Smaragd*, *Geblokt*, *Middernacht*, *Transparant*). Race-lay-outs gebruiken standaard het klassieke blauwe verloop; resultatenlay-outs behouden hun standaardafbeelding totdat u deze aanpast.
- **Vulling & afbeelding**: Effen kleur (`0–100%` of **Transparant**), **Lineair/Radiaal/Conisch** verloop of afbeelding uit de mediabibliotheek met pasvorm, dekking en kleurtint/overvloeien.
- **Effecten**: **Patroonoverlay**, **Gloed**, **Vignet** en filters voor **Vervagen, Helderheid, Contrast en Verzadiging**.
- **Weergavebereik**: Kies voor letterbox-lay-outs tussen **Volledig scherm** of **Lay-outkader**.
---

## Coureuraudio-overschrijvingen {: #driver-audio }

Standaard gebruikt elke coureur de geluiden uit de [Coureureditor](driver-editor.nl.md). Elke lay-out heeft in de knoppenbalk een knop **Coureuraudio-overschrijvingen** (<span class="material-icons">graphic_eq</span>) om coureurgeluiden voor die specifieke lay-out te overschrijven (bijvoorbeeld gesproken rondetijden op een **Coureurstation**).

- **Standaard overerven**: Alle niet-aangevinkte velden erven eventuele overschrijvingen uit de [Race-editor](race-editor.nl.md#media-driver-audio) en anders automatisch het profiel van elke coureur. Zodra een slot op een lay-out is ingesteld, heeft dat per slot voorrang boven de race.
- **Per-slot overschrijven**: Schakel in de bewerkingsmodus een slot in voor een presetgeluid, geüpload bestand, tekst-naar-spraak (TTS) of **Geen** (dempen).
- **Alles op Geen zetten**: Klik in de bewerkingsmodus op **Alles op Geen zetten** om alle audio-slots van de coureur voor deze lay-out in één keer te overschrijven en te dempen. Gebruik **Ongedaan maken** om eerdere overschrijvingen te herstellen.
- **Alles resetten**: Reset alle overschrijvingen om terug te keren naar de coureurprofielen.
