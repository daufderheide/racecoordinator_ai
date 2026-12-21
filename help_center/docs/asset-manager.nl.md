# Assetbeheer

## Overzicht {: #overview }

Met **Assetbeheer** kunt u al uw digitale racemedia uploaden, organiseren en beheren, waaronder audiobestanden, afbeeldingen, afbeeldingenseries en rotatieschema's in Race Coordinator AI.

Assets zijn aanpasbare bestanden om de race-ervaring persoonlijk te maken:

- **Geluidsbestanden:** Aangepaste audiomeldingen, startsignalen, finishhoorns en commentaren.
- **Audiosets:** Gecombineerde audiobronnen waarvan de items (geluidsclips of TTS-meldingen) geparametriseerd zijn met triggervariabelen zoals resterende/verstreken seconden, ronden of brandstofpercentage (`%`).
- **Afbeeldingen:** Auto-afbeeldingen, coureursavatars, aangepaste vlaggen, sponsorlogo's en achtergronden. RC AI heeft wapperende vlaggen en drie extra sets startlichten (**Neon**, **Panel**, **Dial**). U kiest ze per race in de race-editor, bij de afbeeldingen.
- **Afbeeldingensets:** Gecombineerde grafische bronnen uit meerdere frames (zoals brandstofmeters) die van `0%` tot `100%` zijn geparametriseerd.
- **Aangepaste rotatiesets:** Gebruikersgedefinieerde rotatieschema's geparametriseerd per aantal coureurs en heat-reeksen.

---

## Wat is een assetset? {: #asset-sets }

