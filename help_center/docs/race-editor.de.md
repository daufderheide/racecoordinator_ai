# Rennen-Editor

Der **Rennen-Editor** ermöglicht es Ihnen, Rennkonfigurationen zu erstellen, anzupassen und zu verwalten. Hier richten Sie Wertungsregeln, Laufläufe, Kraftstoffsimulationen und Rennoptionen ein.

---

## Übersicht & Automatisches Speichern

Der Rennen-Editor bietet eine einheitliche Oberfläche zur Auswahl, Anzeige, Konfiguration und zum Testen Ihrer Rennformate:

- **Rennenauswahl**: In der oberen Leiste neben dem Seitentitel listet dieses Dropdown-Menü alle konfigurierten Rennen auf und ermöglicht ein schnelles Wechseln.
- **Schreibgeschützter Modus**: Standardmäßig zeigt der Editor Renneigenschaften, Wertungsregeln und Einstellungen im schreibgeschützten Modus an. Formularfelder sind gesperrt, während Akkordeonbereiche und Laufvorschauen interaktiv bleiben.
- **Bearbeitungsmodus**: Ein Klick auf das **Bearbeiten**-Symbol (Stift) schaltet alle Eingabesteuerelemente frei. Während der Bearbeitung ist die Rennenauswahl gesperrt.
- **Kontinuierliche automatische Speicherung**: Alle Änderungen werden automatisch im Hintergrund auf dem Server gespeichert, ohne den Bearbeitungsmodus zu verlassen.
- **Bearbeitungsmodus beenden**: Ein Klick auf das **Fertig**-Symbol (Häkchen) validiert alle Änderungen und kehrt in den schreibgeschützten Modus zurück.
- **Änderungen verwerfen**: Ein Klick auf Verwerfen stellt die zuletzt gespeicherte Version wieder her und verlässt den Bearbeitungsmodus.

Der Arbeitsbereich ist in zwei synchronisierte Bereiche unterteilt:

- **Linkes Bedienfeld (Rennenkonfiguration)**: Allgemeine Renneigenschaften, Format, Wertungsmethoden, Rotationstyp, Gruppeneinstellungen und analoge/digitale Kraftstoffsimulation.
- **Rechtes Bedienfeld (Live-Laufvorschau)**: Generiert dynamisch die vollständige Liste der Läufe basierend auf dem aktiven Rotationstyp und der Fahreranzahl.

---

---

## Renneinrichtung {: #race-setup }

Das linke Bedienfeld konfiguriert das Kernformat und die Streckenzuordnung für Ihr Rennen:

- **Rennenname**: Eindeutiger Name zur Identifizierung des Rennformats am Renntag und in Statistiken.
- **Strecke**: Die diesem Rennen zugewiesene physische Strecke. Die ausgewählte Strecke bestimmt, ob analoge oder digitale Kraftstoffsimulation verfügbar ist.
- **Layout**: Das Renntag-UI-Layout für dieses Rennen.
- **Laufrotationsformat**: Wählen Sie zwischen Standard-Rotationen (**Round Robin**, **Leiter**, **Turnier**) oder benutzerdefinierten Sequenzen.
- **Laufdurchläufe**: Gibt an, wie oft jeder Fahrer die komplette Laufrotation durchläuft.
- **Umgekehrte Läufe**: Dreht die Laufreihenfolge um, sodass Fahrer Läufe in umgekehrter Reihenfolge fahren.
- **Fahreranzahl-Vorschau**: Zeigt eine dynamische Vorschau der generierten Laufliste basierend auf der eingestellten Fahreranzahl.

Das rechte Bedienfeld zeigt die **Live-Laufvorschau**, die die vollständige Liste der Läufe, Fahrerrotationen und Spurzuweisungen in Echtzeit dynamisch generiert, während Sie Einstellungen anpassen.

---

## Bereichsmenü {: #navigation-tabs }

Das Menü in der linken Spalte, unter dem Rennnamen, zeigt die Renneinstellungen in Gruppen: **Rennen** (Allgemein, Läufe, Gruppen, Teams, Crash and Learn), **Start und Wertung** (Startmethode, Wertung), **Punkte** (Punktewertung, Saisonpunkte), **Kraftstoff** (Analoger Kraftstoff, Digitaler Kraftstoff) und **Extras** (Technische Abnahme). Die Einstellungen folgen derselben Reihenfolge, unter denselben Gruppennamen.

- Klicke auf einen Bereich, um ihn zu öffnen und dorthin zu scrollen. Der Bereich, den du gerade siehst, ist hervorgehoben, und das Feld **Option suchen** durchsucht alle Konfigurationsoptionen in allen Bereichen, sodass du direkt zu jeder passenden Einstellung springen kannst.
- **An** oder **Aus** neben Gruppen, Crash and Learn, den Kraftstoffbereichen und der technischen Abnahme zeigt, ob diese Funktion eingeschaltet ist.
- Das Menü lässt sich zu einer einzigen Leiste **Bereiche** einklappen, mit dem Pfeil rechts. Die Leiste nennt weiterhin den Bereich, den du gerade siehst.
- Die Schaltfläche **«** oben in der linken Spalte klappt die ganze Spalte zu einer schmalen Leiste ein, sodass die Karten die volle Breite bekommen; **»** holt sie zurück. Die Wahl wird für jeden Editor mit Bereichsmenü gespeichert.

## Bereichskarten {: #section-cards }

Jeder Bereich ist eine Karte. Ihr Kopf fasst die wichtigsten Einstellungen in einer Zeile zusammen, etwa die Rotation, die Anzahl der Läufe und die Autostart-Zeit, sodass du ohne Öffnen siehst, was eingestellt ist. Innen sind die Einstellungen unter kleinen Überschriften gruppiert, Schalter stehen rechts mit einer kurzen Erklärung, und Runden und Sekunden zeigen ihre Einheit.

Gruppen, Crash and Learn, Analoger Kraftstoff, Digitaler Kraftstoff und die technische Abnahme haben einen Schalter im Kartenkopf. Solange eine Funktion aus ist, bleibt ihre Karte geschlossen; beim Einschalten öffnet sie sich. Ein Kraftstoffschalter lässt sich nur nutzen, wenn die Bahn die passende Kraftstoff-Hardware hat.

## Laufvorschau {: #heat-preview }

Die **Laufvorschau** unten in der Karte **Läufe** zeigt die Läufe des Rennens: eine Zeile pro Lauf und eine Spalte pro Spur, in den Spurfarben. Stelle die Anzahl der Fahrer mit **−** und **+** ein. Das sind Beispielfahrer: die echten werden im Renntag-Setup gewählt.

---

## Allgemeine Einstellungen {: #general-settings }

Der Bereich Allgemeine Einstellungen steuert Präsentation, Zeitfilter und das Rennleiterverhalten:

- **Layout-Auswahl**: Auswahl des angezeigten Renntag-Layouts.
- **Audio-Ansagen**: Automatische Sprachansagen für Führungswechsel, schnellste Runden, Boxenstopps und Rennabschlüsse.
- **Minimale Rundenzeit (s)**: Kürzeste zulässige Rundenzeit zur Filterung von Sensorstörungen oder Fehlmessungen.
- **Auto-Gelb bei Mindestrundenzeit**: Standardmäßig deaktiviert. Wenn aktiviert, wirkt eine Durchfahrt unter der Mindestrundenzeit wie ein Callbutton auf dieser Spur – der Lauf wechselt in Racing Yellow (falls aktiviert) oder wird pausiert.
- **Driftzeit (s)**: Sensor-Erfassungsfenster zur Bewältigung von schleudernden Fahrzeugen auf der Ziellinie.
- **Runden mit Drift von Rekorden ausschließen**: Wenn aktiviert, werden Runden mit Drift nicht für Renn-, Lauf- oder Fahrerrekorde gewertet.
- **Für die Fahrerrangliste verwenden**: Standardmäßig an. Schalten Sie es für Rennen aus, die die Fahrerrangliste nicht ändern sollen, etwa Qualifying- oder Spaßrennen. Mit **Practice** wird es ausgeschaltet; Trainingsrennen zählen also nur, wenn Sie es wieder einschalten. Eine spätere Änderung gilt auch für die bereits gefahrenen Rennen mit diesem Rennen. Siehe [Fahrer-ELO-Rangliste](elo-rankings.de.md) für Details zur Berechnung.
- **Gelbe-Flagge-Regeln**: Automatische oder manuelle Rennpausen bei Gelbphase mit Bahnstromabschaltung.
- **Benutzerdefinierte UI-Optionen**: Auswahl spezialisierter Bestenlisten und Telemetrie-Widgets.

### Driften & Drift-Timing-Mechanik {: #drifting-and-drift-timing }

Im Slotcar-Rennsport werden die Fahrzeuge durch elektrische Spannung angetrieben, die über in die Bahn eingelassene Stromleiter (Stromschienen oder Litzen) bereitgestellt wird. Wenn der Bahnstrom unterbrochen wird – etwa bei einer Gelbphase (Pause), am Ende eines Laufs (**Heat Over**) oder bei Rennende (**Race Over**) –, kommen die Fahrzeuge nicht schlagartig bei Geschwindigkeit null zum Stehen. Aufgrund von Trägheit, Masse, Motormagneten und Bahnreibung rollen fahrende Autos nach dem Abschalten des Stroms noch eine kurze Strecke aus.

