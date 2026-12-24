# Layout-Editor

Der **Layout-Editor** bietet eine dedizierte Vollbild-Oberfläche zum Anpassen, Organisieren und Entwerfen visueller Bildschirmlayouts für Race Coordinator 2. Er teilt dieselbe vereinheitlichte Symbolleiste, Objektauswahl, Schreibschutz-Logik und den Bearbeitungsmodus-Lebenszyklus wie die Fahrer-, Strecken- und Renn-Editoren.

---

## Übersicht & Navigation

Der Layout-Editor kann an mehreren Stellen in der Anwendung aufgerufen werden:

- **Renntag-Setup-Symbolleiste**: Wählen Sie **Anpassen > Layout-Editor** (`/layout-editor` oder `/layout-manager`).
- **Renntag-Anpassen-Menü**: Wählen Sie **Anpassen > Layout-Editor** (`/layout-editor`). Das Navigieren während eines laufenden Rennens behält den Rennstatus bei.
- **UI-Editor**: Klicken Sie auf **Layout-Editor öffnen** im Bereich "UI-Layouts" des UI-Editors (`/ui-editor`).

### Schreibgeschützter Modus und Bearbeitungsmodus

- **Schreibgeschützter Modus (Standard)**: Layouteigenschaften, Canvas-Widgets, Dimensionen und Inspector-Felder sind vor versehentlichen Änderungen geschützt.
- **Bearbeitungsmodus**: Durch Klicken auf das Stiftsymbol (**Bearbeiten**) in der Symbolleiste werden der Layout-Canvas, die Zoom-Steuerung, das Neupositionieren/Größenändern von Widgets und die Inspector-Bearbeitung freigeschaltet.
- **Automatisches Speichern & Validierung**: Beim Beenden des Bearbeitungsmodus werden Änderungen validiert (z. B. Sicherstellen eines eindeutigen, nicht leeren Layout-Namens) und gespeichert. Ungültige Konfigurationen warnen den Benutzer und halten den Editor im Bearbeitungsmodus.
- **Änderungen verwerfen**: Beim Verlassen oder Navigieren mit ungespeicherten Änderungen wird das standardmäßige Bestätigungs-Modal angezeigt, um Datenverlust zu verhindern.
- **Rückgängig / Wiederholen**: Vollständig integriert mit Standard-Tastenkombinationen (<kbd>Strg</kbd>+<kbd>Z</kbd> / <kbd>Cmd</kbd>+<kbd>Z</kbd> und <kbd>Strg</kbd>+<kbd>Y</kbd> / <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>).

Alle integrierten Renntag-Sekundärfenster (**Laufergebnisse**, **Rennergebnisse**, **Saisonergebnisse**, **Prognoseergebnisse**, **ELO-Rangliste** und **Fahrerergebnisse**) sind im Layout-Editor frei aus elementaren Widgets gestaltbar (Raster, Linien-/Balkendiagramme, Laufauswahl, ELO-Filter, Statusbanner, Labels und Aktionsschaltflächen). Konfigurieren Sie die Einträge und benutzerdefinierten Layouts des Ansicht-Menüs direkt im **Menüleisten**-Widget.

---

## Symbolleisten-Aktionen

Die obere Symbolleiste bietet standardisierte Verwaltungsaktionen:

