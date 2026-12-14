# Slotcar-editor

De **Slotcar-editor** houdt een lijst bij van je slotcars: wat ze zijn, in welke klasse ze rijden, hun schaal en hun afstelling. Open hem vanuit Race Day Setup met **Beheren → Slotcars**.

!!! note
    Kies in Race Day Setup een auto voor elke coureur en wissel auto's tussen de heats. Elke heat bewaart de auto zoals hij op de baan stond, dus de uitslagen houden de juiste auto, ook als je hem later aanpast.

    Het label **Preview** naast de titel betekent dat deze functie nog vorm krijgt. Ze kan nog flink veranderen, of zelfs verdwijnen, terwijl we feedback verzamelen. Laat ons weten wat je ervan vindt op GitHub of SlotForum.

## Overzicht

De Slotcar-editor werkt zoals de Team Editor:

- **Autokeuze**: De keuzelijst naast de paginatitel toont al je auto's, gesorteerd op naam.
- **Alleen-lezen**: Bij het openen zie je de gekozen auto met alle velden vergrendeld.
- **Bewerkmodus**: Klik op het **Bewerken**-icoon (potlood) om de velden te ontgrendelen. Tijdens het bewerken is de autokeuze vergrendeld.
- **Automatisch opslaan**: Wijzigingen worden op de achtergrond opgeslagen terwijl je ze maakt.
- **Wijzigingen verwerpen**: Verlaat je de editor met niet-opgeslagen of ongeldige wijzigingen, dan wordt om bevestiging gevraagd. Verwerpen zet de auto terug naar de laatst opgeslagen versie.

### De weg vinden {: #section-menu }

De naam van de auto, de opgeslagen slotcars en een onderdelenmenu staan in de linkerkolom, en de gegevens zijn kaarten aan de rechterkant, in de groep **Auto**: **Profiel**, **Afstelling**, **Je eigen velden** en **Notities**.

Elke kaart toont in de kop een samenvatting van één regel; klik op de kop om de kaart open of dicht te klappen. Klik op een onderdeel in het menu om het te openen en ernaartoe te scrollen.

De lijst **Opgeslagen slotcars** onder de naam toont al je auto's. Klik op een auto om hem te openen; heb je niet-opgeslagen wijzigingen, dan wordt je eerst iets gevraagd. Bij meer dan zes auto's verschijnt een filtervak, en de lijst klapt net als het onderdelenmenu in tot één regel.

Met de knop **«** bovenaan de linkerkolom klap je die in tot een smalle strook, zodat de kaarten de volle breedte krijgen; **»** haalt hem terug. Elke editor met een onderdelenmenu onthoudt deze keuze.

## Werkbalkacties

