# Saison-Editor

Mit dem **Saison-Editor** können Sie Meisterschaftssaisons erstellen, verwalten und überprüfen. Eine Saison verfolgt Platzierungen über mehrere abgeschlossene Rennen und Events hinweg, sammelt Meisterschaftspunkte für Fahrer, wendet Streichrennen-Regeln an und berechnet Tabellen in Echtzeit.

## Übersicht

Der Saison-Editor bietet eine umfassende Benutzeroberfläche zur Saisonverwaltung:

- **Saison-Auswahl**: Dieses Dropdown-Menü in der oberen Leiste listet alle gespeicherten Meisterschaftssaisons auf und ermöglicht das Umschalten sowie das Vor- und Zurückblättern.
- **Schreibgeschützter Modus**: Standardmäßig öffnet sich der Editor im schreibgeschützten Modus, um versehentliche Änderungen an Tabellen und Rennen zu verhindern.
- **Bearbeitungsmodus**: Durch Klicken auf das **Bearbeiten**-Symbol (Stift) in der Symbolleiste werden Eingabefelder und Funktionen zum Hinzufügen oder Entfernen von Rennen freigeschaltet.
- **Kontinuierliche automatische Speicherung**: Änderungen an Namen, Streichrennen und Rennzuordnungen werden automatisch im Hintergrund gespeichert.
- **Bearbeitungsmodus beenden**: Durch Klicken auf das **Fertig**-Symbol (Häkchen) wird die Saison validiert, gespeichert und der schreibgeschützte Modus wiederhergestellt.

### Orientierung {: #section-menu }

Der Saison-Editor funktioniert wie der [Rennen-Editor](race-editor.de.md): Der Saisonname, die gespeicherten Saisons und ein Bereichsmenü stehen in der linken Spalte, die Saison erscheint als Karten auf der rechten Seite, in der Gruppe **Saison**: **Einstellungen**, **Wertung** und **Rennen**.

Jede Karte zeigt in ihrer Kopfzeile eine einzeilige Zusammenfassung; ein Klick auf die Kopfzeile klappt die Karte auf oder zu. Klicken Sie im Menü auf einen Bereich, um ihn zu öffnen und dorthin zu scrollen.

Die Liste **Gespeicherte Saisons** unter dem Saisonnamen zeigt alle Ihre Saisons. Klicken Sie auf eine Saison, um sie zu öffnen; bei ungespeicherten Änderungen werden Sie vorher gefragt. Ab sieben Saisons erscheint ein Filterfeld, und die Liste lässt sich wie das Bereichsmenü auf eine Zeile einklappen.

Mit der Schaltfläche **«** oben in der linken Spalte klappen Sie diese zu einer schmalen Leiste ein, sodass die Karten die volle Breite bekommen; **»** holt sie zurück. Jeder Editor mit Bereichsmenü merkt sich diese Wahl.

---

## Symbolleisten-Aktionen

Die obere Symbolleiste stellt wichtige Bearbeitungs- und Verwaltungsaktionen bereit:

- **Zurück**: Kehrt zum vorherigen Bildschirm oder zum Renntag-Setup zurück.
- **Saison hinzufügen (+)**: Erstellt eine neue Saisonvorlage mit Standardwerten und wechselt in den Bearbeitungsmodus.
- **Saison duplizieren**: Klont die aktuelle Saison unter einem neuen, eindeutigen Namen.
- **Bearbeiten / Fertig**: Schaltet zwischen schreibgeschütztem Modus und Bearbeitungsmodus um (Tastaturkürzel: `Cmd/Ctrl+E`).
- **Saison löschen**: Löscht die ausgewählte Meisterschaftssaison nach Bestätigung dauerhaft.
- **Rückgängig / Wiederholen**: Nimmt letzte Änderungen während der Sitzung zurück oder wendet sie erneut an.
- **Hilfe (?)**: Startet die interaktive Führung, die jeden Bereich des Editors erklärt.

---

## Saisonkonfiguration {: #season-configuration }

Der Saisonname steht oben in der linken Spalte; die Karte **Einstellungen** enthält die Wertungsregeln:

- **Saisonname**: Ein eindeutiger Meisterschaftsname, der in Tabellen, Berichten und im Renntag-Setup angezeigt wird.
- **Streichrennen (Drops)**: Die Anzahl der schlechtesten Rennen, die von der Gesamtpunktzahl jedes Fahrers gestrichen werden, um verpasste Läufe oder schlechte Ergebnisse auszugleichen.