- **Layout-Auswahl**: Dropdown-Menü zur Auswahl eines beliebigen System- oder benutzerdefinierten Layouts, natürlich sortiert mit lokalisierten Standardnamen (*Standard Renntag-UI*, *Standard Trainings-UI*, *Standard Fahrerstand-UI*).
- **Bearbeiten / Fertig**: Schaltet zwischen schreibgeschütztem Modus und Bearbeitungsmodus um.
- **Widget-Bibliothek (<span class="material-icons">widgets</span>)**: Schaltet die Sichtbarkeit des frei schwebenden Widget-Bibliotheks-Werkzeugkastens um.
- **Widget-Konfiguration (<span class="material-icons">tune</span>)**: Schaltet die Sichtbarkeit des Widget-Konfigurationspanels um.
- **Startampel-Vorschau (<span class="material-icons">visibility</span>)**: Schaltet eine Live-Vorschau der Startampel-Sequenz auf dem Canvas um, ohne ein echtes Rennen zu starten.
- **Layout hinzufügen (<span class="material-icons">add</span>)**: Öffnet einen Vorlagenauswahldialog, mit dem Sie ein neues Layout aus einem beliebigen Standard-Race-Coordinator-2-Layout (*Renntag (RC2)*, *Training (RC2)*, *Kraftstoff (RC2)*, *Fahrerstand (RC2)*) oder mit einem vollständig leeren Layout erstellen können.
- **Layout kopieren (<span class="material-icons">content_copy</span>)**: Dupliziert das aktuell ausgewählte Layout unter einem eindeutigen Namen (z. B. *Layout-Name (Kopie)*).
- **Layout löschen (<span class="material-icons">delete</span>)**: Löscht das aktuelle benutzerdefinierte Layout nach Bestätigung. Standard-Systemlayouts sind geschützt und können nicht gelöscht werden.
- **Geführte Tour (<span class="material-icons">help_outline</span>)**: Startet eine interaktive geführte Tour zur Erklärung der Layoutauswahl, Symbolleiste, Arbeitsfläche, Widget-Bibliothek und des Widget-Inspectors.

---

## Arbeitsfläche & Auflösungssteuerung {: #layout-controls }

In der Steuerleiste unterhalb der Symbolleiste:

### Seitenverhältnis & Auflösungs-Voreinstellungen
Wählen Sie ein Seitenverhältnis-Preset (**16:9**, **16:10**, **4:3**, **21:9**, **Benutzerdefiniert** oder **Dynamische Höhe (1920px scrollbar)**), um die Basisdimensionen der Arbeitsfläche (z. B. 1920×1080, 1920×1200, 1440×1080) automatisch zu konfigurieren. Bei **Dynamische Höhe** bleibt die Basisbreite auf 1920 px, der Skalierungsmodus wechselt auf **An Breite anpassen**, und die Seitenhöhe passt sich automatisch an alle Widgets und ausklappbaren Inhalte an.

### Skalierungsmodi
- **Automatisch einpassen (Uniform Scale)**: Behält das Seitenverhältnis der Widgets bei und passt sie an den Zielbildschirm an.
- **Auf Bildschirm dehnen (Stretch)**: Dehnt Widgets unabhängig über Breite und Höhe.
- **Fest / 1:1 Pixel-Mapping**: Behält exakte Pixeldimensionen ohne Skalierung bei.
- **An Breite anpassen (Scrollbare Arbeitsfläche)**: Skaliert die Breite proportional zur Fensterbreite und ermöglicht vertikales Scrollen für hohe Analyse- und Ergebnisseiten.

### Zoom-Steuerung
- Stellen Sie den Zoom stufenlos von **25%** bis **400%** mit den Schaltflächen **-** und **+** oder durch direkte Eingabe des Prozentwerts ein.
- Klicken Sie auf **Zoom zurücksetzen**, um 100% Zoom wiederherzustellen.
- Zoom-Einstellungen werden im lokalen Browserspeicher pro Layout gespeichert.

### Widget-Bibliothek & Konfigurationssteuerung {: #widget-panels }

Öffnen Sie im Widget **Laufliste** den Bereich **Inhalt** und wählen Sie unter **Layout** die Option **Tabelle**, um jeden Lauf in einer Zeile darzustellen. Legen Sie fest, ob Status, Gruppen und Spurbelegung angezeigt werden. Die Spurbelegung verwendet die aktuellen Fahrer- und Teamnamen. Spurfarben können unabhängig ausgeschaltet werden. Unter **Karten** stehen die Laufkarten und Zusammenfassungen zur Verfügung. Aktivieren Sie **Ausklappbare Laufdetails** und wählen Sie eine Laufnummer, um die Spurbelegung, Live-Zeiten oder Ergebnisse zu sehen.

Fügen Sie für eine Rekordanzeige Beschriftungs-Widgets hinzu und wählen Sie unter **Inhaltsquelle** einen Rekordhalter oder einen Wert aus. Als Quellen stehen die Allzeit-Bestzeit, das Allzeit-Bestergebnis, die beste Runde des aktuellen Rennens und die beste Runde des aktuellen Laufs zur Verfügung. Für Zahlen können Sie null bis drei Nachkommastellen wählen. Bei fehlenden Daten stehen Striche, ein leeres Feld oder eigener Text zur Auswahl. Verwende normale Labels für Überschriften und positioniere jedes Widget auf der Arbeitsfläche.

