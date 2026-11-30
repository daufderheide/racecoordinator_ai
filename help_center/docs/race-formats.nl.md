# Raceformaten

## Scoringssystemen

Race Coordinator AI biedt flexibele scoringsregels voor sprintraces, tijdheats en segmentraces:

- **Rangschikkingsmethoden heats**: Rangschik coureurs op **Meeste ronden**, **Snelste ronde** of **Snelste totale tijd** met aanpasbare tiebreakers.
- **Finishmethoden**: Einde van een heat op basis van **Rondenaantal** (vaste afstand) of **Afteltijd** (vaste duur).
- **Finish-modi & Automatische segmenten**: Bepalen hoe auto's hun heat afronden. Ondersteunt directe stroomuitval (`None`), doelafstand voltooien (`Allow`), enkele uitloopronde (`SingleLap`) en de geavanceerde **automatische segmentberekening** (`NoneAutoSegments` en `SingleLapAutoSegments`), die rondedeeltijden toekent zonder handmatige baaninspectie. Zie [Race-editor: Finish-opties en automatische segmentberekeningen](race-editor.nl.md#allow-finish-options).
- **Algemene race-eindstand**: Samenvoeging van prestaties over alle verreden heats.
