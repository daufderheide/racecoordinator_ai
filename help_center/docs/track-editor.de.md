# Strecken-Editor

Der **Strecken-Editor** ist die zentrale Konfigurationsoberfläche zur Modellierung Ihrer physischen Slotcar-Rennstrecke, zur Anpassung von Spuren, Abmessungen und Farben sowie zur Einrichtung der Kommunikation mit Ihrer Zeitmess-Hardware, Relais, Sensoren und Lichtsystemen.

Race Coordinator AI verfügt über eine fortschrittliche Multi-Interface-Architektur, mit der mehrere Zeitmess- und Steuerungs-Controller (**Arduino**, **Trackmate**, **Phidget** und **DS**) gleichzeitig auf einer einzigen Strecke betrieben werden können.

---

## Übersicht & Automatisches Speichern

Der Strecken-Editor bietet eine einheitliche Oberfläche zum Auswählen, Anzeigen, Konfigurieren und Testen Ihrer Slotcar-Rennstrecken:

- **Streckenauswahl**: Dieses Dropdown-Menü in der oberen Kopfzeile neben dem Seitentitel listet alle vorhandenen Strecken auf und ermöglicht den schnellen Wechsel zwischen ihnen.
- **Schreibgeschützter Modus**: Standardmäßig werden beim Öffnen des Editors die Streckeneigenschaften, Spurlayouts und Hardware-Schnittstellen im schreibgeschützten Modus angezeigt. Formularfelder, Spureinstellungen und Schnittstellenaktionen sind gesperrt, um versehentliche Änderungen zu verhindern.
- **Bearbeitungsmodus**: Ein Klick auf das **Bearbeiten**-Symbol (Stift) in der Symbolleiste entsperrt alle Konfigurationselemente, Spuranpassungen und Hardware-Einstellungen. Im Bearbeitungsmodus ist das Auswahl-Dropdown gesperrt, um ein versehentliches Verlassen ungespeicherter Änderungen zu verhindern.
- **Kontinuierliches automatisches Speichern**: Während Sie Änderungen vornehmen (Umbenennen, Anpassen von Spurlängen, Neuanordnen von Spuren, Ändern von Pin-Zuweisungen), werden Ihre Änderungen automatisch im Hintergrund auf dem Server gespeichert, ohne den Bearbeitungsmodus zu verlassen.
- **Bearbeitung abschließen**: Ein Klick auf das Symbol **Bearbeitung abschließen** (Häkchen) validiert Ihre Änderungen, stellt die dauerhafte Speicherung sicher und kehrt in den schreibgeschützten Modus zurück.
- **Änderungen verwerfen**: Wenn Sie versuchen, den Editor mit ungespeicherten oder ungültigen Änderungen zu verlassen, fordert Sie der Bestätigungsdialog auf. Beim Verwerfen werden alle Änderungen auf den zuletzt gespeicherten Stand zurückgesetzt und der schreibgeschützte Modus wiederhergestellt.

### Orientierung {: #section-menu }

Der Strecken-Editor funktioniert wie der [Rennen-Editor](race-editor.de.md): Der Streckenname, die gespeicherten Strecken und ein Bereichsmenü stehen in der linken Spalte, die Einstellungen sind Karten auf der rechten Seite, in zwei Gruppen:

- **Bahn:** Allgemein (Abschnitte und Maßstab) und Spuren.
- **Hardware:** Schnittstelle hinzufügen, danach eine Karte für jede Schnittstelle der Strecke, etwa **Arduino 1**. Hier weisen Sie Pins und Kanäle den Streckenfunktionen zu, richten adressierbare RGB-LED-Streifen ein und testen Sensoren und Relais in Echtzeit.

Jede Karte zeigt in ihrer Kopfzeile eine einzeilige Zusammenfassung; ein Klick auf die Kopfzeile klappt die Karte auf oder zu. Klicken Sie im Menü auf einen Bereich, um ihn zu öffnen und dorthin zu scrollen; jede Schnittstelle hat einen eigenen Eintrag im Menü.