Wählen Sie unter **Inhaltsquelle** den **Renntimer**, um die Rennzeit separat zu platzieren. Die Beschriftung folgt der eingebauten Timeranzeige einschließlich automatischer Countdowns. Der Editor zeigt zum Positionieren eine Beispielzeit an. Fügen Sie für eine Überschrift eine separate Textbeschriftung hinzu.

In der Haupt-Symbolleiste links neben dem Countdown-Vorschausymbol angeordnet:
- **Widget-Bibliothek (<span class="material-icons">widgets</span>)**: Schaltet die Sichtbarkeit des frei schwebenden Widget-Bibliotheks-Werkzeugkastens um. Ein Klick stellt den Kasten wieder her, falls er minimiert oder außerhalb des sichtbaren Bildschirmbereichs verschoben wurde.
- **Widget-Konfiguration (<span class="material-icons">tune</span>)**: Schaltet die Sichtbarkeit des Widget-Konfigurationspanels um. Wenn es ausgeblendet ist, kann sich die Arbeitsfläche über die gesamte Seitenbreite erstrecken, sofern es das Seitenverhältnis des Layouts erlaubt (wie im schreibgeschützten Modus).
- **Dunkles / Gelbes Panel (<span class="material-icons">dark_mode</span> / <span class="material-icons">light_mode</span>)**: Befindet sich in der Kopfzeile des Werkzeugkastens, um die Widget-Bibliothek zwischen dem klassischen gelben Design und dem dunklen Modus umzuschalten (wird im Browser gespeichert).
- **Position zurücksetzen (<span class="material-icons">restart_alt</span>)**: Setzt den Werkzeugkasten über die Schaltfläche in der Kopfzeile sofort an die Standardursprungsposition `(0, 0)` oben links zurück.
- **Minimieren (<span class="material-icons">keyboard_arrow_up</span> / <span class="material-icons">keyboard_arrow_down</span>)**: Klappt den Werkzeugkasten auf eine kompakte Titelleiste zusammen, um Platz auf der Arbeitsfläche freizugeben.

---

## Widget-Arbeitsfläche & Inspector {: #canvas-and-widgets }

Die Arbeitsfläche dient als authentische Live-Vorschau Ihres Layouts, genau so, wie Fahrer und Zuschauer es während eines Rennens erleben. Im **Bearbeitungsmodus** können Sie alle Widgets des Layouts hinzufügen, entfernen, neu positionieren, skalieren und konfigurieren.

### Arbeitsflächen-Interaktionen
- **Platzierung & Auswahl**: Klicken Sie direkt auf ein Widget auf der Arbeitsfläche oder wählen Sie es aus dem Dropdown-Menü in der oberen Leiste aus.
- **Neupositionierung & Dimensionierung**: Ziehen Sie Widgets frei über die Arbeitsfläche. Verwenden Sie den Inspector, um exakte numerische Werte für **X**, **Y**, **Breite** und **Höhe** einzugeben.
- **Tastaturnavigation**:
  - <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Verschiebt das ausgewählte Widget um 1 Pixel.
  - <kbd>Shift</kbd> + Pfeiltasten: Verschiebt das Widget um 10 Pixel.
  - <kbd>Entf</kbd> oder <kbd>Rücktaste</kbd>: Entfernt das ausgewählte Widget.
- **Spuren replizieren**: Replizieren Sie eine ausgewählte Spurenspaltenkarte über alle aktiven Spuren, Positionen, Gesamtwertungen oder Fahrer-Startnummern.
- **Erkennung & Reparatur gestapelter Spalten**: Der Editor erkennt automatisch doppelte oder überlappende Spalten in Spurgittern. Ein Warnbanner bietet eine Ein-Klick-Schnellkorrektur oder eine Prüfung im Dialog an.

### Verfügbare Widgets & Konfigurationsoptionen

Race Coordinator 2 enthält eine umfangreiche Sammlung integrierter Widgets:

