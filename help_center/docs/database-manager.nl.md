# Databasebeheer

Het scherm **Databasebeheer** stelt u in staat om geïsoleerde SQLite-databases in Race Coordinator 2 te organiseren, back-ups te maken, te herstellen en ertussen te schakelen. Elke database bevat een onafhankelijke verzameling coureurs, teams, banen, races, evenementen, seizoenen, gebruikersinterfaces en multimediamaterialen.

---

## Overzicht {: #overview }

Het scherm Databasebeheer is ingedeeld zoals de editors:

1. **Linkerkolom**: De naam van de geselecteerde database, de lijst **Opgeslagen databases** en een onderdelenmenu. De lijst toont alle databasebestanden die zijn opgeslagen in uw lokale applicatiemap; de actieve is gemarkeerd met **Actief**. Klik op een database om de details rechts te tonen. Bij meer dan zes databases verschijnt een filtervak, en de lijst klapt net als het onderdelenmenu in tot één regel.
2. **Kaarten (rechterkant)**: De geselecteerde database in kaarten in de groep **Database**: **Status** (of hij in gebruik is, en de knop om te wisselen), **Inhoud** (aantallen coureurs, teams en meer) en **Opslag** (racerecords, opgeslagen races en bestandsgrootte). Elke kaart toont in de kop een samenvatting van één regel; klik op de kop om de kaart open of dicht te klappen.
3. **Beheerwerkbalk (Bovenste koptekst)**: Biedt acties om databases aan te maken, te importeren, te exporteren, te dupliceren, te resetten of te verwijderen.

Met de knop **«** bovenaan de linkerkolom klapt u die in tot een smalle strook; **»** haalt hem terug.

---

## Databasestatistieken {: #database-statistics }

Wanneer een database uit de lijst is geselecteerd, tonen de kaarten **Inhoud** en **Opslag** realtime statistieken en het schijfruimtegebruik:

| Statistiek | Beschrijving |
| :--- | :--- |
| **Coureurs** | Totaal aantal geconfigureerde coureursprofielen. |
| **Teams** | Totaal aantal raceteams. |
| **Slotcars** | Totaal aantal slotcars. |
| **Banen** | Totaal aantal baanconfiguraties en hardware-aansluitingen. |
| **Races** | Totaal aantal geconfigureerde raceformaten en heat-rotaties. |
| **Evenementen** | Totaal aantal meerdelige evenementen. |
| **Seizoenen** | Totaal aantal seizoenskampioenschappen en puntensystemen. |
| **Assets** | Totaal aantal afbeeldingen, audioclips, afbeeldingssets, audiosets en rotaties. |
| **Racerecords** | Aantal voltooide race-uitslagen en hun schijfopslag (in MB). |
| **Opgeslagen Races** | Aantal lopende of gepauzeerde opgeslagen racesessies en hun schijfopslag (in MB). |
| **Totale Grootte** | De fysieke bestandsgrootte van de SQLite-database op de schijf (in MB). |

---

## Schakelen tussen Databases {: #switching-databases }

Race Coordinator 2 werkt met één actieve database tegelijk. De status van de geselecteerde database staat in de kaart **Status**:

- <span class="material-icons" style="color: #4ade80; vertical-align: middle;">check_circle</span> **Actief**: De database die momenteel door het systeem wordt gebruikt voor tijdwaarneming, racebeheer en gegevensopslag.
- <span class="material-icons" style="color: #94a3b8; vertical-align: middle;">check_circle_outline</span> **Database Gebruiken**: Verschijnt bij een database die op dit moment niet actief is.

### Hoe te schakelen

1. Klik op een inactieve database in de lijst **Opgeslagen databases**.
2. Klik in de kaart **Status** op **Database Gebruiken**.
3. Bevestig de wissel in het dialoogvenster.

> [!WARNING]
> Het wisselen van database reset onmiddellijk de actieve racesessiestatus en herlaadt alle gecachete assets, coureurs en baanconfiguraties vanuit de zojuist geactiveerde database.

---

## Een Database Aanmaken {: #creating-a-database }

Om een nieuwe database aan te maken:

1. Klik op de knop **Toevoegen** (<span class="material-icons" style="vertical-align: middle;">add</span>) op de bovenste werkbalk.
2. Voer een unieke naam in voor de nieuwe database in het dialoogvenster.
3. Klik op **OK**. Race Coordinator 2 maakt een schone SQLite-database aan die is geïnitialiseerd met het standaardschema en basisassets.

---

## Een Database Kopiëren {: #copying-a-database }

Om een bestaande database te dupliceren:

1. Selecteer de gewenste database in de lijst **Opgeslagen databases**.
2. Klik op de knop **Kopiëren** (<span class="material-icons" style="vertical-align: middle;">content_copy</span>) op de werkbalk.
3. Voer een unieke naam in voor het duplicaat.
4. Klik op **OK**. Alle coureurs, banen, races, seizoenen, assets en racehistorie worden naar het nieuwe bestand gekloond.

---

## Een Database Verwijderen {: #deleting-a-database }

Om een database definitief te verwijderen:

1. Selecteer de te verwijderen database in de lijst **Opgeslagen databases**.
2. Klik op de knop **Verwijderen** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">delete</span>) op de werkbalk.
3. Bevestig de verwijdering in het dialoogvenster.

> [!NOTE]
> De momenteel actieve database kan niet worden verwijderd. Schakel eerst over naar een andere database om deze te kunnen verwijderen.

---

## Fabrieksinstellingen Herstellen & Verwijderde Standaardraces Terughalen {: #factory-reset }

Als u de standaard fabrieksraces (*Lap Based*, *Fuel Race*, *Practice*), standaardbanen of standaardcoureurs hebt verwijderd, kunt u ze terughalen via **Databasebeheer** (`Beheren → Databases`):

1. **Actieve database resetten**: Selecteer de actieve database, klik op **Resetten** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">restart_alt</span>) op de werkbalk en bevestig de waarschuwingen. Alle aangepaste coureurs, banen, races en assets worden vervangen door schone fabrieksinstellingen (maak eventueel eerst een `.zip`-back-up).
2. **Nieuwe database aanmaken zonder verlies van huidige gegevens**: Klik op **Toevoegen** (`+`) in Databasebeheer om een aparte database met alle standaardraces en fabrieksinstellingen aan te maken.

> [!TIP]
> Als u alleen een standaard **scherm-lay-out** hebt verwijderd (en geen race), opent u de **Lay-out Editor** (`Beheren → Lay-outs`) en klikt u op **Lay-out toevoegen** (`+` / Nieuwe lay-out maken) om deze opnieuw aan te maken vanuit de ingebouwde sjablonen.

---

## Back-up en Herstel / Importeren en Exporteren {: #import-and-export }

### Exporteren (Back-up)

Om een draagbaar back-uparchief van een database te maken:

1. Selecteer de gewenste database.
2. Klik op de knop **Exporteren** (<span class="material-icons" style="vertical-align: middle;">file_download</span>) op de werkbalk.
3. Race Coordinator 2 genereert een `.zip`-archief met tijdstempel dat het SQLite-bestand en alle opgeslagen binaire assets bevat.

### Importeren (Herstel)

Om een eerder geëxporteerd database-archief te importeren:

1. Klik op de knop **Importeren** (<span class="material-icons" style="vertical-align: middle;">file_upload</span>) op de werkbalk.
2. Selecteer een `.zip`-archief vanaf uw computer.
3. Voer een unieke naam in voor de geïmporteerde database.
4. Race Coordinator 2 pakt de database uit en registreert deze in uw lokale installatie.