---

## Saisoninfo & Rennverwaltung {: #season-info-bar }

Oben in der Karte **Wertung** stehen der Status der Saison und die Schaltfläche zum Hinzufügen von Rennen:

- **Gefahrene Rennen**: Zeigt die Gesamtzahl der abgeschlossenen Rennen und Events an, die in der Saison enthalten sind.
- **Demo-Rennen-Abzeichen**: Weist darauf hin, ob Trainings- oder Demonstrationsrennen in der Saison aufgezeichnet wurden.
- **Rennen hinzufügen**: Klicken Sie im Bearbeitungsmodus auf **+ Rennen hinzufügen**, um beendete Rennen aus Ihrer Rennhistorie zur Saison hinzuzufügen.

---

## Saisonwertung {: #season-standings }

Die Karte **Wertung** berechnet und zeigt die Meisterschaftstabelle in Echtzeit an:

- **Platzierung & Podium**: Fahrer werden nach Gesamtpunkten sortiert; Gold-, Silber- und Bronzemedaillen heben die drei Erstplatzierten hervor.
- **Fahrername**: Vollständiger Name jedes teilnehmenden Fahrers.
- **Netto-Punkte**: Die maßgebliche Meisterschaftspunktzahl (Brutto-Punkte abzüglich Streichrennen).
- **Gestrichene Punkte**: Die Summe der gemäß Streichrennen-Einstellung abgezogenen Punkte.
- **Brutto-Punkte**: Die gesamten erzielten Rohpunkte aller bestrittenen Rennen.
- **Gefahrene Rennen**: Die Anzahl der Rennen, an denen der jeweilige Fahrer teilgenommen hat.
- **ELO-Rang**: Die Rangposition des Fahrers ausschließlich auf Basis der ELO-Wertung aus den in dieser Saison enthaltenen Rennen.
- **Saison-ELO**: Die ELO-Wertung des Fahrers, die ausschließlich aus den gewerteten Rennen dieser Saison berechnet wird (Startwert `1500.0`).

---

## Rennübersichten {: #race-breakdowns }

Die Karte **Rennen** listet jedes in der Saison enthaltene Rennen auf:

- **Aufklappbare Rennkarten**: Klicken Sie auf eine Karte, um die Ergebnisse, Platzierungen und Bonuspunkte pro Fahrer einzusehen.
- **Rennen entfernen**: Klicken Sie im Bearbeitungsmodus auf das Papierkorb-Symbol (<span class="material-icons">delete</span>), um ein Rennen aus der Saison zu entfernen.

---

## Rennpakete von anderen Computern importieren (`.rcpack`) {: #race-package-ingestion }

So führen Sie Rennergebnisse von anderen PCs oder Strecken in Ihrer Meisterschaftssaison zusammen:

- **Abgeschlossene Rennen exportieren**: Öffnen Sie auf dem Quell-PC die **Rennhistorie** (**Start → Rennhistorie** im Renntag-Setup oder **Datei → Rennhistorie** im Rennbildschirm), wählen Sie das abgeschlossene Rennen und seinen Durchlauf, und klicken Sie in der Karte **Teilen** auf **Paket exportieren** (<span class="material-icons">file_download</span>). Dadurch wird ein `.rcpack`-Archiv mit Rennverlauf, Rennkonfiguration, Rundenrekorden, Saisonpunkten und Fahrerprofilen erstellt.
- **Ein-Schritt-Saisonimport**: Öffnen Sie auf dem Zielcomputer den Saison-Editor, wechseln Sie in den Bearbeitungsmodus und klicken Sie auf **+ Rennen hinzufügen**. Klicken Sie im Dialog auf **Rennpaket importieren...** (<span class="material-icons">file_upload</span>) und wählen Sie die `.rcpack`-Datei.
- **Rennkonfiguration & Fahrerauflösung**: Ein interaktiver Dialog gleicht Fahrer und Rennkonfigurationen ab. Bei Namenskonflikten der Rennkonfiguration können Sie zwischen **Automatisch umbenennen**, **Überschreiben** oder **Bestehende verwenden** wählen. Fahrer können verknüpft oder neu angelegt werden.
- **Automatische Integration**: Rennkonfiguration, Rennergebnisse und Saisonpunkte werden in die lokale Datenbank übernommen und sofort zur Saison hinzugefügt, wobei Tabellenstand, Streichergebnisse und Tiebreaker in Echtzeit neu berechnet werden.