1. **Bestenliste / Tabelle (Leaderboard / Grid)**:
   - **Zweck**: Zeigt eine tabellarische Live-Bestenliste der Fahrer, Positionen, Rundenanzahlen, Telemetriewerte und Abstände an.
   - **Konfigurationsoptionen**: Datenquelle (**Heat-Daten** vs. **Gesamt-Renndaten**), **An Spuranzahl anpassen** (bei Heat-Daten-Tabellen passt sich das Raster im Rennbetrieb automatisch an die aktive Spuranzahl der Strecke an, sodass ein Layout für 2, 4, 6 oder mehr Spuren funktioniert), benutzerdefinierte Spaltenreihenfolge und -sichtbarkeit, Zeilenhöhen, Sortierregeln, automatisches Blättern und benutzerdefinierte Typografie.
2. **Spurenspalte (Lane Column - Modulare Karten)**:
   - **Zweck**: Zeigt Telemetriedaten für eine einzelne Spur, Position, Gesamtwertung oder (als eigenständige Karte für **Heat Bahnanrufe** oder **Gesamt Bahnunterbr.**) die Gesamtzahl aller Pausen und Bahnanrufe als eigenständige modulare Karte an.
   - **Konfigurationsoptionen**: Zielbindung (**Streckenspur 1–8**, **Heat-Position**, **Gesamtwertung** oder **Fahrer-Startplatz**; ausgeblendet, wenn bei Bahnanruf-Widgets der **Bereich** auf **Gesamt** steht), bis zu 8 umlaufende **Einschub-Slots (Insets)** für Fahrerfotos, Zusatzmetriken oder Badges, Titelleiste, Textausrichtung, Vorder-/Hintergrundfarben, Rahmen und Schriftgrößen.
3. **Timer & Gesamtzeit (Total Time)**:
   - **Zweck**: Zeigt die verbleibende Heat-Zeit, abgelaufene Heat-Zeit oder gesamte Event-Dauer an.
   - **Konfigurationsoptionen**: Anzeige-Voreinstellungen (**Dynamisch**, **Minuten & Sekunden**, **Volle Uhrzeit**, **Sekunden gesamt**), Schwellenwerte für Untersekunden-Präzision, Format-Vorschau, **Statustext**-Einstellungen (Hauptschalter **Statustext zeigen**, **Großbuchstaben**-Option sowie individuelle Einstellungen für **Anzeigen**, benutzerdefinierten Text, Position **Oben** / **Unten**, **Äußerer Schein** [Farbe, Größe, Intensität] und **Pulsieren** [Zyklus, min. Deckkraft, Skalierung] für **Auto-Start**, **Auto-Weiter**, **Aufwärmen**, **Abkühlen** und **Zielerlaubnis**) sowie individuelle Typografie- und Schriftgrößenoptionen im Bereich **Text**.
4. **Startampel-Widget (Countdown)**:
   - **Zweck**: Visuelle Startampel-Sequenz mit synchronisierten Tonsignalen.
   - **Konfigurationsoptionen**: Lampenanzahl (1 bis 10), horizontale oder vertikale Ausrichtung, Einblend-Animation, Hintergrundunschärfe und Leuchteffekte.
5. **Aktionstasten (Action Buttons)**:
   - **Zweck**: Interaktive Schaltflächen für die Rennleitung.
   - **Konfigurationsoptionen**: Aktionen (**Start/Pause**, **Gelbe Flagge / Bahnruf**, **Audioansage**, **Zurücksetzen**, **Layout-Wechsel**), Beschriftungen, Material-Icons und Farbgestaltung.
6. **Rekorde-Widget (Records)**:
   - **Zweck**: Zeigt Strecken- und Session-Rekorde (schnellste Runde aller Zeiten, Spur-Rekorde, Rundenrekorde) an.
   - **Konfigurationsoptionen**: Rekordtypen, Titelformatierung, Schriftarten und Hintergrundstile.
7. **Bild-Widget (Image)**:
   - **Zweck**: Zeigt Streckengrafiken, Sponsorenbanner, Clublogos und Grafikelemente an.
   - **Konfigurationsoptionen**: Bildpfad, Skalierungsmodus (**Einpassen**, **Füllen**, **Dehnen**), Deckkraft und Eckenabrundung.