Een **assetset** bundelt gerelateerde items (audioclips, TTS-meldingen, beelden of rotatieschema's) tot **één enkele bron**. Elk item is **geparametriseerd** door runtime-variabelen (seconden, ronden, brandstof-`%`, triggermodus of aantal coureurs). U wijst die ene set toe in Race-, Coureur- of Lay-outinstellingen, en RC AI kiest tijdens de race automatisch het passende element:

*   **Racetimer (`Audioset`):**
    *   **Aftelling (`Default Countdown`):** Parametriseert 6 clips (`5`–`0`s, `Resterend`) en speelt elke cue op volgorde af.
    *   **Resterende seconden (`Default Seconds Left`):** Parametriseert markeringen (`300`–`5`s) in modus `Resterend`/`Verstreken` voor automatische tijdsmeldingen.
*   **Brandstof (`Afbeeldingenset` & `Audioset`):**
    *   **Meter (`Default Fuel Gauge`):** Parametriseert 11 beelden (`100%`–`0%`). Berekent `brandstof / capaciteit × 100` en toont `0%` of het dichtstbijzijnde frame.
    *   **Meldingen (`Default Fuel Level`):** Parametriseert cues op `100%` (Vol), `10%` (Laag) en `0%` (Leeg) vanuit één coureursveld.
*   **Aangepaste rotaties:** Geparametriseerd op **aantal coureurs** om direct het juiste schema te laden.

### De weg vinden {: #section-menu }

De linkerkolom bevat, van boven naar beneden:

- De lijst **Bibliotheek**: **Alle**, **Afbeeldingen**, **Beeldsets**, **Geluiden**, **Audiosets** en **Aangepaste rotatiesets**, elk met het aantal. Klik op een type om alleen dat type te tonen. Net als de opgeslagen lijsten in de editors klapt de lijst in tot één regel.
- Het opslaggebruik van de actieve database, per assettype.
- De uploadzone en de knoppen **Nieuwe afbeeldingenset**, **Nieuwe audioset** en **Nieuwe aangepaste rotatieset**.

De assets van het gekozen type staan aan de rechterkant, onder een balk met de naam van het type en het aantal assets.

---

## Assets toevoegen {: #adding-assets }

Onderaan de linkerkolom van Assetbeheer vindt u vier knoppen om nieuwe assets toe te voegen aan uw bibliotheek, afzonderlijk of in bulk:

1. **Uploadzone (Drop Zone):** Sleep bestanden rechtstreeks naar het gestreepte vak of klik erop om de bestandsverkenner te openen. U kunt meerdere bestanden tegelijk uploaden.
   - Ondersteunde afbeeldingsformaten: `.png`, `.jpg`, `.jpeg`, `.svg`, `.gif`, `.webp`.
   - Ondersteunde audioformaten: `.wav`, `.mp3`, `.ogg`.
2. **Nieuwe afbeeldingenset:** Opent de Afbeeldingenset-editor om meerdere opeenvolgende afbeeldingen te combineren tot animaties en statusmeters.
3. **Nieuwe audioset:** Opent de Audioset-editor om sequenties van geluiden te programmeren op basis van tijd, resterende ronden of brandstof.
4. **Nieuwe aangepaste rotatieset:** Opent de Rotatie-editor om gespecialiseerde baanwisselschema's te ontwerpen.

---

## Assetbibliotheek & Acties {: #asset-library }

De bibliotheek aan de rechterkant toont de opgeslagen beeld- en audio-assets in uw database.

Wanneer u met de muis over een assetkaart beweegt, verschijnen handige snelacties:
- **Audio afspelen:** Klik op de afspeelknop op audiokaarten om het geluid meteen te beluisteren zonder een editor te openen.
- **Afbeeldingsvoorbeeld:** Toont afbeeldingen in volledige resolutie en details van afzonderlijke frames in series.
- **Direct hernoemen:** Klik op de naam om de asset meteen in het overzicht te hernoemen.
- **Asset verwijderen:** Klik op het prullenbak-icoon om overbodige bestanden uit de database te wissen.

U kunt ook assets aanklikken om ze te selecteren. Bij geselecteerde items biedt de bovenste werkbalk acties voor bulksgewijs bewerken en verwijderen.

---

## Filters & Weergaveopties {: #filter-tabs }

Assetbeheer biedt deze functies om snel het juiste bestand te vinden:

- **Lijst Bibliotheek (linkerkolom):** Filter de bibliotheek op assettype (uw keuze wordt automatisch opgeslagen en hersteld bij een volgend bezoek). Elk type toont hoeveel assets u ervan heeft:
  - **Alle:** Toont elk bestand in de database.
  - **Afbeeldingen:** Enkelvoudige statische afbeeldingen (`.png`, `.jpg`, `.svg`, enz.).
  - **Beeldsets:** Animaties en brandstofmeters bestaande uit meerdere afbeeldingen.
  - **Geluiden:** Losse audioclips (`.wav`, `.mp3`, `.ogg`).
  - **Audiosets:** Geluidsverzamelingen gekoppeld aan numerieke drempelwaarden.
  - **Aangepaste rotatiesets:** Baanrotatieschema's voor heats.
- **Weergave-indeling (bovenaan de bibliotheek):** Schakel tussen **Lijstweergave**, **Kleine miniaturen**, **Middelgrote miniaturen** en **Grote miniaturen**.
- **Filteren op naam (bovenaan de bibliotheek):** Zoekveld dat de lijst in realtime filtert terwijl u typt.

---

## Afbeeldingensets & Percentagetoewijzing {: #image-sets }

Een **Afbeeldingenset** combineert meerdere frames in één bron waarin elke afbeelding is geparametriseerd met een **Percentage (`0%`–`100%`)**:

*   **Dynamische selectie:** Bij koppeling aan bijvoorbeeld **Brandstofmeter-afbeelding** rekent Race Coordinator AI de actuele status om naar procenten (`brandstof / capaciteit × 100`) en toont het `0%`-frame of de dichtstbijzijnde percentage-afbeelding.
*   **Percentages opnieuw berekenen (`sync`):** Sleep meerdere afbeeldingen naar de Afbeeldingenset-editor en klik op herberekenen om genummerde bestandsnamen te sorteren en automatisch percentages van `0%` tot `100%` toe te kennen.

---

## Audiosets en drempelwaarden {: #audio-sets }

Met een **Audioset** kunt u geluiden of gesproken meldingen koppelen aan concrete meetpunten in de race:

*   **Tijd in seconden:** Gebruikt in thema's voor startaftellingen en meldingen over resterende heattijd.
*   **Aantal ronden:** Gebruikt in thema's voor aankondigingen van resterende ronden voor de leider.
*   **Brandstofpercentage (%):** Gebruikt bij coureursinstellingen voor tankwaarschuwingen en voltankmeldingen.

### Dubbele triggermodi: Resterend vs. Verstreken

Elke melding kan worden ingesteld met een specifieke modus:
*   **Resterend (Aftellen):** Wordt geactiveerd wanneer de heat het nulpunt of de finish nadert.
*   **Verstreken (Optellen):** Wordt geactiveerd naarmate de race vordert vanaf de start.

---

## Assets gebruiken in thema's en lay-outs

Zodra uw bestanden zijn geüpload of gemaakt, zijn ze direct beschikbaar in alle onderdelen van Race Coordinator AI:

- Kies geluidseffecten in de [Race-editor](race-editor.nl.md#media-audio) voor rondetijden en finishfanfares.
- Koppel afbeeldingen in de [Coureureditor](driver-editor.nl.md) voor profielfoto's en avatars.
- Configureer visuele meters in de [Lay-outeditor](layout-editor.nl.md).
- Koppel aangepaste rotatiesets in de [Race-editor](race-editor.nl.md).