Die Liste **Gespeicherte Bahnen** unter dem Streckennamen zeigt alle Ihre Strecken. Klicken Sie auf eine Strecke, um sie zu öffnen; bei ungespeicherten Änderungen werden Sie vorher gefragt. Ab sieben Strecken erscheint ein Filterfeld, und die Liste lässt sich wie das Bereichsmenü auf eine Zeile einklappen.

Mit der Schaltfläche **«** oben in der linken Spalte klappen Sie diese zu einer schmalen Leiste ein, sodass die Karten die volle Breite bekommen; **»** holt sie zurück. Jeder Editor mit Bereichsmenü merkt sich diese Wahl.

Alle Änderungen im Strecken-Editor werden **automatisch validiert und in Echtzeit gespeichert**. Wird eine ungültige Konfiguration festgestellt (z. B. ein leerer oder doppelter Streckenname oder ein fehlender Pflicht-Pin), wird das Speichern vorübergehend angehalten und optische Warnhinweise heben die zu korrigierenden Felder hervor.

---

## Allgemeine Streckenkonfiguration {: #track-settings }

Mit dem Streckennamen oben in der linken Spalte und der Karte **Allgemein** legen Sie die grundlegenden Eigenschaften Ihres Streckenlayouts fest:

### Streckenname (Track Name)
Die eindeutige Bezeichnung Ihrer Rennstrecke in der Datenbank von Race Coordinator AI. Jede Strecke muss einen unverwechselbaren Namen tragen.

### Anzahl der Streckenabschnitte (Number of Track Sections)
Definiert die Anzahl der Segmente, in die Ihre Strecke unterteilt ist. Diese Einstellung erfüllt zwei wichtige Funktionen:

1. **Teilrundenwertung bei Laufende**:
   - Der Standardwert **100** entspricht einer prozentualen Aufteilung, mit der Rennleiter Teilrunden auf zwei Nachkommastellen genau erfassen können (z. B. $14{,}65$ Runden), basierend auf der Position, an der ein Fahrzeug am Ende eines Zeitlaufs stoppt.
   - Wenn Sie physische Streckenmarkierungen oder Markierungspunkte entlang Ihrer Bahn angebracht haben, tragen Sie hier die exakte Anzahl der Markierungen ein (z. B. 20 Markierungen auf einer 18-Meter-Strecke). Nach dem Lauf notieren die Streckenposten die letzte passierte Markierungsnummer jedes Fahrzeugs.
2. **Zwischenzeit- / Sektorenmessung**:
   - Wenn Schnittstellen mit Zwischenzeit- bzw. Sektorensensoren ausgestattet sind, bestimmt dieser Wert die logische Sektorenaufteilung des Layouts.

### Streckenmaßstab (Track Scale)
Wählen Sie den Maßstab Ihrer Rennstrecke aus dem Dropdown-Menü:

- **1:1 (Originalgröße)**
- **Maßstab 1:24** (Große kommerzielle Slotcars / Hartplastik-Karosserien)
- **Maßstab 1:32** (Standard-Club- und Heimbahnen, Carrera, Scalextric, Policar)
- **Maßstab 1:43** (Kompakte analoge und digitale Bahnen)
- **Maßstab 1:64 (HO)** (HO-Slotcars, AFX, Auto World, Tyco)

!!! info "Maßstabsberechnete Geschwindigkeiten"
    Race Coordinator AI nutzt den **Streckenmaßstab** zusammen mit der individuellen **Spurlänge**, um authentische Modellgeschwindigkeiten (in km/h oder mph) auf Telemetrie-Bildschirmen, Fahrerstand-Anzeigen und in XLS-Exporten anzuzeigen.

---

## Spurkonfiguration (Lane Configuration) {: #lane-configuration }

In der Karte **Spuren** passen Sie die Geometrie, Startaufstellung und Farbgebung jeder Spur an. Die Spuren stehen nebeneinander; jede zeigt ihre Nummer und Länge in den eigenen Spurfarben, darunter die beiden Farbwähler.