8. **Text-Info-Widgets (Heat-Info, Rennname, Eventname, Saisonname, Streckenname)**:
   - **Zweck**: Zeigt dynamische Rennmetadaten (Rennname, Aktueller Lauf, Streckenname, Eventname, Saisonname) an.
   - **Konfigurationsoptionen**: Bei **Heat-Info** und **Rennname** lässt sich die Beschriftung unter **Inhalt** ein-/ausblenden (**Beschriftung anzeigen**) und anpassen (**Beschriftungstext**), zusätzlich zu Schriftart, Größe, Stil, Ausrichtung und Farben.
9. **Menüleisten-Widget (Menu Bar)**:
   - **Zweck**: Obere Renntag-Menüleiste: **Start** (zurück zur Vorbereitung, Speichern, Export, Verlauf), **Rennsteuerung** (Laufsteuerung, Bahnstrom, Korrekturen), **Ansicht** (Zusatzfenster), **Anpassen** (Editoren), **Einstellungen** (Sprache) und **Hilfe**. Ein Abzeichen rechts zeigt, wer angemeldet ist (Zuschauer, Rennleiter oder Admin); ein Klick darauf meldet an oder ab.
   - **Konfigurationsoptionen**: Sichtbarkeit von **Start**, **Rennsteuerung**, **Ansicht**, **Anpassen** und **Einstellungen** unter **Inhalt** umschalten (standardmäßig alle aktiviert; **Hilfe** wird immer angezeigt und kann nicht entfernt werden), sowie Menütext-Typografie, Farben, Hintergrund, Rahmen (einschließlich **Rahmenleuchten**) und Layout-Optionen.
10. **Kommende Läufe (Nächster Heat & On Deck)**:
    - **Zweck**: Informiert Fahrer über die Aufstellung des nächsten Laufs und anstehende Spurenwechsel.
    - **Konfigurationsoptionen**: Bei **Nächster Heat** lässt sich der Titel unter **Inhalt** ein-/ausblenden (**Titel anzeigen**) und anpassen (**Titeltext**); zudem stehen Titel-Leuchten, Zeilenschattierung, Kontrast abwechselnder Zeilen und Typografie zur Verfügung. Sowohl **Nächster Heat** als auch **On Deck** unterstützen unter **Layout** einen konfigurierbaren **Zeilenabstand** (**Auto**, **Kompakt** oder **Benutzerdefiniert** mit Pixelwerten für **Zeilenlücke** und **Zeilenpolsterung**).
11. **Benutzerdefinierte Widgets (Custom Widgets)**:
    - **Zweck**: Lädt dynamisch externe Webkomponenten und Telemetrieanzeigen aus Ihrem benutzerdefinierten Widget-Ordner.
    - **Konfigurationsoptionen**: Benutzerdefinierte Eigenschaften (Farben, Schwellenwerte, Schalter, Texte) aus dem Widget-Manifest.
12. **Drift-Anzeige-Widget (Drift Indicator)**:
    - **Zweck**: Zeigt eine Anzeige an, wenn ein Fahrer während des Laufs eine Drift-Runde erzielt. Wenn es im Layout vorhanden ist (als eigenständiges Widget, Tabellenspalte oder Inset-Slot), ersetzt es automatisch die standardmäßige "DRIFT"-Markierung unter der Rundenzeit.
    - **Konfigurationsoptionen**: Anzeigemodus (**Statischer Text** mit anpassbarem Text, Typografie und Textfarbe oder **Asset-Bild** aus der Bildbibliothek), Spurenzuordnung, Hintergrundfarbe (mit optionaler Spurfarbenübernahme), Rahmen und Inset-Platzierung.
13. **Mindestrundenzeit-Anzeige-Widget (Min Lap Time Indicator)**:
    - **Zweck**: Zeigt eine Anzeige an, wenn ein Fahrer ein Mindestrundenzeit-Ereignis auslöst, und bleibt sichtbar, bis der Fahrer seine nächste gültige Runde beendet. Unterstützt eigenständige Widgets, Tabellenspalten und Inset-Slots.
    - **Konfigurationsoptionen**: Anzeigemodus (**Statischer Text** mit anpassbarem Text, Typografie und Textfarbe oder **Asset-Bild** aus der Bildbibliothek), Spurenzuordnung, Hintergrundfarbe (mit optionaler Spurfarbenübernahme), Rahmen und Inset-Platzierung.