In Race Coordinator AI und im Slotcar-Sport wird dieses unmotorisierte Ausrollen als **„Driften“** bezeichnet.

!!! note "Driften im Slotcar-Kontext"
    Im Slotcar-Sport bezeichnet „Driften“ **nicht** das seitliche Ausbrechen des Hecks, Powersliden durch Kurven oder Show-Fahrfiguren. Es bezeichnet ausschließlich das vorwärtsgerichtete Ausrollen eines Fahrzeugs durch seinen Restschwung nach dem Abschalten des Bahnstroms.

Nähert sich ein Fahrzeug der Start-/Ziellinie oder Lichtschranke genau in dem Moment, in dem der Strom abgeschaltet wird, kann sein Schwung es noch über den Sensor tragen, bevor es vollständig anhält. Race Coordinator AI bietet hochpräzise Hardware-Zeitnahme und Regeloptionen, um solche Situationen absolut fair und manipulationssicher zu handhaben.

#### Der entscheidende Unterschied: „Drift-Runde“ vs. „Runde mit Drift-Beteiligung“

In Race Coordinator AI gibt es eine grundlegende Unterscheidung zwischen einer **Drift-Runde** und einer **Runde mit Drift-Beteiligung**. Das Verständnis dieses Unterschieds ist für Rennleiter bei der Konfiguration der Zeitregeln und der Auswertung der Telemetrie unverzichtbar:

##### 1. Eine „Drift-Runde“ (`isDrift = true`)
Eine **Drift-Runde** ist eine Runde, die physisch registriert und gezählt wird, wenn ein Fahrzeug die Start-/Ziellinie oder den Sensor überquert, **WÄHREND der Bahnstrom ABGESCHALTET ist** (konkret während des Zustands `Paused` / Gelbe Flagge, `HeatOver` oder `RaceOver`), sofern dies innerhalb des konfigurierten **Driftzeit**-Fensters geschieht.

- **Physisches Ereignis**: Das Fahrzeug überquert die Ziellinie im Ausrollen ohne Bahnstrom.
- **Visuelle Kennzeichnung**: Die Bahnspalte auf dem Hauptbildschirm des Renntags sowie der Rundeninspektionsdialog zeigen ein auffälliges **`DRIFT`**-Symbol neben der Rundenzeit an.
- **Audio-Ansage**: Löst den konfigurierten **Drift-Runden-Sound** (`driftLapAudio`) des Fahrers als Sprachansage mit dringender Priorität (`urgent`) aus (z. B. *"Drift lap for {driver.nickname}"*).
- **Rundengutschrift**: Die Runde wird dem Rundenguthaben des Fahrers für den Lauf und die Gesamtwertung gutgeschrieben. Die erfasste Rundenzeit kombiniert die vor der Unterbrechung aufgelaufene Zeit mit dem Bruchteil des Ausrollens über den Sensor.
- **Statistik**: Erhöht den Drift-Rundenzähler der Rennstatistik (`driftLapCount`). Automatisch berechnete Teilsegmente werden zurückgesetzt.

##### 2. Eine „Runde mit Drift-Beteiligung“ (`driftInvolved = true`, aber `isDrift = false`)
Eine **Runde mit Drift-Beteiligung** ist eine Runde, die unter **normalen GRÜNE-FLAGGE-Bedingungen unter Bahnstrom** beendet und registriert wurde, deren Gesamtdauer jedoch eine Unterbrechung oder Übertragszeit infolge einer Rennpause oder eines Laufwechsels enthält.

- **Physisches Ereignis**: Das Fahrzeug überquert die Start-/Ziellinie mit **eingeschaltetem** Bahnstrom im regulären Renntempo. Im Verlauf dieser einzelnen Runde wurde der Bahnstrom jedoch zuvor unterbrochen und wieder zugeschaltet.
- **Typische Szenarien**:
    - **Pause bei Gelbphase & Wiederaufnahme während einer Runde**: Ein Fahrer hat 3,2 Sekunden einer 5,0-Sekunden-Runde absolviert, als Gelb ausgerufen wird. Der Strom schaltet ab und das Auto rollt auf der Gegengeraden aus (es überquert den Sensor *nicht*, daher ist es keine Drift-Runde). Der Hardware-Timer stoppt und die aufgelaufenen 3,2 Sekunden werden im Zwischenspeicher des Fahrers gesichert sowie intern als Drift-Zeit markiert (`markDriftTime()`). Bei Freigabe unter Grün starten die Hardware-Timer bei null; das Auto legt die restlichen 1,8 Sekunden unter Strom zurück und überquert die Ziellinie. Die Rundenzeit beträgt 5,0 Sekunden ($3{,}2\,\text{s} + 1{,}8\,\text{s}$). Da das Auto den Sensor unter Strom überquert hat, ist es **keine Drift-Runde** (kein `DRIFT`-Symbol, regulärer Rundensound), aber eine **Runde mit Drift-Beteiligung**, da ihre Dauer durch eine Bahnunterbrechung geteilt wurde.
    - **Versetztes Fahren über mehrere Läufe (`Start at Current`)**: Bei Rennformaten mit fortlaufender Distanz (`start_at_current = true`), bei denen Fahrzeuge am Laufende an Ort und Stelle stehen bleiben und im nächsten Lauf von genau dieser Position weiterfahren, wird die unvollendete Teilrundenzeit des Vorlaufs übertragen. Beim Start des nächsten Laufs wird dieser Übertrag in die Vorlaufzeit geladen. Beendet der Fahrer seine erste Runde des neuen Laufs unter Strom, enthält diese Runde die Zeit aus dem Vorlauf: Es ist eine **Runde mit Drift-Beteiligung**.

---

#### Die beiden Rennkonfigurations-Optionen

Race Coordinator AI bietet im Bereich **Allgemeine Einstellungen** zwei spezielle Optionen zur Steuerung von Driftzeit und Rekordwertung:

```
+---------------------------------------------------------------------------------+
| Minimale Rundenzeit (s): [ 2.0 ]    Driftzeit (s): [ 0.5 ]                      |
|                                                                                 |
| [ ] Trainingsmodus   [X] Runden mit Drift von Rekorden ausschließen             |
+---------------------------------------------------------------------------------+
```

##### Option 1: Driftzeit (`drift_time`)
- **Einstellungstyp**: Dezimalzahl in Sekunden (z. B. `0.0`, `0.5`, `1.0`, `2.0`).
- **Standardwert**: `0.5` Sekunden.
- **Funktion**: Bestimmt das Zeitfenster unmittelbar nach einer Stromabschaltung (Gelbphase, Laufende, Rennende), in dem das Überfahren des Sensors als gültige Ausrollrunde gewertet wird.

!!! warning "Bahnen ohne Relais zur Stromsteuerung"
    Verfügt Ihre Bahn über keine Hardware-Relais zur Steuerung des Bahnstroms, bleibt die Bahn auch bei Pausen, Laufenden und Rennenden durchgehend bestromt. Auf solchen Bahnen **sollte die Driftzeit auf `0` (0.0s) gesetzt werden (keine Drift-Runden)**. Andernfalls könnten Fahrer, die während einer Pause mit gedrücktem Regler weiterfahren, fälschlicherweise Drift-Runden gutgeschrieben bekommen.

Bei Stromunterbrechung erfasst das System den exakten Millisekunden-Zeitstempel. Wird während der Abschaltung ein Sensorimpuls empfangen, gilt:

$$\Delta t = \text{Impulszeit} - \text{Stoppzeit}$$

$$\begin{aligned}
\text{Wenn } \Delta t \le \text{Driftzeit} &\implies \textbf{Als Drift-Runde gewertet } (\text{isDrift} = \text{true}) \\
\text{Wenn } \Delta t > \text{Driftzeit} &\implies \textbf{Verworfen und ignoriert}
\end{aligned}$$

- **Warum eine Driftzeit-Begrenzung unverzichtbar ist**:
    - **Fairness für ausrollende Autos**: Ein Fahrzeug, das sich im Moment der Stromabschaltung unmittelbar vor der Ziellinie befand, hat die Runde verdient, wenn sein Restschwung es Sekundenbruchteile später darüberträgt.
    - **Schutz vor Fehlwertungen durch Streckenposten**: Ohne Begrenzung könnte ein Streckenposten, der ein verunfalltes Auto einsetzt, das Fahrzeug versehentlich über die Lichtschranke schieben und so unberechtigt Runden gutschreiben.
- **Empfehlungen für die Praxis**:
    - **Bahnen ohne Stromrelais**: Verfügt die Bahn über keine Relais zur Stromabschaltung, **sollte die Driftzeit auf `0` (0.0s) gesetzt werden** (keine Drift-Runden). Da der Strom bei Pausen nie abfällt, können Fahrzeuge weiterfahren; ein Driftzeitfenster größer null würde diese regulär motorisierten Runden irrtümlich als Drift-Runden werten.
    - **Magnet-Fahrzeuge (HO, 1/32 mit Magnet)**: Durch die starke Magnetwirkung bremsen Fahrzeuge beim Stromabschalten extrem schnell ab. Empfohlen: `0.3` bis `0.8` Sekunden.
    - **Fahrzeuge ohne Magnet / Schwerere Klassen (1/24, Holzbahnen)**: Geringe Bremswirkung und hohe Trägheit führen zu langen Ausrollwegen. Empfohlen: `1.0` bis `2.5` Sekunden.
    - **Deaktiviert (`0.0s`)**: Schaltet die Erkennung von Drift-Runden vollständig ab. Jeder Impuls bei stromloser Bahn wird ignoriert.

