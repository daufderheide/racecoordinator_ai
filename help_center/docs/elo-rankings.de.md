# Fahrer-ELO-Rangliste

Race Coordinator AI berechnet für jeden Fahrer und jedes Team eine Live-Fähigkeitswertung über ein **ELO-Wertungssystem**. Öffnen Sie das Fenster **ELO-Rangliste** am Renntag über **Fenster → ELO-Rangliste** (oder über eine benutzerdefinierte Aktionsschaltfläche), um die Gesamtrangliste zu prüfen, die möglichen Punkte im aktuellen Rennen zu sehen und Live-Änderungen zu verfolgen, sobald Fahrer das Ziel erreichen.

Demo-Rennen und echte Rennen haben jeweils ihre eigene Wertung. Während eines Demo-Rennens sehen Sie die **Demo-Wertung** unter einem gestreiften Hinweis **Demo-Daten**, sodass Sie ELO ausprobieren können, ohne Ihre echte Wertung zu berühren. **Nach Wertung sortieren** in der Renntag-Einrichtung, Club-Sync und die Ranglisten-Website nutzen immer nur die echte Wertung. Während eines Rennens mit ausgeschaltetem **Für die Fahrerrangliste verwenden** weist oben ein Hinweis darauf hin, dass dieses Rennen keine Wertung ändert: Sie sehen die möglichen Änderungen als Vorschau.

---

## Übersichtskarten

Oben im Fenster geben vier Karten einen schnellen Überblick:

- **Spitzenreiter**: Zeigt den Fahrer oder das Team mit der aktuell höchsten ELO-Wertung (inklusive Live-Prognose während eines laufenden Rennens).
- **Rennfortschritt**: Zeigt, wie viele Teilnehmer des aktuellen Rennens alle geplanten Läufe beendet haben (z. B. `2 / 6 Beendet`).
- **Größter Gewinner**: Hebt den Teilnehmer hervor, der anhand der aktuellen Platzierungen die meisten ELO-Punkte gewinnt.
- **ELO-System**: Zeigt die aktiven Parameter (`K=32 · Start 1500`).

---

## Filter & Duell-Steuerung

- **Gesamt- & Einzelrennen-Tabs**: Wenn ein Rennen geladen ist, stehen vier Tabs zur Auswahl:
  - **Gesamt: Alle Fahrer**: Globales ELO über alle gewerteten Rennen hinweg für alle Fahrer und Teams.
  - **Gesamt: Aktuelles Rennen**: Globales ELO über alle gewerteten Rennen, gefiltert auf die Teilnehmer des aktuellen Rennens (mit globalem Rang).
  - **Dieses Rennen: Alle Fahrer**: Rennbezogenes ELO ausschließlich aus früheren Läufen dieses Renntyps (ab `1500` pro Rennen) inkl. Live-Werten für alle bisherigen Teilnehmer.
  - **Dieses Rennen: Aktuelles Rennen**: Das rennbezogene ELO gefiltert auf die Teilnehmer des aktuellen Rennens.
- **Alle Duelle ausklappen**: Klappt die Direktduell-Karten aller Teilnehmer im aktuellen Rennen auf oder zu. Sie können auch direkt auf eine Teilnehmerzeile klicken.
- **Hinweis bei ungewerteten Rennen**: Ist **Für die Fahrerrangliste verwenden** deaktiviert (Standard bei Trainingsrennen), erscheint ein Hinweisbanner. **Gewinn / Verlust** und **Siegchance** bleiben als Vorschau sichtbar, während **Rennänderung** auf `0.0` bleibt.

---

## Tabellenspalten

Jede Spaltenüberschrift lässt sich auf- oder absteigend sortieren:

| Spalte | Hauptwert | Zusatzinfos / Abzeichen |
| :--- | :--- | :--- |
| **Rang** | Globaler ELO-Rang (`#1`, `#2`, …) | **`▲N` / `▼N`** zeigt die Veränderung gegenüber dem Vor-Renn-Rang anhand des aktuellen Rennstands. |
| **Fahrer** | Fahrer- oder Teamname | **`TEAM`** bei Teams; **`VORL`** bei vorläufiger Wertung (`< 5` gewertete Rennen); Status **`Im Rennen`**, **`Fährt (Läufe/Gesamt)`** oder **`Beendet`**. |
| **ELO-Wertung** | Aktuelle Live-ELO (`1512.3`) | **`Vor-Rennen → Live`** (`1521.8 → 1512.3`) während laufender gewerteter Rennen. |
| **Rennänderung** | Aktuelle ELO-Änderung (`+3.3`, `-9.5`) | **`Platz #N`** zeigt die aktuelle Gesamtplatzierung im Rennen. |
| **Gewinn / Verlust** | Maximaler Gewinn / Verlust (`+14.8 / -17.2`) | **`Erw. #N`** ist die anhand der ELO-Siegchancen erwartete Endplatzierung. |
| **Bilanz** | Bisherige gewertete Rennen und Siege | **`Vorher: +/-X.X`** zeigt die ELO-Änderung des letzten abgeschlossenen Rennens. |

---

## Direktduelle

Beim Aufklappen eines aktiven Teilnehmers erscheint pro Gegner eine Duell-Karte:

- **Gegner & Platzierung**: Gegnername, Vor-Renn-ELO und aktueller Rennrang (`#N`).
- **Siegchance**: Vor-Renn-Gewinnwahrscheinlichkeit gegen diesen Gegner.
- **Sieg / Niederlage**: Exakte ELO-Änderung bei Sieg oder Niederlage gegen diesen Gegner.
- **Effekt & Status**: Live-Beitrag dieses Duells (`Ausstehend`, `Vorne`, `Hinten`, `Gleichauf`, bzw. `Gewonnen`, `Verloren`, `Unentschieden` nach Zielankunft beider Fahrer). Die Summe aller Duelleffekte ergibt die **Rennänderung**.

---

## ELO-Verlauf über die Zeit

Unterhalb der Tabelle stellt das **ELO-Verlaufsdiagramm** die Entwicklung jedes Fahrers über die gewerteten Rennen des aktuell gewählten Tabs dar:

- **Achsen**: Die Y-Achse zeigt den **ELO-Wert** (inkl. gestrichelter Startlinie bei `1500`), die X-Achse **Rennname** und **Datum / Uhrzeit** (inkl. laufendem Live-Rennen).
- **Interaktive Legende**: Gleiche Steuerung wie bei den Renn- und Laufergebnis-Diagrammen:
  - **Mauszeiger bewegen**: Hebt die Linie eines Fahrers hervor (auch wenn ausgeblendet) und blendet die übrigen ab.
  - **Klick**: Blendet den Fahrer im Diagramm ein oder aus.
  - **Doppelklick**: Isoliert einen einzelnen Fahrer (erneuter Doppelklick stellt alle wieder her).
- **Tooltip**: Zeigt beim Überfahren jedes Rennpunkts Name, Zeitpunkt, ELO-Wert und Veränderung an.

---

## Berechnungsmethode

Alle Wertungen werden deterministisch auf dem Server berechnet (siehe [Für die Fahrerrangliste verwenden](race-editor.md#general-settings)):

1. **Startwert & K-Faktor**: Neue Fahrer und Teams starten bei **`1500.0`**. Der Basis-K-Faktor beträgt **`32`**, gleichmäßig auf alle `(N - 1)` Gegner aufgeteilt ($k = \frac{32}{N - 1}$).
2. **Erwartete Gewinnwahrscheinlichkeit**: $E_{A,B} = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$.
3. **Änderung**: $S_{A,B} \in \{1.0, 0.5, 0.0\}$ für Sieg, Unentschieden oder Niederlage; $\Delta_A = \sum_{B \neq A} k \cdot (S_{A,B} - E_{A,B})$.
4. **Vorläufiger Multiplikator (`VORL`)**: In den ersten **5** gewerteten Rennen werden ELO-Änderungen mit **`2×`** multipliziert.
5. **Gruppen, Teams & Demo-Trennung**: Gruppen werden jeweils innerhalb ihrer Gruppe gewertet; Teams erhalten eigene Team-Wertungen; Demo- und Echtrennen bleiben strikt getrennt.