14. **Fehlstart-Anzeige-Widget (False Start Indicator)**:
    - **Zweck**: Zeigt eine Anzeige an, wenn ein Fahrer einen Fehlstart auslöst, und bleibt sichtbar, bis der Fahrer seine nächste gezählte Runde beendet oder ein neuer Lauf gestartet wird. Unterstützt eigenständige Widgets, Tabellenspalten und Inset-Slots.
    - **Konfigurationsoptionen**: Anzeigemodus (**Statischer Text** mit anpassbarem Text, Typografie und Textfarbe oder **Asset-Bild** aus der Bildbibliothek), Spurenzuordnung, Hintergrundfarbe (mit optionaler Spurfarbenübernahme), Rahmen und Inset-Platzierung.
15. **Uhr-Widget (Clock)**:
    - **Zweck**: Zeigt die lokale PC-Zeit (oder eine beliebige IANA-Zeitzone) digital, analog oder kombiniert an.
    - **Konfigurationsoptionen**: Anzeigestil (**Digital**, **Analog** oder **Beide** gestapelt, nebeneinander oder im Zifferblatt), 12/24-Stunden- oder Auto-Format, Sekunden, führende Nullen, AM/PM, blinkendes/benutzerdefiniertes Trennzeichen, feste Ziffernbreite, Leuchteffekt, optionale Datumsanzeige (oben, unten oder in einer Zeile mit Vorlagen oder eigenem Muster), Zeitzonenlabel, analoge Zifferblatt-Vorlagen (*Klassisch*, *Modern*, *Bahnhofsuhr*, *Motorsport-Chronograph*, *Retro-Vintage*), Zifferblattform, Ziffern, Skalenstriche, Zeigerstile, tickender oder gleitender Sekundenzeiger sowie individuelle Typografie- und Farboptionen für alle Elemente.

Ausführliche Informationen zur Widget-Gestaltung und Entwicklung eigener Widgets finden Sie im [UI-Editor-Leitfaden](ui-editor.de.md) und im [Leitfaden für benutzerdefinierte Widgets](custom-widgets.de.md).

16. **Diagramme, Analysen & Elementare Fenster-Widgets**:
    - **Renn-Liniendiagramm (`race-line-graph`)**, **Runden-Balkendiagramm (`lap-bar-chart`)**, **ELO-Verlaufsdiagramm (`elo-history-graph`)**, **Streckenrekorde (`track-records`)**, **Lauf-Spurdetails (`heat-expanders`)**, **Fahrerergebnisse (`driver-profile`, `driver-stats`, `driver-overall-standing`, `driver-heat-participations`)**, **Laufauswahl (`heat-selector`)**, **ELO-Filterleiste (`elo-filter-bar`)**, **Statusbanner (`status-banner`)**, **Saisonrennen-Aufschlüsselung (`season-race-breakdown`)**, **ELO-Direktvergleiche (`elo-matchups`)**, **ELO-Tabelle (`elo-table`)** und **Prognosetabelle (`prediction-table`)** ermöglichen vollständig frei konfigurierbare Ergebnis- und Analysefenster (einschließlich Gesamt- und Spurrekorden).
    - **Erweiterungen**: Raster unterstützen die Spalte **Fahrzeugname (`car.name`)**, **Laufquelle**, **Klick auf Zeile** (*Fahrerergebnisse öffnen*) und **Mit Inhalt erweitern (Seite verschieben)** für vertikale Raster und Ergebnistabellen (auf Ergebnis-, Saison-, Prognose- und ELO-Seiten aktiviert, sodass nur eine Seitenbildlaufleiste benötigt wird); die **Menüleiste** erlaubt eigene **Einträge im Ansicht-Menü**.

17. **Letzte-Rundenzeit-Anzeige-Widget (Lauf- & Gesamtdaten)**:
    - **Zweck**: Zeigt einen grünen oder roten Richtungspfeil an, der die letzte Rundenzeit eines Fahrers mit einem konfigurierbaren Vergleichswert vergleicht (z. B. persönlicher Durchschnitt, Median, vorherige Runde, persönliche Bestzeit, Werte des Lauf- oder Gesamtführenden, Spur-/Streckenrekorde oder eine benutzerdefinierte Zielzeit). Verfügbar unter **Heat Data** (`lastLapTimeIndicator`) und **Overall Race Data** (`overallLastLapTimeIndicator`), unterstützt eigenständige Karten, Rasterspalten, `lane-view`-Spalten und Inset-Slots.
    - **Konfigurationsoptionen**: **Vergleichswert**, **Zielzeit (s)** (bei benutzerdefiniertem Ziel), **Pfeilrichtung** (**Grün hoch / Rot runter** oder **Grün runter / Rot hoch**), Zuordnung, Ausrichtung und Rahmenstil.

