# Rennformate

## Wertungssysteme

Race Coordinator AI bietet flexible Wertungsregeln für Sprintrennen, Zeitläufe und Segmentrennen:

- **Laufwertungsmethoden**: Platzierung der Fahrer in jedem Lauf nach **Meiste Runden**, **Schnellste Runde** oder **Schnellste Gesamtzeit** mit konfigurierbaren Tiebreakern.
- **Zielmethoden**: Laufende nach **Rundenzahl** (feste Renndistanz) oder **Countdown-Zeit** (feste Renndauer).
- **Zielerlaubnis-Modi & Automatische Segmente**: Bestimmen, wie Fahrzeuge ihren Lauf beenden. Unterstützt sofortige Stromabschaltung (`None`), Zieldistanz beenden (`Allow`), Einzelrundenabschluss (`SingleLap`) sowie die fortschrittliche **automatische Segmentberechnung** (`NoneAutoSegments` und `SingleLapAutoSegments`), die Streckenfortschritte ohne manuelles Ablesen erfasst. Siehe [Rennen-Editor: Zielerlaubnis-Modi & Automatische Segmentberechnungen](race-editor.de.md#allow-finish-options).
- **Gesamtrangliste**: Aggregation der Fahrerleistungen über alle Läufe hinweg.