##### Option 2: Runden mit Drift von Rekorden ausschließen (`adjust_drift_laps`)
- **Einstellungstyp**: Kontrollkästchen (`true` / `false`).
- **Standardwert**: Deaktiviert (`false`).
- **Funktion**: Legt fest, ob Runden, bei denen in irgendeiner Weise Drift im Spiel war, für persönliche, Lauf-, Renn- oder Bahnrekorde zählen dürfen.

Beim Abschluss einer Runde prüft das System:

$$\text{driftInvolved} = \text{isDrift} \lor \text{hasDriftTime}$$

$$\text{countTowardsRecords} = \neg(\text{adjust\_drift\_laps} \land \text{driftInvolved})$$

- **Wenn aktiviert (`true`)**:
    - Jede Runde mit Drift-Beteiligung – sei es eine **Drift-Runde** (`isDrift = true`) ODER eine **Runde mit Drift-Beteiligung** (Pause oder Laufübertrag) – wird für die Rekordwertung gesperrt (`countTowardsRecords = false`).
    - Die Runde wird ausgeschlossen von:
        1. **Persönlicher Bestzeit des Fahrers (`bestLapTime`)**: Die persönliche Bestzeit bleibt unangetastet.
        2. **Lauf-Bestzeit**: Zählt nicht als schnellste Runde des aktuellen Laufs.
        3. **Renn-Bestzeit**: Zählt nicht als schnellste Runde des gesamten Rennens.
        4. **Bahn- und Spurrekorden**: Wird nicht in ewige Rekordlisten aufgenommen.
        5. **Rekord-Audioansagen**: Jubel- und Rekordansagen werden unterdrückt.
    - **Wichtiger Grundsatz**: Die Runde **zählt zu 100 % für das Rundenkonto des Fahrers und die Platzierung in der Wertung**. Lediglich der Rekordstatus wird verwehrt.
- **Wenn deaktiviert (`false`)**:
    - Jede Runde, die den Mindestrundenzeit-Filter passiert, kann Rekorde aufstellen, selbst wenn sie durch eine Gelbphase getrennt war oder ohne Strom im Ausrollen erzielt wurde.
- **Warum Rennserien diese Option aktivieren**:
    - Unterbrochene Runden verändern die thermischen und fahrdynamischen Gegebenheiten (abkühlende Reifen und Motoren, Neustarts aus dem Stand).
    - Auch das langsame Ausrollen über die Linie entspricht keinem regulären Renntempo.
    - In Meisterschaften sollen Rundenrekorde ausschließlich unterbrechungsfreie, fliegende Runden bei vollem Tempo repräsentieren.

---

#### Übersichtstabelle

| Merkmal / Verhalten | Reguläre Runde unter Grün | Drift-Runde (`isDrift = true`) | Runde mit Drift-Beteiligung (`hasDriftTime = true`, `isDrift = false`) |
| :--- | :--- | :--- | :--- |
| **Bahnstrom am Sensor** | **EIN** (Grüne Flagge) | **AUS** (Gelbphase, Laufende, Rennende) | **EIN** (Grüne Flagge) |
| **Sensorauslösung** | Unter Strom im Renntempo | Im Ausrollen innerhalb der `drift_time` | Unter Strom nach Pause oder Laufübertrag |
| **Daten-Flag `isDrift`** | `false` | `true` | `false` |
| **Interner Status `driftInvolved`** | `false` | `true` | `true` |
| **Anzeige am Renntag** | Keine Sonderanzeige | **`DRIFT`**-Badge in der Bahnspalte | Keine Sonderanzeige |
| **Audio-Rückmeldung** | Regulärer Runden-/Bestzeitsound | **Drift-Runden-Sound** (`driftLapAudio`, dringend) | Regulärer Rundensound (kein Drift-Sound) |
| **Zählt für Rundenzahl & Wertung** | **Ja** (volle Wertung) | **Ja** (volle Wertung) | **Ja** (volle Wertung) |
| **Zählt für Rekorde (`adjust_drift_laps` = AUS)** | **Ja** | **Ja** (falls schneller) | **Ja** (falls schneller) |
| **Zählt für Rekorde (`adjust_drift_laps` = EIN)** | **Ja** | **Ausgeschlossen / Nicht gewertet** | **Ausgeschlossen / Nicht gewertet** |

---

## Trainingsformat {: #practice-format }

Schalten Sie **Practice** über den Schalter in der Abschnittsleiste ein und wählen Sie, wie das Training läuft:

- **Freies Training**: Eine Sitzung. Keine Fahrer nötig: Jeder kann auf jede Spur.
    - **Weiter, bis ich stoppe**: Ausschalten, damit die Sitzung nach einer festen Zeit endet.
- **Fahrersitzungen**: Mehrere Sitzungen mit Pause dazwischen. Die gewählten Fahrer wechseln sich ab.
    - **Weiter, bis ich stoppe**: nach jeder Pause beginnt eine neue Sitzung, bis Sie das Rennen beenden. Sonst legen Sie die Anzahl der Sitzungen fest.
    - **Wer fährt wann**: Die Fahrer bekommen die Spuren in der Reihenfolge der Renntag-Einrichtung.
    - **Fahrer wechseln die Spur**: An: Jeder fährt auf jeder Spur. Aus: Fahrer bleiben auf ihrer Spur, wartende Fahrer wechseln sich ab.
    - **Pause zwischen Sitzungen**: Auto-Weiterzeit (s), Auto-Startzeit (s). Bei 0 wird auf Ihren Klick gewartet.

Es sind dieselben Einstellungen wie bei Heats und Wertung: Eine Änderung hier sehen Sie auch dort. In einem Training bedeuten 0 Durchgänge unbegrenzt.

Ein Training kann ohne Fahrer starten. Spuren ohne Fahrer heißen Lane 1, Lane 2 usw. und zählen Runden. Klicken Sie im Rennbildschirm auf eine Spurnummer, um einen Fahrer darauf zu setzen; in der Pause gilt das für die nächste Sitzung.

Jede Spur gibt Töne, auch ohne Fahrer. Die Töne wählen Sie unter Fahrer-Audio-Überschreibungen.

---

## Lauf-Optionen {: #heat-options }

Der Bereich Lauf-Optionen konfiguriert automatisierte Zeitsteuerungen, Durchläufe und die Reihenfolge:

- **Automatische Weiterschaltzeit (s)**: Wartezeit nach Ende eines Laufs, bevor automatisch zum nächsten Lauf gewechselt wird.
- **Abkühlzeit für Weiterschaltung (s)** (`auto_advance_warmup_time`): Dauer am **Ende der automatischen Weiterschaltzeit**, während der der Bahnstrom eingeschaltet bleibt, bevor zum nächsten Lauf gewechselt wird.
- **Automatische Startzeit (s)**: Automatischer Verzögerungscountdown vor dem Start des nächsten Laufs.
- **Aufwärmzeit für Start (s)** (`auto_start_warmup_time`): Dauer am **Anfang der automatischen Startzeit**, während der der Bahnstrom eingeschaltet bleibt, bevor der Start-Countdown beginnt.
- **Runden beim Aufwärmen/Abkühlen zählen** (`allow_warmup_lap_counting`): Steuert, ob Runden während des Aufwärmens/Abkühlens gezählt werden (standardmäßig aktiviert). Wenn aktiviert, wird nur die Live-Anzeige aktualisiert; Laufwertung, Gesamtwertung und Rennrekorde bleiben unberührt.

### Aufwärm- & Abkühlzeiten (Warmup & Cooldown) {: #warmup-cooldown-timing }

Während **Abkühl- und Aufwärmzeit** bleibt der **Bahnstrom eingeschaltet**, sodass Fahrer ohne Auswirkung auf Laufwertung, Gesamtwertung oder Rekorde auf der Bahn trainieren können:

- Die **Abkühlzeit** findet am **Ende der automatischen Weiterschaltzeit** statt (unmittelbar vor dem Wechsel in den nächsten Lauf).
- Die **Aufwärmzeit** findet am **Anfang der automatischen Startzeit** statt (direkt nach dem Laufwechsel, bevor der Strom für den Start-Countdown abschaltet).
- **Durchgehendes Training:** Beide Zeiten gehen nahtlos ineinander über und bieten so einen **zusammenhängenden Zeitraum mit eingeschaltetem Bahnstrom**, in dem Fahrer üben können, ohne dass die Runden in ihre Laufwertung einfließen.
- **Laufdurchläufe**: Bestimmt, wie oft jeder Fahrer die gesamte Laufrotation durchläuft.
- **Umgekehrte Läufe**: Dreht die geplante Laufreihenfolge um, sodass Läufe rückwärts ausgetragen werden.
- **Autos bleiben auf ihrer Spur (IROC)**: Standardmäßig aus. Jedes Auto bleibt das ganze Rennen auf seiner Spur, die Fahrer wechseln durch die Spuren. Das Auto je Spur wählen Sie in der Renntag-Einrichtung, und die Ergebnisse zeigen, welcher Fahrer welches Auto gefahren ist. Nur sinnvoll, wenn die [Slotcar-Datenbank](car-editor.md) Autos enthält. Siehe [Autos bleiben auf ihrer Spur](car-editor.md#cars-in-lanes).
- **Fahrer-Spurauswahl**: Steuert, ob sich das Fenster zum Bearbeiten der Läufe (Modify Heats) automatisch im Spurauswahl-Modus öffnet, damit Fahrer ihre Spuren wählen können:
    - **Aktiviert**: Öffnet das Bearbeitungsfenster automatisch im Spurauswahl-Modus, sobald eine Spurauswahl erforderlich ist (zu Beginn des Rennens bei Standardrennen und reinen Gruppenrennen sowie zu Beginn jeder Stufe bzw. Gruppe bei Stufenrennen). Bei reinen Gruppenrennen ohne Stufen legen alle Gruppen ihre Spuren zu Beginn des Rennens über die Gruppen-Tabs fest (die anzeigen, welche Gruppen fertig sind oder noch eine Auswahl benötigen), sodass sich die Spurauswahl beim ersten Lauf der nachfolgenden Gruppen nicht erneut öffnet. Fahrer wählen ihre Startspur (oder Aussetzposition) in Setzreihenfolge, und alle Läufe für diesen Durchgang werden aus ihren Entscheidungen abgeleitet.
    - **Deaktiviert** (Standard): Die Läufe laufen in normaler Rotation ab, ohne dass das Spurauswahlfenster geöffnet wird.
    - **Interaktion mit dem Autostart-Timer**: Wenn die Fahrer-Spurauswahl aktiv ist, läuft ein konfigurierter Autostart-Countdown normal weiter, während Modify Heats geöffnet ist. Läuft der Timer ab, während Modify Heats geöffnet ist, wird der Autostart nicht ausgelöst; nach dem Schließen des Fensters startet der Benutzer den Lauf manuell.
---

## Wertungsregeln {: #scoring-rules }

#### Runden- und Zeitanpassungen (Auswirkungen auf Ranglisten und Metriken)

- **Laufwertungsmethode**: Platzierung der Fahrer in jedem Lauf nach **Meiste Runden**, **Schnellste Runde** oder **Schnellste Gesamtzeit** mit konfigurierbaren Tiebreakern.
- **Zielmethode**: Legt fest, wie das Ende eines Laufs bestimmt wird (nach **Rundenzahl** oder verstrichener **Zeit** in Sekunden).
- **Zielerlaubnis**: Bestimmt, wie Fahrzeuge ihre Runden beenden, wenn der Führende das Ziel erreicht oder die Zeit abläuft (z. B. sofortiges Ende, alle beenden lassen, Einzelrundenabschluss oder automatische Segmentgutschrift). Siehe [Zielerlaubnis-Modi & Automatische Segmentberechnungen](#allow-finish-options) unten für detaillierte Erläuterungen.
- **Gesamtwertungsmethode**: Platzierung der Gesamtrangliste über alle Läufe nach **Rundenzahl**, **Schnellste Runde**, **Gesamtzeit**, **Durchschnittliche Runde** oder **Punkte** mit anpassbaren Tiebreakern (einschließlich **Rundenzahl**) und Streichergebnissen.
- **Aufstieg (Step-Up)**: Konfiguriert das progressive Stufenleiter-Rennen. Standardmäßig `0` (deaktiviert). Bei Werten $S > 0$ werden Läufe in progressive Stufen unterteilt, bei denen Fahrer in höheren Stufen auf aufsteigende Qualifikanten aus unteren Stufen warten.

### Stufenleiter-Rennen (Step-Up)

Wenn **Aufstieg (Step-Up)** auf einen positiven Wert ($S > 0$) eingestellt ist, organisiert Race Coordinator AI Läufe und Wertungen als progressive Leiter:

- **Leiter-Stufen**: Fahrer werden anhand ihrer Setzposition in aufeinanderfolgende Stufen eingeteilt. Die am niedrigsten gesetzten Fahrer starten in Stufe 1 (der untersten Stufe).
- **Fahrerverbreitung**:
  - Die unterste Stufe enthält zwischen 2 und der Spuranzahl der Strecke ($2 \le N_{bottom} \le L$) Fahrer.
  - Jede nachfolgende höhere Stufe enthält $L - S$ gesetzte Fahrer und $S$ Aufstiegsplätze für die Qualifikanten aus der vorherigen Stufe.
  - Die oberste Stufe stellt das Finale dar, in dem die am höchsten gesetzten Fahrer auf die Aufsteiger warten.
- **Vollständige Rotationen pro Stufe**: Jede Stufe durchläuft die vollständige Laufrotation der Rennkonfiguration (z. B. Round Robin oder benutzerdefinierte Rotation).
- **Aufstieg & Punktezurücksetzung**: Nach Abschluss einer Stufe (gekennzeichnet durch den Stufengrenz-Lauf) steigen die besten $S$ Fahrer in die nächste Stufe auf. Bei aufsteigenden Fahrern wird die Gesamtwertung zurückgesetzt – nur Läufe in der höchsten erreichten Stufe zählen für die Gesamtwertung.
- **Gestaffelte Gesamtwertung**: Fahrer aus niedrigeren Stufen können in der Gesamtwertung niemals vor Fahrern höherer Stufen platziert werden, unabhängig von ihren Runden oder Zeiten. Der Sieger der Finalstufe gewinnt das Rennen.
- **Gruppenrennen**: Bei Gruppenrennen mit aktiviertem Aufstieg durchläuft jede Gruppe ihre eigene Leiter unabhängig.
- **Unterstützung bei Läufe bearbeiten**: Auf der Seite „Läufe bearbeiten“ können Aufstiegsfahrer und Gruppenzuweisungen über dedizierte **Gruppen- und Stufen-Filter-Tabs** isoliert werden, Stufengrenzen können überprüft und umgeschaltet werden, und Läufe können über benutzerdefinierte Auswahllisten Gruppen neu zugewiesen werden.

### Zielerlaubnis-Modi & Automatische Segmentberechnungen {: #allow-finish-options }

Die Einstellung **Zielerlaubnis** legt fest, wie Läufe abgeschlossen werden, wenn die primäre Endebedingung eintritt – entweder wenn der führende Fahrer die geforderte Rundendistanz absolviert (in einem **rundenbasierten** Rennen) oder wenn der Countdown-Timer null erreicht (in einem **zeitbasierten** Rennen).

In verschiedenen Slotcar-Disziplinen und Rennserien gelten unterschiedliche Regeln für den Laufabschluss. Manche schalten den Bahnstrom sofort ab und belassen die Fahrzeuge an Ort und Stelle. Andere gestatten nachfolgenden Fahrern das Beenden der aktuellen Runde oder vergeben Teilrunden-Gutschriften basierend auf Bahnsegmenten (z. B. im europäischen oder kommerziellen Segment-Rennsport). Race Coordinator AI unterstützt fünf verschiedene Modi für die **Zielerlaubnis**, einschließlich zweier hochentwickelter Optionen, die **Teilsegmente vollautomatisch ohne manuelle Streckeninspektion berechnen**:

```
+---------------------------------------------------------------------------------+
| Zielerlaubnis: [ Zieldurchfahrt erlauben (Einzelrunde) (Autom. Segmente)      v]|
|   - Keine Zieldurchfahrt erlauben                                               |
|   - Zieldurchfahrt erlauben                                                     |
|   - Zieldurchfahrt erlauben (Einzelrunde)                                       |
|   - Keine Zieldurchfahrt erlauben (Automatische Segmente)                       |
|   - Zieldurchfahrt erlauben (Einzelrunde) (Automatische Segmente)               |
+---------------------------------------------------------------------------------+
```

#### Die fünf Zielerlaubnis-Modi

##### 1. Keine Zieldurchfahrt erlauben (`None`)
- **Grundprinzip**: Der Lauf endet für alle Fahrer in genau der Millisekunde, in der die Zielbedingung erfüllt wird.
- **Rundenbasierte Läufe**: Sobald der erste Fahrer die Zieldistanz (`finish_value`) erreicht, wird der Bahnstrom sofort für die gesamte Strecke abgeschaltet. Nachfolgende Fahrer erhalten nur die vollen Runden angerechnet, die sie vor der Stromabschaltung passiert haben.
- **Zeitbasierte Läufe**: Sobald der Timer null erreicht (`raceTime <= 0`), schaltet der Hauptbahnstrom sofort ab. Es zählen nur vor Zeitablauf vollendete Runden (oder Ausroll-Driftrunden innerhalb von `drift_time`).
- **Bahnstrom**: Hauptrelais schaltet den Strom auf allen Spuren gleichzeitig ab.
- **Automatische Segmente**: Keine (`0.0`). Keine Teilrundengutschrift.

##### 2. Zieldurchfahrt erlauben (`Allow`)
- **Grundprinzip**: Jeder aktive Fahrer darf die volle geplante Distanz oder Runde vollenden.
- **Rundenbasierte Läufe**: Wenn der Führende die Rundenzahl erreicht, schaltet der Bahnstrom für dessen Spur **AUS**, die Spur zeigt die Flagge **Fahrer im Ziel** (Rot) und eine Audioansage ertönt. Für alle anderen aktiven Spuren bleibt der Strom **AN**. Nachfolgende Fahrer fahren weiter, bis auch sie die Zieldistanz erreichen. Sobald ein Fahrer die Rundenzahl vollendet, schaltet seine Spur ab. Haben alle Fahrer das Ziel erreicht, schaltet der Hauptstrom ab und der Lauf ist beendet.
- **Zeitbasierte Läufe**: Bei Zeitablauf bleibt der Bahnstrom auf allen Spuren **AN**. Fahrer fahren weiter, bis sie die Start-/Ziellinie überqueren, um ihre aktuelle Runde zu vollenden. Beim Überqueren wird die Runde als volle Runde gewertet, die Spur schaltet ab und der Fahrer gilt als im Ziel. Haben alle Fahrer ihre Runde beendet, schaltet der Hauptstrom ab.
- **Bahnstrom**: Erfordert individuelle Spur-Relais zur unabhängigen Abschaltung.
- **Automatische Segmente**: Keine (`0.0`). Es werden nur volle Runden gewertet.

##### 3. Zieldurchfahrt erlauben (Einzelrunde) (`SingleLap`)
- **Grundprinzip**: Tritt die Zielbedingung ein, dürfen alle verbleibenden aktiven Fahrer **nur noch ihre aktuell begonnene Runde** zu Ende fahren (eine weitere Sensorüberquerung) und müssen dann stoppen.
- **Rundenbasierte Läufe**: Der Führende beendet die Zieldistanz (Spur schaltet ab). Nachfolgende Fahrer dürfen ihre *aktuelle* Runde beenden. Bei der nächsten Zielüberquerung wird diese als **volle Runde** gutgeschrieben, die Spur schaltet ab und der Fahrer gilt als im Ziel.
- **Zeitbasierte Läufe**: Bei Zeitablauf bleibt der Strom aktiv. Jeder Fahrer fährt bis zur nächsten Zielüberquerung weiter. Diese Runde wird voll gewertet, die Spur schaltet ab und der Fahrer gilt als im Ziel.
- **Bahnstrom**: Individuelle Spurabschaltung pro Fahrer bei der Zielüberquerung.
- **Automatische Segmente**: Keine (`0.0`). Die Auslaufrunde zählt als volle 1.0 Runde.

##### 4. Keine Zieldurchfahrt erlauben (Automatische Segmente) (`NoneAutoSegments`)
- **Grundprinzip**: Der Bahnstrom schaltet sofort ab, nachfolgende Fahrer erhalten jedoch **automatisch anteilige Runden-Gutschriften (automatische Segmente)** basierend darauf, wie weit sie auf ihrer unvollendeten Runde gekommen waren!
- **Rundenbasierte Läufe**: Sobald der Führende gewinnt, schaltet der Strom sofort ab. Der Server berechnet für jeden nachfolgenden Fahrer automatische Segmente basierend auf der auf der letzten Runde verstrichenen Zeit.
- **Zeitbasierte Läufe**: Bei Zeitablauf schaltet der Bahnstrom sofort ab. Der Server berechnet für jeden Fahrer automatische Segmente basierend auf der Fahrzeit bis zum Ablauf des Timers.
- **Bahnstrom**: Hauptrelais schaltet sofort für alle Spuren ab.
- **Segmente bei Gelbphasen / Rennpausen**: Während einer Gelbphase im laufenden Rennen berechnet und überträgt der Server temporäre Segmente, sodass die Live-Anzeige die tatsächlichen Fahrzeugpositionen auf der Strecke widerspiegelt. Bei Wiederaufnahme des Rennens unter Grün werden diese temporären Pausensegmente wieder entfernt. Wird der Lauf während der Pause übersprungen, bleiben die Segmente für das Endergebnis erhalten.

##### 5. Zieldurchfahrt erlauben (Einzelrunde) (Automatische Segmente) (`SingleLapAutoSegments`)
- **Grundprinzip**: Die perfekte Kombination! Beseitigt das manuelle Ablesen der Bahnsegmente und lässt Fahrzeuge sicher unter Strom über die Ziellinie rollen:
  1. Tritt die Zielbedingung ein (Zeitablauf oder Zieldistanz des Führenden), **friert Race Coordinator AI die exakte Teilrundenzeit** jedes aktiven Fahrers ein.
  2. Der Hauptbahnstrom **bleibt AN**.
  3. Die Fahrer fahren unter Strom eine **letzte Auslauf-/Zielrunde** zurück zur Start-/Ziellinie.
  4. Überquert ein Fahrer die Ziellinie:
     - Die Überquerung zählt **NICHT** als volle Runde (`lapCount` erhöht sich nicht).
     - Stattdessen berechnet der Server anhand der eingefrorenen Teilzeit die **anteiligen automatischen Segmente** ($\text{Auto-Calculated Laps}$).
     - Die Spur dieses Fahrers schaltet **AUS**, die Spurflagge wechselt auf **Fahrer im Ziel** (Rot), und das Fahrzeug bleibt sicher hinter der Linie stehen.
     - Noch nicht im Ziel befindliche Fahrer fahren weiter, bis auch sie die Linie überqueren und ihre Segmentgutschrift erhalten.
  5. Haben alle Fahrer die Ziellinie überquert, schaltet der Hauptstrom ab und der Lauf ist beendet.
- **Vorteile für Rennclubs**:
  - Fahrzeuge bleiben nie an unzugänglichen Streckenabschnitten, in Tunneln oder Überführungen stehen.
  - Niemand muss mit Klemmbrett an der Bahn entlanglaufen und Aufkleber oder Markierungen ablesen.
  - Exakte Bruchteile von Runden fließen ohne Zeitverlust oder menschliche Ablesefehler in die Wertung ein.
- **Gelbphase während der Auslaufrunde**: Tritt eine Rennpause während der Auslaufrunde auf, bleibt die Rennzeit bei `0.0s` gesperrt, die Zielflagge bleibt aktiv und bereits beendete Spuren bleiben abgeschaltet. Beim Neustart wird der Strom nur für die noch aktiven Spuren wiederhergestellt.

---

#### Funktionsweise der automatischen Segmentberechnung {: #auto-segments }

In Rennserien mit Segmentwertung setzt sich das Ergebnis eines Fahrers aus den vollendeten Runden und dem Bruchteil der auf der letzten Runde zurückgelegten Strecke zusammen (z. B. $142{,}65\text{ Runden}$).

##### Mathematische Formel

Race Coordinator AI ermittelt die automatische Segmentgutschrift auf dem Server:

$$\text{Auto-Calculated Laps} = \frac{\text{Teilrundenzeit}}{\text{Median-Rundenzeit}}$$

Wobei gilt:
- **$\text{Teilrundenzeit}$**:
  - Bei `NoneAutoSegments`: Die Zeit, die das Fahrzeug bis zum Stromausfall auf der unvollendeten Runde unterwegs war ($\text{timeSinceLastLap}$, bereinigt um evtl. Zeitüberschreitungen: $\max(0, \text{timeSinceLastLap} - \text{overshoot})$).
  - Bei `SingleLapAutoSegments`: Die exakte Fahrzeit, die in der Millisekunde des Zieltriggers eingefroren wurde ($\text{capturedPartialLapTime}$).
- **$\text{Median-Rundenzeit}$**: Der mathematische Median aller gültigen physischen Rundenzeiten dieses Fahrers auf dieser Spur im aktuellen Lauf.

##### Warum die Median-Rundenzeit? (Schutz vor Ausreißern)

Race Coordinator AI nutzt den **Median** anstelle des Durchschnitts oder der Bestzeit:
- **Resistent gegen Abflüge und Unterbrechungen**: Ein 15-sekündiger Abflug würde die *durchschnittliche* Rundenzeit verzerren und den berechneten Streckenfortschritt künstlich verringern.
- **Resistent gegen Spitzenzeiten**: Die *schnellste* Runde stellt einen Bestwert dar, der nicht dem Dauertempo entspricht.
- **Exaktes Grundtempo**: Der Median spiegelt das reale Renntempo auf dieser Spur wider und liefert eine hervorragende Annäherung an die tatsächliche Position des Fahrzeugs.

##### Grenzwerte und Schutzregeln

1. **Obergrenze bei `0.99`**:
   $$\text{Auto-Calculated Laps} \le 0{,}99$$
   Selbst wenn ein Fahrzeug länger als seine Medianzeit unterwegs war (z. B. durch Zögern oder Dreher kurz vor Schluss), wird der Wert auf maximal **`0,99`** begrenzt. Eine volle Runde ($1{,}00$) kann niemals ohne physische Sensorüberquerung vergeben werden.
2. **Untergrenze bei `0.0`**:
   $$\text{Auto-Calculated Laps} \ge 0{,}0$$
   Negative Werte sind ausgeschlossen.
3. **Keine Vorrunden / Median $\le 0$**:
   Liegen noch keine Runden vor ($\text{Median} \le 0$), beträgt der Wert sicher `0,0`.
4. **Bereits im Ziel**:
   Fahrer, die die volle Zieldistanz beendet haben, erhalten `0,0` Segmente.

##### Umrechnung in Streckensegmente

Im **Strecken-Editor** kann die **Anzahl der Streckensegmente** (`numTrackSections`, Standard `100`) festgelegt werden:

$$\text{Auto Segments} = \text{round}(\text{Auto-Calculated Laps} \times \text{numTrackSections})$$

Auf einer Bahn mit $100$ Segmenten entspricht ein Wert von $0{,}452$ Runden genau **$45\text{ Segmenten}$** (Anzeige: `45 (0,45 Runden)`).

##### Gesamte angepasste Rundenzahl

$$\text{Angepasste Rundenzahl} = \text{Physische Runden} + \text{Strafrunden} + \text{Benutzerrunden} + \text{Auto-Segmente}$$

---

#### Vergleichstabelle der Zielerlaubnis-Modi

| Option | Enum / Wert | Bahnstrom bei Zieltrigger | Auslaufrunden-Aktion | Rundenzähler-Gutschrift | Automatische Segmente | Typischer Einsatz |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Keine Zieldurchfahrt erlauben** | `None` | **Sofort AUS** (Hauptstrom) | Fahrzeuge rollen aus | Keine (nur volle Runden) | Keine (`0.0`) | Sprintrennen, Sudden-Death-Zeitläufe |
| **Zieldurchfahrt erlauben** | `Allow` | **Spurweise AUS** nach Zieldistanz | Weiterfahren bis volle Distanz | Volle Runde (+1 Runde) | Keine (`0.0`) | Distanzgleiche Läufe, Langstrecken-Qualifying |
| **Zieldurchfahrt erlauben (Einzelrunde)** | `SingleLap` | **Spurweise AUS** bei Ziellinie | Nur aktuelle Runde beenden | Volle Runde (+1 Runde) | Keine (`0.0`) | NASCAR-Stil Zielrunde |
| **Keine Zieldurchfahrt erlauben (Autom. Segmente)** | `NoneAutoSegments` | **Sofort AUS** (Hauptstrom) | Fahrzeuge rollen aus | Keine (nur volle Runden) | **Ja** ($\text{Teilzeit} / \text{Median}$) | Segmentrennen mit sofortiger Stromabschaltung |
| **Zieldurchfahrt erlauben (Einzelrunde) (Autom. Segmente)** | `SingleLapAutoSegments` | **Bleibt AN**; spurweise AUS | 1 Auslaufrunde bis zur Ziellinie | **Nein** (`lapCount` unverändert) | **Ja** ($\text{Gefrorene Zeit} / \text{Median}$) | Moderner Segment-Rennsport (kein Ablesen nötig) |

---

## Punktewertung {: #points-scoring }

Der Bereich Punktewertung konfiguriert die punktebasierte Gesamtwertung eines Rennens. Wenn die Gesamtwertungsmethode auf **Punkte** eingestellt ist, erhalten die Fahrer in jedem Lauf Punkte entsprechend ihrer Lauf-Platzierungen und Bonuskriterien, und die Gesamtwertung richtet sich nach den Gesamtpunkten.

> [!NOTE]
> Dieser Bereich ist nur aktiviert, wenn die **Gesamtwertungsmethode** auf **Punkte** eingestellt ist. Wenn eine andere Wertungsmethode ausgewählt ist, ist der Bereich mit dem Hinweis „Kein Punkterennen“ deaktiviert.

- **Lauf-Platzierungspunkte**: Legen Sie Punkte für Platzierungen (oder pro Spur) in jedem einzelnen Lauf fest (z. B. 3 Punkte für Platz 1, 2 für Platz 2, 1 für Platz 3, 0 für Platz 4).
- **Gesamt-Boni**:
    - *Schnellste Runde*: Bonuspunkte für den Fahrer mit der schnellsten Einzelrunde des gesamten Rennens.
    - *Schnellste Runde pro Spur*: Bonuspunkte für den schnellsten Fahrer auf jeder einzelnen Spur.
    - *Führungsrunde*: Bonuspunkte für das Führen von mindestens einer Runde im gesamten Rennen.
    - *Meiste Führungsrunden*: Bonuspunkte für den Fahrer, der insgesamt die meisten Runden angeführt hat.
    - *Ein-Bonus-Begrenzung*: Beschränkt jeden Fahrer auf maximal einen Gesamtbonus (den höchsten Wert).
- **Lauf-Boni**:
    - *Übertrag %*: Prozentsatz der Laufsrunden, der zu den Laufpunkten hinzugefügt wird.
    - *Schnellste Runde*: Bonuspunkte für die schnellste Runde in einem Lauf.
    - *Führungsrunde*: Bonuspunkte für das Führen einer Runde in einem Lauf.
    - *Meiste Führungsrunden*: Bonuspunkte für die meisten Führungsrunden in einem Lauf.
    - *Ein-Bonus-Begrenzung*: Beschränkt jeden Fahrer auf maximal einen Bonus pro Lauf.
- **Tiebreaker**: Bei Punktegleichstand wird die Rangliste anhand konfigurierbarer Tiebreaker entschieden, darunter **Rundenzahl**, **Schnellste Rundenzeit**, **Mediane Rundenzeit**, **Durchschnittliche Rundenzeit** und **Gesamtzeit**.

---

## Gruppen {: #groups-and-stages }

Der Bereich **Gruppen** teilt Fahrer in getrennte Renngruppen ein (z. B. Leistungsklassen oder A/B-Gruppen). Fahrer jeder Gruppe fahren ihre Läufe unabhängig gemäß der Rotationskonfiguration und treffen auf der Strecke nicht auf Fahrer anderer Gruppen:

- **Gruppen aktivieren**: Schaltet die Gruppeneinteilung für das Rennen ein oder aus.
- **Maximale Gruppen**: Legt die maximale Anzahl zulässiger Gruppen für das Rennen fest.
- **Mind. Aufsteiger**: Setzt die besten Fahrer jeder Gruppe automatisch an die Spitze der Gesamtrangliste.
- **Setzliste ausgleichen**: Verteilt gesetzte Fahrer automatisch gleichmäßig auf alle Gruppen.
- **Leere Spuren erlauben**: Ermöglicht Läufe mit unbesetzten Spuren, wenn Gruppen nicht exakt auf die Spurenanzahl passen.
- **Vielfaches des Maximums erzwingen**: Stellt sicher, dass die Gesamtzahl der Läufe einem Vielfachen der maximalen Gruppenkapazität entspricht.
- **Gruppenheats verschachteln**: Wechselt Läufe zwischen verschiedenen Gruppen ab, anstatt eine Gruppe vollständig vor der nächsten abzuschließen.
- **Gruppennamen**: Weist jeder Gruppe individuelle Namen zu (z. B. Profi, Halbprofi, Gruppe A/B/C).

---

## Startmethoden {: #start-methods }

Aktivieren Sie **Racing Yellow**, um mit dem Haupttaster, einem Bahntaster, dem Track-Call-Widget oder der Leertaste eine rollende Gelbphase auszulösen. Rennzeit und Rundenzählung laufen weiter. Mit dem Haupttaster, dem Widget oder der Leertaste wird das Rennen wieder freigegeben. Für eine Pause mit Stromabschaltung wählen Sie **Heat pausieren** im Menü Rennsteuerung. Der Bahnstrom bleibt während der Gelbphase eingeschaltet, die Fahrer fahren selbst langsamer.

Beim Beenden der Gelbphase zählt RC AI zuerst bis Grün herunter. Das Banner zeigt die restlichen Sekunden, die gelben Flaggen bleiben, und der Lauf geht weiter. Die Dauer stellen Sie unter **Countdown bis Grün (s)** ein; mit `0` geht es sofort auf Grün. Ein Track Call während des Countdowns behält die Gelbphase bei.

Der Bereich Startmethoden konfiguriert den Start von Läufen, die Fahrzeugpositionierung auf der Strecke und Startstrafen:

- **Start- / Neustartzeit (s)**: Countdown-Dauer vor Beginn oder Wiederaufnahme eines Laufs.
- **Zufallsverzögerungen (s)**: Zufällige Verzögerung zum Countdown, um ein Antizipieren des Startsignals zu verhindern.
- **Hinter Sensor starten**: Schreibt vor, dass Fahrzeuge auf Runde Null hinter den Start-/Ziellinien-Sensoren stehen müssen.
- **An aktueller Position starten**: Ermöglicht es Fahrzeugen, nach einer Gelbphase an ihrer aktuellen Position weiterzufahren.
- **Fliegende Starts**: Hält den Bahnstrom beim Start aktiv, sodass Fahrzeuge bei Grün sofort beschleunigen können.
- **Neustart bei Frühstart**: Startet den Countdown bei Erkennung eines Frühstarts automatisch neu.
- **Frühstartstrafen**: Konfiguriert Runden- oder Zeitabzüge für Fahrer, die einen Frühstart verursachen.
---

## Teamrennen-Optionen {: #team-racing }

Der Bereich Teamrennen-Optionen ermöglicht Langstreckenrennen mit mehreren Fahrern pro Team:

- **Teamrennen-Modus**: Aktiviert teambasierte Wertungen, bei denen Fahrer eines Teams Laufläufe gemeinsam bestreiten.
- **Fahrerwechsel-Strategie**: Automatischer Round-Robin-Wechsel der Teamfahrer über aufeinanderfolgende Läufe.
- **Fahrerwechsel während des Laufs**: Erlaubt Teamfahrern den Wechsel bei Boxenstopps oder bestimmten Rundenzahlen.
- **Stint-Limits**: Minimale und maximale Fahrzeit pro Fahrer zur Gewährleistung ausgewogener Einsätze.
- **Pflicht-Fahrerwechsel**: Vorschreiben einer Mindestanzahl von Fahrerwechseln pro Lauf oder Rennen.

---

## Rennen-Editor - Analoge Kraftstoffsimulation {: #analog-fuel-simulation }

Analoger Kraftstoff simuliert den Verbrauch auf **Rundenbasis**. Da analoge Strecken Fahrzeuge erfassen, wenn sie die Start-/Ziellinie überqueren, wird der Kraftstoff bei jeder vollendeten Runde berechnet und abgezogen.

#### Konfigurationsoptionen

- **Analogen Kraftstoff aktivieren**: Hauptschalter für die analoge Kraftstofferfassung. Bei Deaktivierung läuft das Rennen ohne Kraftstoffbeschränkungen.
- **Verbrauchstyp**: Bestimmt die mathematische Kurve zur Berechnung des Verbrauchs basierend auf der Rundenzeit:
    - **Linear**: Der Kraftstoffverbrauch skaliert linear mit der Rundenzeit. Schnellere Runden verbrauchen mehr Kraftstoff, während doppelt so langsame Runden die Hälfte des Basiskraftstoffs verbrauchen.
    - **Quadratisch**: Der Verbrauch skaliert mit dem inversen Quadrat der Rundenzeit, wodurch sehr schnelle Runden stark bestraft werden.
    - **Kubisch**: Der Verbrauch steigt bei schnellen Runden steil an und bestraft aggressive Rekordjagden überproportional.
    - **Benutzerdefinierte Kurve**: Ermöglicht eine punktgenaue, interaktive Formung der Verbrauchskurve direkt auf dem SVG-Graphen.
- **Schnellste Zeit (s)**: Die schnellste erwartete Rundenzeit für Strecke und Fahrzeugklasse (in Sekunden).
- **Langsamste Zeit (s)**: Die langsamste Rundenzeit (in Sekunden) für minimalen Kraftstoffverbrauch.
- **Max. Kraftstoffverbrauch pro schnellster Runde**: Der Kraftstoffverbrauch pro Runde beim Fahren mit oder schneller als die **Schnellste Zeit**.
- **Min. Kraftstoffverbrauch pro langsamster Runde**: Der Kraftstoffverbrauch pro Runde beim Fahren mit oder langsamer als die **Langsamste Zeit**.
    - Für Rundenzeiten zwischen schnellster und langsamster Zeit geht der Kraftstoffverbrauch entsprechend dem gewählten **Verbrauchstyp** (Linear, Quadratisch, Kubisch oder Benutzerdefinierte Kurve) fließend über.
- **Kapazität**: Das Gesamtvolumen des Kraftstofftanks in beliebigen Einheiten (z. B. 100).
- **Startlevel (%)**: Der prozentuale Füllstand des Tanks zu Beginn eines Laufs (z. B. 100 % für vollen Tank oder weniger bei Sprint-/Handicap-Läufen).
- **Auftankrate (%/s)**: Die Geschwindigkeit des Nachtankens während eines Boxenstopps, gemessen in Prozent der Gesamttankkapazität pro Sekunde.
- **Boxenstopp-Verzögerung (s)**: Die vorgeschriebene Standzeit in Sekunden, bevor das Auftanken nach dem Einfahren in die Boxengasse beginnt.
- **Kraftstoff bei Laufstart zurücksetzen**:
    - **Aktiviert**: Der Kraftstoffstand jedes Fahrers wird zu Beginn jedes Laufs auf das konfigurierte **Startlevel** zurückgesetzt.
    - **Deaktiviert**: Der verbleibende Kraftstoff wird laufübergreifend mitgenommen, was strategisches Haushalten über das gesamte Rennen erfordert.
- **Aktion bei leerem Tank**: Die Strafe, wenn einem Fahrer der Kraftstoff ausgeht (Füllstand erreicht 0):
    - **Runden nicht zählen**: Das Fahrzeug fährt weiter, aber Runden werden nicht gewertet, bis in der Box nachgetankt wird.
    - **Lauf beenden**: Der Lauf wird für den Fahrer sofort beendet, der Strom zur Spur wird abgeschaltet und der Fahrer wird als gewertet/ausgeschieden markiert.
    - **Power-Stottern (Power Stutter)**: Simuliert stotternden Motorlauf bei Spritmangel durch schnelles Ein- und Ausschalten des Bahnstroms.
        - *Erfordert Spur-Relais*: Nur verfügbar, wenn die Streckenschnittstelle über getrennte Relais pro Spur verfügt.
        - **Einschaltzeit (s)**: Dauer, die der Bahnstrom während jedes Impulses eingeschaltet bleibt.
        - **Ausschaltzeit (s)**: Dauer, die der Bahnstrom während jedes Impulses ausgeschaltet bleibt.

#### Boxenstopps und Rennzeit bei analogem Kraftstoff

Damit die Standzeit beim Boxenstopp nicht fälschlicherweise als extrem langsame Runde interpretiert wird (was den Verbrauch fehlerhaft senken würde), erfasst Race Coordinator AI die **aufgelaufene Auftankzeit**. Die im Boxenstopp verbrachte Standzeit wird vor der Verbrauchsrechnung von der Rundenzeit abgezogen:

$$\text{Reine Rennzeit} = \text{Rundenzeit} - \text{Aufgelaufene Auftankzeit}$$

#### Diagrammvorschau (Analog)

- **Gleichzeitiger Modellvergleich**: Alle 3 voreingestellten mathematischen Modelle (**Linear**, **Quadratisch** und **Kubisch**) werden gleichzeitig in beiden Diagrammen dargestellt. Der aktuell ausgewählte Typ ist fett mit einem Leuchten hervorgehoben, während die übrigen Modelle als gedämpfte Referenzlinien (~40 % Deckkraft) sichtbar bleiben.
- **Kraftstoffverbrauch pro Runde**: Zeigt den exakten Verbrauch über das gesamte Rundenzeitspektrum (von Schnellste Zeit bis Langsamste Zeit) an. Im Modus Benutzerdefinierte Kurve ermöglichen Griffe und Zurücksetzen-Schaltflächen sofortige Anpassungen, während die 3 Basismodelle zum Vergleich sichtbar bleiben.
- **Zeit bis Boxenstopp**: Zeigt die geschätzte Gesamtreisezeit (oder Runden) bis zum leeren Tank in Abhängigkeit von konstanten Rundenzeiten für alle Modelle.
- **Interaktive Legende und Sichtbarkeit**: Klicken Sie mit der linken Maustaste auf eine Kurve in der Legende, um sie ein- oder auszublenden. Das Ausblenden skaliert die Diagrammachsen dynamisch neu, um verbleibende Kurven genauer betrachten zu können.
- **Vergleichende Hover-Karten**: Beim Überfahren der Diagramme mit der Maus werden Vergleichswerte aller sichtbaren Kurven am aktuellen Messpunkt mit Farbfeldern, Werten und einer `(Aktiv)`-Kennzeichnung angezeigt.

---

---

## Rennen-Editor - Digitale Kraftstoffsimulation {: #digital-fuel-simulation }

Digitaler Kraftstoff simuliert den Verbrauch **kontinuierlich in Echt

---

## Saisonwertung {: #season-scoring }

Der Bereich Saisonwertung definiert die Verteilung von Meisterschaftspunkten für Rennserien:

- **Platzierungspunkte-Tabelle**: Punkteverteilung pro Platzierung (z. B. 25 für Platz 1, 18 für Platz 2 usw.).
- **Laufpunkte**: Optionale zusätzliche Punkte für Einzellaufergebnisse neben dem Gesamtergebnis.
- **Bonuspunkte**:
    - *Schnellste Runde*: Zusatzpunkte für die absolut schnellste Rennrunde.
    - *Pole Position*: Bonuspunkte für die beste Qualifikationsplatzierung.
    - *Meiste Führungsrunden*: Bonuspunkte für die meisten Runden in Führung.
- **Meisterschafts-Aggregation**: Automatische Zusammenrechnung der Punkte über Rennen hinweg inklusive Streichergebnissen.

---

## Crash and Learn {: #crash-and-learn }

Der Expander **Crash and Learn (CNL)** konfiguriert Regeln und Strafen für Deslots (Crashes) während eines Rennens:

- **Crash and Learn aktivieren**: Schaltet die Crash-and-Learn-Erfassung ein oder aus. Wenn deaktiviert, sind alle untergeordneten Einstellungen inaktiv.
- **Automatische Crash-Erkennungszeit (Sekunden)**: Schwellenwert der Rundenzeit in Sekunden, bei dessen Überschreitung ein automatischer Crash erkannt wird. Auf `0` setzen, um die automatische Erkennung zu deaktivieren.
- **Maximale Crashes**: Erlaubte Anzahl von Crashes vor einer Disqualifikation (DQ). Bei `3` wird ein Fahrer beim 4. Crash disqualifiziert.
- **Lauf bei Crash pausieren**: Löst bei automatischem Deslot oder Drücken eines spurbezogenen Call-Buttons automatisch eine Gelbphase (Pause) aus.
- **Mehrere Crashes pro Runde zulassen**: Ermöglicht mehrere aufeinanderfolgende Crashes in derselben Runde, wenn die automatische Crash-Zeit mehrfach abläuft.
- **Crashes bei jedem Lauf zurücksetzen**: Setzt den Crash-Zähler jedes Fahrers zu Beginn jedes Laufs auf `0` zurück.
- **Disqualifikation bei jedem Lauf zurücksetzen**: Hebt den DQ-Status eines Fahrers zu Beginn des nächsten Laufs auf und setzt die Crashes auf `0` zurück.
- **Rundenstrafe pro Crash**: Anzahl der Runden, die dem Fahrer pro Crash abgezogen werden.
- **Zeitstrafe pro Crash (Sekunden)**: Strafzeit in Sekunden, die der Gesamtlaufzeit des Fahrers pro Crash hinzugefügt wird.
- **Lauf-Punkteanteil bei Disqualifikation**: Prozentsatz der gewerteten Laufleistung für disqualifizierte Fahrer (Standard `100%`). Disqualifizierte Fahrer werden hinter allen nicht disqualifizierten Fahrern platziert.

---

## Technische Abnahme {: #tech-inspection-flags }

Der Bereich **Technische Abnahme** markiert im Rennergebnis Fahrer, die eine technische Abnahme wert sein könnten, für Clubs, die Autos in eingeschränkten Klassen prüfen. Ein markierter Fahrer bekommt eine **Tech-Flagge** in der letzten Spalte des Rennergebnisses: eine schwarze Flagge mit orangem Kreis, wie die Motorsport-Flagge, die ein Auto an die Box holt; fahren Sie mit der Maus darüber, um zu sehen, welche Regel gegriffen hat und um wie viel. Standardmäßig ist es aus, weil auf einer Heimbahn oft ein Fahrer eine Runde vorne liegt.

- **Fahrer im Ergebnis für eine technische Abnahme markieren**: Schaltet die Markierungen ein. Ausgeschaltet sind die Regeln unten inaktiv.
- **Markierungen auch nach jedem Lauf zeigen**: Standardmäßig aus: Die Markierungen erscheinen erst, wenn das Rennen vorbei ist, damit ein Fahrer eine Markierung nicht kommen sieht und im letzten Lauf Gas wegnimmt. Eingeschaltet erscheinen sie auch nach jedem Lauf, nach dem bisherigen Stand.
- **Der Führende weit vor dem 2.**: Markiert den Führenden, wenn sein Abstand zum 2. mindestens dieser Anteil am Rennen ist (Standard `4` %). In einem 60-Runden-Rennen sind 3 Runden 5 %, sodass Rennen mit 40 und 60 Runden dieselbe Einstellung nutzen. In derselben Runde wird der Zeitabstand durch die Durchschnittsrunde des 2. geteilt. Abstände weiter hinten übernimmt die Regel für große Abstände.
- **Beste Runde viel schneller als der Rest**: Markiert den Fahrer mit der besten Runde, wenn sie die zweitbeste Runde um mindestens den Abstand schlägt. Wählen Sie eine **Stufe**: **Locker** (2,0 % schneller), **Mittel** (1,5 %, Standard) oder **Streng** (0,75 %). Ein kleinerer Prozentsatz ist strenger. Ein Prozentsatz wirkt auf kurzen und langen Strecken gleich. Mit **Eigene %** und **Eigene Sekunden** geben Sie einen eigenen Abstand ein. Eine schnellste Runde unter 60 % der eigenen Medianrunde zählt nicht: Eine verpasste oder doppelte Erkennung hat diese Runde verkürzt.
- **Spitzengruppe vom Feld abgesetzt**: Markiert die vorderen Fahrer als Gruppe (2 bis zur **Größten Gruppe**, Standard `3`), wenn der letzte von ihnen mindestens diesen Anteil am Rennen vor dem nächsten Fahrer liegt (Standard `4` %).
- **Großer Abstand auf den vorderen Plätzen**: Markiert einen Fahrer auf den vorderen Plätzen (bis zur **Größten Gruppe**), der mindestens diesen Anteil am Rennen vor dem nächsten Fahrer liegt (Standard `6` %), gemessen in der Durchschnittsrunde beider Fahrer. Weiter hinten ist ein schnelles Auto vor einem langsamen kein Grund für eine Abnahme.
- **Fahrer nötig für Spitzengruppe und großen Abstand**: Die Regeln für die Spitzengruppe und große Abstände gelten nur ab dieser Anzahl Fahrer (Standard `6`). In einem kleinen Feld kommen die Abstände vor allem vom fahrerischen Können.
- **Viel schneller als in eigenen früheren Rennen**: Markiert einen Fahrer, dessen Medianrunde mindestens so viel schneller ist als sein übliches Tempo (Standard `8` %). Sein übliches Tempo ist der Median seiner letzten 10 früheren Läufe dieses Rennens; die Prüfung beginnt, sobald er **Nötige frühere Rennen** hat (Standard `3`). So fällt ein neues Auto oder ein neuer Motor auf, auch bei einem Fahrer, der einfach schnell ist. Ist das ganze Feld schneller (eine saubere Bahn, mehr Grip), wird zuerst die übliche Verbesserung der anderen abgezogen. Teams werden nicht geprüft.

Auch die Ergebnisseite des Fahrers (Klick auf den Namen im Rennergebnis) zeigt die Tech-Flagge. Greift die Regel zur besten Runde, bekommt genau diese Runde die Tech-Flagge in der Rundenliste, auf der Ergebnisseite des Fahrers und in den Lauf-Ergebnissen.

Der Rennbildschirm zeigt die Tech-Flagge standardmäßig nicht. Um sie hinzuzufügen, platzieren Sie im UI-Editor das Element **Tech-Flagge (Abnahme)** in einer Bahnspalte, zum Beispiel in einer Ecke der Rundenzahl. Sie erscheint dann, sobald das Rennen vorbei ist, damit ein Streckenposten das Auto zur Abnahme holen kann. Mit **Markierungen auch nach jedem Lauf zeigen** erscheint sie auch nach jedem Lauf und bleibt bis zum Start des nächsten Laufs stehen. Während eines Laufs wird sie nie gezeigt, weil die Abstände springen, solange die Fahrer die Linie überqueren.

Die Markierungen zeigen nur auf Zahlen, die einen Blick wert sind; sie ändern das Ergebnis nicht.

---

## Rennkonfiguration exportieren & importieren {: #race-config-export-import }

Die Symbolleiste des Renneditors bietet Funktionen zum Exportieren und Importieren von Rennkonfigurationen:

- **Konfiguration exportieren**: Exportiert die aktuelle Rennkonfigurationsvorlage (Wertungsregeln, Rotationsformate, Treibstoffsimulationen, Startoptionen und Saisonpunkteschemata) in eine `.rccfg.zip`-Datei.
- **Konfiguration importieren**: Öffnet einen Dialog zur Auswahl einer `.rccfg.zip`-Datei. Falls bereits ein Rennen mit demselben Namen existiert, können Sie das bestehende überschreiben oder mit einem automatisch umbenannten Suffix (`<name>_1`) importieren. Beachten Sie, dass vollständige Rennpakete (`.rcpack`), die über den Saison-Editor oder den Rennverlauf importiert werden, ebenfalls automatisch ihre zugrunde liegende Rennkonfiguration mit denselben Konfliktlösungsoptionen (**Automatisch umbenennen**, **Überschreiben** oder **Bestehende verwenden**) importieren.
---

## Bilder {: #media-images }

Der Bereich **Bilder** konfiguriert alle rennspezifischen Grafiken (Flaggen, Startampeln, Tankuhr-Bildsatz), die auf dem Renntag-Bildschirm sowie in geöffneten Zusatzfenstern (Fahrerstand, Fahreransicht, Ergebnisse) automatisch übernommen werden:

- **Bilder & Audio kopieren / einfügen**: Übertragen Sie Bild-Slots und Audio-Einstellungen direkt zwischen verschiedenen Rennen.

---

## Audio {: #media-audio }

Der Bereich **Audio** konfiguriert systemweite Rennsoundeffekte, TTS-Ansagen und Audio-Sets (Start-Countdown, GO, Gelbphase, Restzeit, Halbzeit, Restrunden, Durchgangs-/Rennende, Mindestrundenzeit). Wählen Sie im Bearbeitungsmodus **Alle auf „Keine“ setzen**, um alle Renn-Audio-Slots auf einmal stummzuschalten.

---

## Fahrer-Audio-Überschreibungen {: #media-driver-audio }

Der Bereich **Fahrer-Audio-Überschreibungen** bietet dieselben fahrerspezifischen Audio-Überschreibungen (Runden, Rekorde, Führungswechsel, Strafen, Kraftstoff, Drift) wie im [Layout-Editor](layout-editor.de.md#driver-audio), bezogen auf dieses Rennen:

- **Standardmäßig Vererbung**: Nicht gesetzte Slots erben das im [Fahrer-Editor](driver-editor.de.md) konfigurierte Profil des jeweiligen Fahrers.
- **Vorrangregelung (`Fahrer < Rennen < Layout`)**: Renn-Überschreibungen gelten für das geöffnete Layout und Zusatzfenster, sofern das Layout für denselben Slot keine eigene Überschreibung festlegt (in diesem Fall hat das Layout pro Slot Vorrang).
- **Sammelaktionen**: Wählen Sie im Bearbeitungsmodus **Alle auf „Keine“ setzen**, um alle Fahrer-Audio-Slots für das Rennen stummzuschalten, oder **Alle Überschreibungen zurücksetzen**, um alle Überschreibungen zu entfernen.