### Spuren hinzufügen und löschen
- **Spur hinzufügen (`+`)**: Klicken Sie auf **`+`** in der Kopfzeile der Karte **Spuren**, um eine neue Spur anzuhängen. Race Coordinator AI wählt automatisch passende Standard-Kontrastfarben aus.
- **Spur löschen**: Klicken Sie auf die rote Löschen-Schaltfläche (<span class="material-icons">delete</span>) einer Spur, um diese zu entfernen. Alle Hardware-Schnittstellen passen ihre Pin-Zuordnungen automatisch an.

### Spuranordnung per Drag-and-Drop
Greifen Sie im Bearbeitungsmodus den Ziehpunkt (<span class="material-icons">drag_indicator</span>) einer Spur und ziehen Sie sie an eine neue Stelle der Reihenfolge. Die Neuanordnung aktualisiert sofort Rotationspläne, Fahrerstand-Zuweisungen und Ranglisten.

### Spurlänge (Fuß / Meter)
Geben Sie die physische Mittellinienlänge jeder Spur in **Fuß (ft)** ein.

Auf Rennstrecken ohne Spurausgleichskreuzungen sind Innenspuren kürzer als Außenspuren. Die Eingabe exakter Längen für jede einzelne Spur stellt sicher, dass:
- Geschwindigkeitsberechnungen (km/h) für jede Spur exakt stimmen.
- Runden- und Verbrauchsdaten die tatsächlich zurückgelegte Distanz widerspiegeln.

!!! tip "Umrechnung Meter in Fuß"
    Wenn Sie Ihre Bahn in Metern gemessen haben, rechnen Sie wie folgt um:
    
    $$\text{Länge (Fuß)} = \text{Länge (Meter)} \times 3{,}28084$$
    
    $$(1\text{ Fuß} = 0{,}3048\text{ Meter})$$

### Spurfarben (Hintergrund- & Schriftfarbe)
Für jede Spur stehen zwei Farbwähler zur Verfügung:

- **Hintergrundfarbe**: Die primäre Kennfarbe der Spur (z. B. Rot, Weiß, Blau, Gelb, Orange, Grün, Lila, Schwarz). Wird auf allen Bildschirmen, Fahrerstand-Kacheln und Ranglisten verwendet.
- **Schriftfarbe / Vordergrund**: Die Kontrastfarbe für Text und Ziffern auf der Spurfarbe (z. B. weißer Text auf rotem Grund, schwarzer Text auf gelbem Grund).

!!! note "Hardware-Farbsynchronisation"
    Das Ändern der Hintergrundfarbe einer Spur synchronisiert sich automatisch mit konfigurierten Arduino FastLED-Streifen und passt Statusleuchten sowie Tankstandsanzeigen an Ihre echten Streckenfarben an.

---

## Hardware-Schnittstellen-Architektur {: #hardware-interfaces }

Race Coordinator AI unterstützt den gleichzeitigen Anschluss mehrerer Hardware-Systeme.

### Multi-Interface-Betrieb
Sie können unterschiedliche Controller auf derselben Strecke kombinieren:
- Nutzen Sie ein **Trackmate**-Board für hochpräzise optische Rundenzählung und die Bahnstrom-Hauptabschaltung.
- Schließen Sie gleichzeitig einen **Arduino** mit dem Race Coordinator AI Sketch an, um adressierbare FastLED RGB-Startampeln, Boxenstopp-Füllstandsanzeigen und Gelbflaggen-Blinker anzusteuern.
- Integrieren Sie ein **Phidget**-Digital-I/O-Modul für Bahnruftasten, Boxensensoren oder Sektorzeiten.

### Schnittstellen hinzufügen & Schnellnavigation
Im Bearbeitungsmodus hat die Karte **Schnittstelle hinzufügen** oben in der Gruppe **Hardware** eine Schaltfläche für jeden Schnittstellentyp: **+ Arduino**, **+ DS**, **+ Phidget** und **+ Trackmate**. Jede hinzugefügte Schnittstelle bekommt darunter eine eigene Karte, etwa **Arduino 1**, mit einer Löschen-Schaltfläche in der Kopfzeile. Jede Schnittstelle hat außerdem einen eigenen Eintrag im Bereichsmenü; ein Klick darauf springt direkt zur Karte dieses Controllers.