---

## Import, Export & Migration

- **Layout importieren**: Importieren Sie eine vorhandene Layout-JSON-Datei.
- **Layout exportieren**: Laden Sie das aktive Layout als JSON-Datei herunter.
- **Backups vor Migration**: Stellen Sie für Layouts aus älteren Versionen Sicherungs-Snapshots wieder her oder exportieren Sie Migrationsdiagnosen zur Fehlerbehebung.
---

## Layout-Hintergrund {: #canvas-background }

Jedes Layout verwaltet seinen eigenen Hintergrund unabhängig. Klicken Sie im **Bearbeitungsmodus** auf eine leere Fläche oder auf die Schaltfläche **Layout-Hintergrund** (<span class="material-icons">wallpaper</span>), um den Hintergrund-Inspektor zu öffnen:

- **Vorlagen**: Wählen Sie vorgefertigte Stile (*RC Blau*, *Carbon-Box*, *Cyber-Neon*, *Karmesin-Apex*, *Smaragd-Kurs*, *Kariert*, *Mitternacht*, *Transparent*) oder setzen Sie auf Standard zurück. Race-Day-Layouts verwenden standardmäßig den blauen RC-Verlauf; Ergebnis-Layouts verwenden weiterhin das Standard-Ergebnisbild, solange nichts anderes gewählt wird.
- **Füllung & Bild**: Volltonfarbe (mit Deckkraft `0–100%` oder **Transparent**), **Linear/Radial/Konisch**-Verläufe oder eigene Bilder aus der Asset-Bibliothek inkl. Skalierung, Ausrichtung, Deckkraft sowie Farbtönung & Mischmodus.
- **Effekte**: Kombinierbare **Musterüberlagerung** (Telemetriegitter, Carbonfaser, Rennstreifen, Zielflagge, Punktraster, Scanlines), **Primär-/Sekundärlicht**, **Vignette** sowie **Unschärfe-, Helligkeits-, Kontrast- und Sättigungsfilter**.
- **Anzeigebereich**: Legen Sie bei Letterbox-Layouts fest, ob der Hintergrund das **Vollbild** oder nur den **Layout-Rahmen** ausfüllt.
---

## Fahrer-Audio-Überschreibungen {: #driver-audio }

Im Standardbetrieb verwendet jeder Fahrer die im [Fahrer-Editor](driver-editor.de.md) konfigurierten Sounds. Jedes Layout bietet in der Steuerungsleiste die Schaltfläche **Fahrer-Audio-Überschreibungen** (<span class="material-icons">graphic_eq</span>), um fahrerspezifische Audioereignisse für dieses Layout gezielt zu überschreiben (z. B. Sprachansagen auf einem **Fahrerstand**-Layout, während der Hauptbildschirm Signaltöne abspielt).

- **Standardmäßig Vererbung**: Standardmäßig erbt jeder Slot etwaige Überschreibungen aus dem [Renn-Editor](race-editor.de.md#media-driver-audio) und andernfalls das individuelle Profil des jeweiligen Fahrers. Gesetzte Layout-Überschreibungen haben pro Slot Vorrang vor Renn-Überschreibungen.
- **Slot-Überschreibung**: Aktivieren Sie im Bearbeitungsmodus beliebige Slots für Preset-Sounds, hochgeladene Audio-Assets, Sprachansagen (Text-to-Speech) oder **Keine** (Stumm).
- **Alle auf „Keine“ setzen**: Klicken Sie im Bearbeitungsmodus auf **Alle auf „Keine“ setzen**, um alle Fahrer-Audio-Slots für dieses Layout in einem Schritt stummzuschalten. Mit **Rückgängig** stellen Sie die vorherigen Überschreibungen wieder her.
- **Alle zurücksetzen**: Mit **Alle Überschreibungen zurücksetzen** erben wieder alle Slots die Fahrerprofile.
