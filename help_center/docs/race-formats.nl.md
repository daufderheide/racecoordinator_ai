# Raceformaten

!!! note "Vertaling in behandeling"
    Deze pagina is nog niet vertaald naar het Nederlands. De inhoud zal binnenkort beschikbaar zijn.

## Scoringssystemen

Race Coordinator AI biedt flexibele scoringsregels voor sprintraces, tijdheats en segmentraces:

- **Rangschikkingsmethoden heats**: Rangschik coureurs op **Meeste ronden**, **Snelste ronde** of **Snelste totale tijd** met aanpasbare tiebreakers.
- **Finishmethoden**: Einde van een heat op basis van **Rondenaantal** (vaste afstand) of **Afteltijd** (vaste duur).
- **Finish-modi & Automatische segmenten**: Bepalen hoe auto's hun heat afronden. Ondersteunt directe stroomuitval (`None`), doelafstand voltooien (`Allow`), enkele uitloopronde (`SingleLap`) en de geavanceerde **automatische segmentberekening** (`NoneAutoSegments` en `SingleLapAutoSegments`), die rondedeeltijden toekent zonder handmatige baaninspectie. Zie [Race-editor: Finish-opties en automatische segmentberekeningen](race-editor.nl.md#allow-finish-options).
- **Algemene race-eindstand**: Samenvoeging van prestaties over alle verreden heats.

---

## Crash and Learn (CNL) {: #crash-and-learn }

**Crash and Learn (CNL)** is een toevoeging op raceformaten die baanafgangen (crashes) bestraft en gedisciplineerd rijden bevordert. Het kan worden gecombineerd met elk standaard raceformaat (zoals Round Robin, Step Up, tijd- of rondenraces).

Indien ingeschakeld:
- **Crashlimieten & Diskwalificatie**: Rijders krijgen een maximaal aantal toegestane crashes voordat zij worden gediskwalificeerd (DQ) voor de heat. Bij diskwalificatie wordt de stroom van het spoor uitgeschakeld, de zwarte vlag getoond en de rijder onder niet-gediskwalificeerde deelnemers geplaatst.
- **Automatische Crashdetectie**: Het systeem herkent crashes automatisch op basis van een rondetijddrempel of via baanoproepknoppen per spoor.
- **Configureerbare Straffen**: Wedstrijdleiders kunnen ronde- en tijdstraffen instellen of het behaalde scorepercentage bij diskwalificatie aanpassen.
- **Heat-Reset-Opties**: Organisatoren kunnen instellen of crashes en diskwalificaties bij de start van elke heat worden gereset of behouden blijven voor de gehele race.

Zie voor alle opties [Race-Editor: Crash and Learn](race-editor.nl.md#crash-and-learn). Zie voor baangebruik [Racedag-Bediening: Crash and Learn-Operaties](raceday-operation.nl.md#crash-and-learn-operations).