### Live-Verbindungsstatus
Jede Schnittstellenkarte besitzt eine gut sichtbare Statusanzeige:

| Statusanzeige | Bedeutung | Maßnahme |
| :--- | :--- | :--- |
| **Verbunden** (Grün) | Aktive Kommunikation hergestellt; Daten fließen in beide Richtungen. | Bereit für Rennen und interaktive Tests. |
| **Keine Daten** (Gelb/Orange) | Gerät am Port erkannt, aber kein Datenstrom oder Heartbeat. | Baudrate, USB-Kabel oder Sketch-Version prüfen. |
| **Getrennt** (Grau / Rot) | Hardware nicht gefunden, Port belegt oder Stromversorgung fehlt. | COM-Port-Auswahl, USB-Verbindung und Stromversorgung prüfen. |

---

## Unterstützte Hardware-Schnittstellen

Im Bereich **Strecken-Editor → Schnittstellen** unterstützt Race Coordinator AI vier primäre Bahn-Hardware-Schnittstellen (einzeln oder gemeinsam auf derselben Strecke):

- **Arduino** (Eigenbau mit Uno/Mega oder kommerziell über [Viasue](https://viasue.com/))
- **Trackmate** (USB- und serielle RS-232-Zeitmessboards)
- **Phidget** (Phidgets USB-/VINT-Digital-/Analog-I/O- und Relaismodule)
- **DS** (`DS-030`, `DS-200`, `DS-200B`, `DS-300` und `DS-300RC` Zeitmesskonsolen)

Unterstützte Peripherie und Sensoren umfassen IR-/Lichtschranken, Reed-Kontakte, Kontaktstrecken (Dead Strips), Chaos-/Streckenruftasten, Haupt- und Einzelspur-Stromrelais, analoge LEDs sowie adressierbare FastLED RGB-Lichtleisten.

### 1. Arduino-Schnittstelle {: #arduino-interface }

Die **Arduino**-Schnittstelle ist die flexibelste und am weitesten verbreitete Lösung in Race Coordinator AI. Mit einem Arduino Uno, Mega oder kompatiblen Mikrocontroller steuern Sie Rundenzählung, Bahnstromrelais, Chaostasten, Sektorzeitmessung, analoge Gas-Telemetrie und adressierbare FastLED RGB-Beleuchtung (`115200` Baud).

- **Sketch-Kompatibilität**:
    - **Race Coordinator AI Sketch (`v2.1.0.x`)**: Unterstützt alle modernen Funktionen wie adressierbare FastLED RGB-LEDs, Spannungsteiler und Live-Telemetrie.
    - **Klassischer Race Coordinator 1.0 Sketch (`v1.0.0.x`)**: Abwärtskompatibel für Rundenzählung, Relais und Chaostasten (FastLED-Optionen werden mit Hinweis deaktiviert).

### Arduino — Hauptkonfiguration (Main Configuration) {: #arduino-main-config }

Der Bereich **Hauptkonfiguration** steuert Board-Typ, serielle Verbindung, Entprellung, Boxenverhalten und Signalpolarität:

- **Board-Typ (Board Type)**: **Arduino Uno** (14 digitale Pins 2–13, 6 analoge Eingänge A0–A5; 2–4 Spuren) oder **Arduino Mega** (54 digitale Pins 2–53, 16 analoge Eingänge A0–A15; 6–8 Spuren / komplexe Setups).
- **COM-Port (Serial COM Port)**: Auswahl des USB-COM-Ports; der Live-Statuspunkt leuchtet bei aktiver Verbindung grün.
- **Entprellzeit ($\mu\text{s}$)**: Eingangsentprellung in Mikrosekunden ($1\text{ ms} = 1000\,\mu\text{s}$): typisch **100–500 $\mu\text{s}$** für optische/IR-Sensoren und **1000–5000 $\mu\text{s}$** für mechanische Schalter oder Dead Strips.
- **Rundenpin-Boxenverhalten (Lap Pin Pit Behavior)**: Lässt Start/Ziel-Sensoren bei Tankrennen als Boxenerkennung dienen (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Ruhestrom-Spursensoren (Normally Closed Sensors)**: Aktivieren bei Lichtschranken/IR-Sensoren (Ruhezustand High, bei Auslösung Low); bei Dead Strips oder Reed-Kontakten deaktivieren.
- **Ruhestrom-Relais (Normally Closed Relays)**: Aktivieren, wenn das Relais zum Unterbrechen des Bahnstroms anzieht (Fail-Safe: Strom aktiv im Ruhezustand).
- **Aktiv-Low Analoge LEDs (Active Low Analog LEDs)**: Aktivieren, wenn analoge LEDs (Startampel, Flaggen) bei LOW (`0V`) leuchten (Schaltungen mit gemeinsamer Anode).

### Arduino — Digitale & Analoge Pin-Zuweisungen

- **Digitale & Analoge Pins**: Zuweisung einzelner Pins für `Lap Sensor (Lane 1..N)`, `Master Relay`, `Lane Relay (Lane 1..N)`, `Track Call Button`, `Lane Call Button`, `Sector / Split`, `Pit In / Pit Out`, `RGB LED String` oder `Unused`.
- **Live-Statusanzeigen**: Sensoreingänge blinken bei Auslösung 500 ms grün; ein Klick auf eine Relais-Statusanzeige schaltet das Relais testweise ein/aus.

### Arduino — Spannungsteiler & FastLED RGB-Beleuchtung

- **Spannungsteiler (Voltage Dividers)**: Misst Gas-Rohwerte ($0\text{--}1023$) mit Kalibrierung über **Max Voltage**, **Max auf Anzeige setzen**, **Reset Max Seen** und **Spuren koppeln**.
- **FastLED RGB-Beleuchtung**: Konfiguration von **Anzahl der LEDs**, **Helligkeit** ($0\text{--}255$), **Blinkrate**, **LED-Typ** (`WS2812B`, `WS2811`, `SK6812`), **Farbreihenfolge** (`GRB`, `RGB`, `BGR`) sowie **Startampel**, **Flaggenstatus**, **Spurstatus**, **Tank-Balkenanzeige**, **Heat Leader** und **Rundenblitzer**.

---

### 2. Trackmate-Schnittstelle {: #trackmate-interface }

Unterstützt kommerzielle Trackmate-Zeitmesskarten über USB- oder RS-232-COM-Ports.

### Trackmate — Hauptkonfiguration (Main Configuration) {: #trackmate-main-config }

- **COM-Port**: Auswahl des seriellen Ports der Trackmate-Karte inklusive Live-Verbindungsstatuspunkt.
- **Entprellfilter (Debounce Stufen 1–4)**: Hardware-Entprellung gegen Doppelauslösungen (Stufe `2` oder `3` für 1:32 und 1:24 empfohlen).
- **Rundenpin-Boxenverhalten**: Ermöglicht Tankerkennung über den Rundensensor (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Normally Closed Sensoren**: Invertiert die Sensorpolarität für optische Lichtschranken gegenüber Dead Strips.
- **Normally Closed Relais**: Invertiert die Relaislogik, sodass Relais zum Stromabschalten anziehen.
- **Einzelspur-Relais (Per-Lane Relays)**: Aktivieren, wenn ein 4- oder 8-Kanal-Spurrelaisboard statt eines einzelnen Hauptrelais genutzt wird.

### Trackmate — Read / Write Konfiguration

- **8 Sensorkanäle, Relais & Chaostaste**: Zuordnung der 8 Sensorkanäle zu Spuren/Boxen, manuelle Relaistests (Haupt- und Spurrelais) sowie Chaostasten-Eingang mit Live-Anzeige.

---

### 3. Phidget-Schnittstelle {: #phidget-interface }

Integration industrieller Phidgets USB- und VINT-Module (InterfaceKit 0/16/16, 8/8/8, 1014 Relais). Erfordert installierte **Phidget22**-Treiber.

### Phidget — Hauptkonfiguration (Main Configuration) {: #phidget-main-config }

- **Gerät (Device)**: Auswahl des erkannten Phidget-Moduls nach Name, Seriennummer und VINT-Hub-Port (mit Live-Statusanzeige).
- **Rundenpin-Boxenverhalten**: Optionales Boxenstopp-Verhalten am Rundensensor (`None`, `Pit In`, `Pit Out`, `Pit In/Out`), sofern digitale Eingänge vorhanden sind.
- **Normally Closed Sensoren**: Invertiert die Logik der digitalen Sensoreingänge.
- **Normally Closed Relais**: Invertiert die Logik der Relaisausgänge.
- **Aktiv-Low Analoge LEDs**: Steuert analoge Status-LEDs mit gemeinsamer Anode über LOW (`0V`) an.

### Phidget — Digitale Ein-/Ausgänge & Analogsensorik

- **Digitale Eingänge / Ausgänge & Analogeingänge**: Zuordnung optisch isolierter Eingänge (Runden, Chaos, Boxen), Relais-/Sirenenausgänge und analoger Gas-/Tanksensoren.

---

### 4. BART-Schnittstelle (Policar Bluetooth Timer) {: #bart-interface }

Drahtlose Bluetooth-Low-Energy-Anbindung (BLE) an Policar BART Zeitmessbrücken.

### BART — Hauptkonfiguration (Main Configuration) {: #bart-main-config }

- **Gerätename (Device Name)**: Auswahl des erkannten BART-BLE-Geräts ohne COM-Port (mit Live-Statuspunkt).
- **Mindestrundenzeit (Min Lap Time ms)**: Hardwareseitiger Schwellenwert (Statusanzeige) zum Filtern falscher Doppelimpulse.
- **Rundenpin-Boxenverhalten**: Steuert Boxenstopp-Auslösungen über BART-Rundensensoren (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).

### BART — Sensorkanal-Konfiguration

- **Bis zu 32 Hardware-Kanäle**: Dynamische Zuordnung der BART-Kanäle zu Spuren und Boxen mit grüner Echtzeit-Auslöseanzeige.

---

### 5. DS-Schnittstelle {: #ds-interface }

Native Anbindung kommerzieller DS-Zeitmessboxen (`DS-030`, `DS-200`, `DS-200B`, `DS-300`, `DS-300RC`) über COM-Port.

### DS — Hauptkonfiguration (Main Configuration) {: #ds-main-config }

- **COM-Port**: Auswahl des seriellen Anschlusses zur DS-Konsole inklusive Live-Statusanzeige.
- **DS-Modelltyp**: Wahl zwischen `DS-030` (`4800` Baud), `DS-200` (`4800` Baud), `DS-200B` (`57600` Baud), `DS-300` (Standard, `57600` Baud) und `DS-300RC` (`57600` Baud) inklusive automatischer Baudraten-Umschaltung.
- **Hardware-gesteuerter Betrieb**: DS-Boxen steuern Start, Pause, Reset und Lauf-Ende direkt über ihre Hardware-Tasten und sperren manuelle Software-Buttons.

### DS — Spurstatus & Empfohlene Rennkonfiguration

- **Live-Spuranzeigen**: 8-Spur-Raster leuchtet bei Durchfahrt 1 Sekunde lang grün auf.
- **Unbegrenzte Laufzeit**: Im Renn-Editor **Zeitgesteuert** mit **Unbegrenzter Zeit** (`0`) einstellen, damit das `END_HEAT`-Signal der DS-Box den Lauf beendet; physische **START**-, **STOP**- und **RESET**-Tasten steuern den Ablauf.

---

### 6. Demo- / Simulations-Schnittstelle

Für Tests von Rennformaten, Rotationen, Themes, Audioansagen und Leaderboards ohne angeschlossene Hardware steht der **Demo-Modus** bereit.

- **Realistische Rennsimulation**: Der Server generiert Rundenzeiten, Rennschwankungen und simulierte Boxenstopps basierend auf den konfigurierten Spuren.
- **Keine Einrichtung erforderlich**: Funktioniert sofort auf jeder Strecke.

---

## Editor-Bedienung & Symbolleiste

Die obere Symbolleiste des Strecken-Editors bietet wichtige Steuerungsfunktionen:

- **Zurück**: Kehrt zur vorherigen Ansicht oder zum Raceday-Setup zurück.
- **Strecke hinzufügen (+)**: Erstellt eine neue Streckenvorlage und öffnet den Bearbeitungsmodus.
- **Strecke duplizieren**: Erstellt eine exakte Kopie der aktuellen Strecke unter einem neuen Namen, ideal zum Testen alternativer Einstellungen.
- **Bearbeiten / Bearbeitung abschließen (`Cmd/Ctrl+E`)**: Schaltet zwischen schreibgeschütztem Modus und Bearbeitungsmodus um. Beim Verlassen des Bearbeitungsmodus werden Änderungen validiert und gespeichert.
- **Alle erweitern / reduzieren**: Klappt alle Karten, auch die der Hardware-Schnittstellen, auf einmal auf oder zu.
- **Strecke löschen**: Löscht die ausgewählte Strecke nach Sicherheitsbestätigung.
- **Rückgängig (`Ctrl+Z`) / Wiederholen (`Ctrl+Y`)**: Schritthafte Wiederherstellung aller Spur-, Farb- und Pin-Änderungen.
- **Hilfe (`?`)**: Startet einen interaktiven geführten Rundgang über alle Elemente der Seite.

---

## Fehlersuche & Häufige Hardware-Fragen

### Bahnstrom invertiert (Relais schaltet falsch herum)
- **Symptom**: Strom ist da bei Gelbphase, schaltet aber bei Grün ab.
- **Lösung**: Aktivieren oder deaktivieren Sie die Option **Ruhestrom-Relais (Normally Closed Relays)**.

### Dauertanken im Tankrennen
- **Symptom**: Fahrzeuge beginnen sofort ununterbrochen zu tanken.
- **Lösung**: Ändern Sie die Einstellung **Ruhestrom-Spursensoren (Normally Closed Lane Sensors)**.

### Analoge LEDs invertiert (leuchten, wenn sie aus sein sollten)
- **Symptom**: Startampel-LEDs, Grün-/Gelb-Flaggen oder Heat-Leader-Anzeigen leuchten im Ruhezustand und gehen während aktiver Phasen aus.
- **Lösung**: Aktivieren Sie die Option **Aktiv-Low Analoge LEDs (Active Low Analog LEDs)** in Ihrer Schnittstellenkonfiguration (Arduino oder Phidget).

### Doppelauslösungen oder verpasste Runden
- **Lösung**: Entprellzeit (Debounce) erhöhen (bei Doppelauslösungen) bzw. verringern (bei verpassten Runden schneller Fahrzeuge) und Lichtschrankenausrichtung prüfen.

### FastLED RGB-Streifen leuchten nicht
- **Lösung**: Sicherstellen, dass der offizielle **Race Coordinator AI Sketch (`v2.1.0.x`)** geladen ist, LED-Typ und Farbreihenfolge stimmen und das externe 5V-Netzteil eine gemeinsame Masseverbindung (GND) mit dem Arduino hat.

### Schnittstellen-Verbindungsabbruch zwischen den Heats (USB-Ruhezustand / Selektives Energiesparen)
- **Symptom**: Ihre Schnittstelle (Arduino, Phidget oder Trackmate) trennt die Verbindung in den Pausen zwischen den Heats oder bei Inaktivität und verbindet sich bei Rennstart wieder mit der Meldung *"Die Verbindung zur Schnittstelle wurde wiederhergestellt."*
- **Lösung**: Windows, Linux und macOS schalten ungenutzte USB- und HID-Geräte auch bei laufendem PC ab. Beachten Sie den Abschnitt [USB-Schnittstellen-Ruhezustand & Energiesparen](troubleshooting.de.md#usb-sleep-prevention) in der Fehlerbehebung, um das Energiesparen im Geräte-Manager zu deaktivieren.