- **Terug**: Terug naar Race Day Setup.
- **Slotcar toevoegen (+)**: Maakt een nieuwe auto en opent hem om te bewerken.
- **Dupliceren**: Kopieert de gekozen auto onder een nieuwe, unieke naam. Handig voor een tweede auto van hetzelfde type.
- **Bewerken / Klaar**: Wisselt tussen alleen-lezen en bewerkmodus.
- **Verwijderen**: Verwijdert de gekozen auto na bevestiging.
- **Exporteren**: Slaat je slotcars op in een ZIP-bestand. Zie [Slotcars exporteren](#car-export).
- **Importeren**: Voegt slotcars toe uit een bestand. Zie [Slotcars importeren](#car-import).
- **Ongedaan maken / Opnieuw**: Stapt terug of vooruit door je recente wijzigingen.
- **Help (?)**: Start de rondleiding.

## De auto {: #car-profile }

De naam staat bovenaan de linkerkolom; de kaart **Profiel** bevat wat de auto is:

- **Naam**: Verplicht en uniek onder je auto's (bijvoorbeeld "Porsche 911 RSR #92").
- **Foto**: Kies een afbeelding of upload een foto van de auto.
- **Merk / fabrikant**: Bijvoorbeeld Scalextric, Carrera, Slot.it of NSR.
- **Klasse**: De klasse waarin de auto rijdt, zoals GT3 of Classic. Tijdens het typen worden de klassen van je andere auto's voorgesteld, zodat dezelfde klasse altijd hetzelfde gespeld wordt.
- **Schaal**: 1/24, 1/32, 1/43, 1/64 (HO), Anders of Niet ingesteld.

## Afstelling {: #car-setup }

De kaart **Afstelling** bevat hoe de auto is afgesteld. Elk veld is vrije tekst, zodat je het kunt beschrijven zoals jouw club dat doet:

- **Motor**: Bijvoorbeeld "Slot.it V12/4 21.5k", of pancake / inline voor HO.
- **Magneet**: Type en sterkte, of "geen" voor racen zonder magneet.
- **Chassis**, **Overbrenging** (bijvoorbeeld 9/27) en **Banden**.
- **Aangepast**: Vink aan als de auto anders is dan uit de doos; laat leeg voor een standaard auto.

De kaart **Notities** bevat alles wat verder over de auto te zeggen is.

## Je eigen velden {: #car-custom-fields }

In de kaart **Je eigen velden** kun je eigen velden toevoegen, voor alles wat je club bijhoudt (bijvoorbeeld gewicht, rondsel of gids). Klik in de bewerkmodus op **Velden beheren**:

- **Nieuw veld**: geef het een naam en kies een type: **Tekst**, **Getal**, **Ja / nee** of **Keuze uit een lijst** (één keuze per regel).
- **Bewerken**: hernoem een veld of pas de keuzes aan. Het type kan niet meer veranderen nadat het veld is toegevoegd.
- **Omhoog / omlaag**: verandert de volgorde van de velden.
- **Verwijderen**: verwijdert het veld, en de waarde bij elke auto, na bevestiging.

Elke auto krijgt dezelfde velden en houdt zijn eigen waarden. Een veld dat je leeg laat, blijft leeg.

## Slotcars in een race {: #car-in-race }

- **Race Day Setup**: klik in de lijst met coureurs die meedoen op het auto-icoon van een rij om een slotcar te kiezen. Een team kiest **Eén auto voor het team** of **Een auto per coureur**. Eén auto rijdt voor één coureur: een auto die een ander al heeft, is grijs, en een rij toont een waarschuwing als een onthouden keuze botst. RC AI onthoudt je keuze voor de volgende race.
- **Wisselen tussen de heats**: open op de racedag **Race Directeur → Slotcars…**. Daar staat de volgende heat baan voor baan; kies een andere auto en hij wordt meteen gewisseld. Tijdens een heat zijn de lijsten op slot.
- **Heats wijzigen**: het auto-icoon bij een coureur verandert zijn auto voor alle heats die nog niet gereden zijn.
- **Uitslagen**: elke heat bewaart een kopie van de auto zoals hij reed, dus een auto later aanpassen of verwijderen verandert oude uitslagen niet.

Het auto-icoon en de menuoptie Slotcars… verschijnen pas als er slotcars in de database staan.

## Auto's blijven in hun baan (IROC) {: #cars-in-lanes }

In een IROC-race blijven de auto's de hele race in hun baan en rouleren de coureurs door de banen, zodat elke coureur met elke auto rijdt.

- **Race-editor**: vink **Auto's blijven in hun baan (IROC)** aan in het onderdeel **Heats**.
- **Race Day Setup**: onder de lijst **Racende Coureurs** staat een vak **Auto's per baan**. Klik erop om de auto voor elke baan te kiezen. RC AI onthoudt de auto's per circuit. De auto-iconen bij de coureurs zijn verborgen, want de auto hoort bij de baan.
- **Wisselen tussen heats**: **Race Directeur → Slotcars…** toont elke baan met zijn auto. Een nieuwe auto telt vanaf de volgende heat die nog niet gereden is.
- **Uitslagen**: elke heat bewaart de auto van elke baan, dus je ziet welke coureur met welke auto reed.

## Slotcars in de resultaten {: #cars-in-results }

De resultaten tonen de auto waarmee elke rijder reed, zoals die in die heat was. Als je een auto later aanpast, blijven oude resultaten gelijk.

- **Heatresultaten** en de resultatenpagina van een rijder: elke heatkaart toont de auto naast de baan. Wijs hem aan om klasse, schaal en afstelling te zien.
- **Raceresultaten**: elke rijder toont zijn auto onder zijn naam. Reed hij met meer dan één auto (een IROC-race of een wissel), dan staat er hoeveel; wijs het aan om de lijst te zien.

## Autostatistieken {: #car-stats }

**Autostatistieken** laat zien hoe je slotcars het deden in je opgeslagen races. Open het met de grafiekknop bovenaan in de Slotcar-editor; het begint met de auto die je bekijkt. De filters staan in de linkerkolom (de knop **«** klapt die in), en de resultaten staan in een kaart aan de rechterkant, één rij per groep.

- **Groeperen op**: één rij per auto, klasse, afstelveld (merk, schaal, motor, magneet, chassis, overbrenging, banden), een van je eigen velden, baan of rijder. Kies een auto en groepeer op baan of rijder om te zien waar en met wie hij het snelst ging.
- **Filters**: beperk de resultaten tot één auto, klasse, baan of rijder.
- **Demoraces**: vink het aan om de resultaten van demoraces te zien.
- De cijfers gebruiken de auto van elke heat zoals die reed, dus een auto later aanpassen verandert ze niet. Ronden onder de minimale rondetijd van de race en ronden die niet meetellen voor records tellen niet mee.

## Slotcars exporteren {: #car-export }

Klik in de werkbalk op **Exporteren** om al je slotcars op te slaan in een ZIP-bestand, als back-up of om ze te delen met een andere club.

- **Formaat**: kies **CSV** of **Excel** voor een spreadsheet, of **JSON** voor een gestructureerd bestand.
- **Wat erin zit**: één rij per auto met alle gegevens: naam, foto, merk, klasse, schaal, set-up, Aangepast (Yes/No) en notities.
- **Je eigen velden**: elk eigen veld krijgt een kolom, met de naam van het veld.
- **Foto's**: de foto's van de auto's gaan in een map `images` in de ZIP, elke foto maar één keer. De kolom Picture noemt het bestand.
- **Geen id's**: auto's en velden worden op naam herkend, dus het bestand werkt in elke database.

## Slotcars importeren {: #car-import }

Klik in de werkbalk op **Importeren** om slotcars toe te voegen uit een CSV-, Excel- of JSON-bestand, of uit een ZIP van **Exporteren**. Download een sjabloon in het venster om met de juiste kolommen te beginnen.

- **Foto's**: gebruik een ZIP van Exporteren, of voeg de fotobestanden naast de CSV toe. De kolom Picture noemt het bestand.
- **Eerst een voorbeeld**: je ziet elke auto voordat er iets wordt opgeslagen. Een auto met een naam die je al hebt is een conflict: **Overslaan**, je auto **Overschrijven**, of **Automatisch hernoemen** om hem als kopie te importeren, zoals "Audi R8 (1)".
- **Overschrijven** verandert alleen wat in het bestand staat. Kolommen die het bestand niet heeft, houden hun waarde.
- **Schaal**: schrijf hem zoals de editor hem toont (1/24, 1/32, 1/43, 1/64 (HO) of Anders), of als 1:32, HO of 32. Een schaal die niet in de lijst staat, wordt als Anders geïmporteerd; de voorbeeldweergave meldt dat.
- **Je eigen velden**: een kolom die geen autogegeven is, wordt een van je eigen velden, gezocht op naam. Een veld dat je nog niet hebt wordt toegevoegd (uit een JSON-export met zijn type, anders als tekst), en een keuze die je nog niet hebt wordt aan het veld toegevoegd. Het voorbeeld laat zien wat er wordt toegevoegd.
