# Fahrer-Editor

Mit dem **Fahrer-Editor** können Sie Fahrerprofile, Spitznamen, Avatare und personalisierte Audioansagen erstellen, anzeigen und anpassen.

## Übersicht

Der Fahrer-Editor vereint die Fahrerauswahl und -bearbeitung in einer zentralen Benutzeroberfläche:

- **Fahrerauswahl**: Dieses Dropdown-Menü in der oberen Kopfzeile neben dem Seitentitel listet alle vorhandenen Fahrer auf und ermöglicht den schnellen Wechsel zwischen Fahrern.
- **Schreibgeschützter Modus**: Standardmäßig zeigt der Editor Fahrerdetails im schreibgeschützten Modus an. Die Formularfelder sind gesperrt, um versehentliche Änderungen zu vermeiden, während Audiowiedergaben weiterhin getestet werden können.
- **Bearbeitungsmodus**: Durch Klicken auf das **Bearbeiten**-Symbol (Stift) in der Symbolleiste werden die Formularfelder zur Bearbeitung freigegeben. Im Bearbeitungsmodus ist die Fahrerauswahl gesperrt, um unbeabsichtigtes Verlassen ungespeicherter Daten zu verhindern.
- **Änderungen speichern**: Durch Klicken auf das Symbol **Bearbeitung beenden** (Häkchen) werden die Änderungen validiert, auf dem Server gespeichert und der Editor kehrt in den schreibgeschützten Modus zurück.
- **Änderungen verwerfen**: Wenn Sie versuchen, den Editor mit ungespeicherten Änderungen zu verlassen, fordert Sie der Bestätigungsdialog auf, das Verwerfen zu bestätigen. Beim Verwerfen werden alle Änderungen auf die zuletzt gespeicherte Version zurückgesetzt.

### Orientierung {: #section-menu }

Der Fahrer-Editor funktioniert wie der [Rennen-Editor](race-editor.de.md): Der Name des Fahrers, die gespeicherten Fahrer und ein Bereichsmenü stehen in der linken Spalte, die Einstellungen sind Karten auf der rechten Seite, in zwei Gruppen:

- **Fahrer:** Profil, Labels und Club-Sync.
- **Sounds:** Persönliche Runden-Sounds, Rennrunden-Sounds, Gesamt-/Streckenrekord-Sounds und Ereignis-Sounds.

Jede Karte zeigt in ihrer Kopfzeile eine einzeilige Zusammenfassung, etwa wie viele ihrer Sounds eingeschaltet sind („3 von 5 an“). Ein Klick auf die Kopfzeile klappt die Karte auf oder zu. Klicken Sie im Menü auf einen Bereich, um ihn zu öffnen und dorthin zu scrollen; das Feld **Bereich suchen** filtert das Menü.

Die Liste **Gespeicherte Fahrer** unter dem Namen zeigt alle Ihre Fahrer. Klicken Sie auf einen Fahrer, um ihn zu öffnen; bei ungespeicherten Änderungen werden Sie vorher gefragt. Ab sieben Fahrern erscheint ein Filterfeld, und die Liste lässt sich wie das Bereichsmenü auf eine Zeile einklappen.

Mit der Schaltfläche **«** oben in der linken Spalte klappen Sie diese zu einer schmalen Leiste ein, sodass die Karten die volle Breite bekommen; **»** holt sie zurück. Jeder Editor mit Bereichsmenü merkt sich diese Wahl.

## Symbolleisten-Aktionen

Die obere Symbolleiste bietet folgende Aktionen:

- **Zurück**: Kehrt zur vorherigen Ansicht oder zur Renntag-Einrichtung zurück.
- **Fahrer hinzufügen (+)**: Erstellt eine neue Fahrervorlage und wechselt in den Bearbeitungsmodus.
- **Fahrer kopieren**: Dupliziert das aktuell ausgewählte Fahrerprofil in eine neue Vorlage.
- **Bearbeiten / Fertig**: Schaltet zwischen schreibgeschütztem Modus und Bearbeitungsmodus um (Tastenkombination: Cmd/Ctrl+E).
- **Fahrer importieren**: Öffnet das Dialogfeld zum Importieren von Fahrerprofilen, Avataren und Audioeinstellungen aus externen Dateien.
- **Fahrer exportieren**: Öffnet das Dialogfeld zum Exportieren von Fahrern und ihren zugehörigen Audio- und Avatardateien in ein herunterladbares ZIP-Archiv im CSV-, Excel- oder JSON-Format.
- **Alle erweitern / reduzieren**: Klappt alle Karten auf einmal auf oder zu.
- **Fahrer löschen**: Löscht das ausgewählte Fahrerprofil nach Bestätigung.
- **Hilfe (?)**: Startet die interaktive Einführungstour für die Bereiche des Editors.

## Fahrerprofil {: #driver-profile }

Der Name des Fahrers steht oben in der linken Spalte; die Karte **Profil** enthält Avatar und Spitzname, die Karte **Labels** die Fahrer-Labels:

- **Avatar**: Wählen Sie ein Bild oder Symbol für den Fahrer aus. Klicken Sie im Bearbeitungsmodus auf den Avatar-Wähler, um eine neue Grafik hochzuladen oder ein vorhandenes Bild auszuwählen.
- **Name**: Der vollständige Name des Fahrers, der auf Ranglisten und Berichten angezeigt wird.
- **Spitzname**: Ein Kurzname oder gesprochener Name für Text-to-Speech (TTS)-Ansagen.
- **Name & Spitzname verknüpfen**: Wenn aktiviert, wird die Eingabe im Namensfeld automatisch in das Spitznamenfeld übernommen.
- **Fahrer-Labels**: Weisen Sie farbcodierte Labels zu (ähnlich wie GitHub-Issue-Labels), um Fahrer in Gruppen zu organisieren (z. B. "Pro", "Rookie" oder "Klasse A"). Fahrer können beliebig vielen Gruppen angehören. Im Bearbeitungsmodus klicken Sie auf **Labels verwalten**, um Labels zu erstellen, zu bearbeiten, umzufärben, zu löschen oder zuzuweisen. Auf dem Renntag-Setup-Bildschirm können Sie verfügbare Teilnehmer nach Label filtern, um Starterfelder schnell zusammenzustellen.

## Club-Sync-ID {: #club-sync-id }

Die Karte **Club-Sync** zeigt die **Club-Sync-ID** des Fahrers. Jeder gespeicherte Fahrer hat eine: eine globale ID, die mit seinen Rennen mitreist, wenn dein Club seine ELO-Wertungen synchronisiert. Jeder PC gibt seinen Fahrern eine eigene ID. Dieselbe Person auf zwei PCs hat also zwei IDs, und Club Sync legt sie nie allein über den Namen zusammen.

- **Kopieren**: kopiert die ID, um sie auf einem anderen PC deines Clubs einzufügen.
- **Fahrer von einem anderen PC verknüpfen** (Directors, mit eingeschaltetem Club Sync): Füge die ID desselben Fahrers vom anderen PC ein und klicke **Prüfen**. RC AI zeigt, zu wem die ID gehört; klicke **Verknüpfen**, damit es ein Fahrer wird. Die Verknüpfung geht mit dem nächsten Sync oder der nächsten USB-Datei an alle PCs des Clubs.
- **Trennen**: trennt einen verknüpften Fahrer wieder.

Die ID ist kein Passwort: Sie steht auch in den synchronisierten Renndateien. Nur ein Director kann Fahrer verknüpfen, und nur für seinen eigenen Club.

## Audioansagen & Sounds {: #audio-callouts-sounds }

Konfigurieren Sie individuelle Soundeffekte oder Text-to-Speech (TTS)-Ansagen für diesen Fahrer. Die Gruppe **Sounds** hat vier Karten; jede Kopfzeile zählt, wie viele ihrer Sounds eingeschaltet sind. Wählen Sie im Bearbeitungsmodus **Alle auf „Keine“ setzen**, um alle Fahrer-Audio-Slots auf einmal stummzuschalten, und nutzen Sie **Rückgängig**, um vorherige Einstellungen in einem Schritt wiederherzustellen:

### Was ist ein voreingestellter Ton (Preset Sound)? {: #preset-sound }

**Voreingestellter Ton (Preset Sound)** spielt **jede beliebige einzelne Audiodatei aus dem Asset Manager** ab – sowohl die mitgelieferten Standard-Presets (z. B. `Beep`, `Driveby`, `Cheer`) **als auch** alle benutzerdefinierten `.wav`-, `.mp3`- oder `.ogg`-Sounddateien, die Sie im Asset Manager hochgeladen oder direkt auf den Audio-Wähler gezogen haben.

### Persönliche Runden-Sounds {: #personal-lap-sounds }

- **Runden-Audio**: Wird beim Beenden einer normalen Runde abgespielt, wenn kein höher priorisierter Rekord vorliegt.
- **Persönliche Bestzeit**: Wird abgespielt, wenn der Fahrer seine schnellste Runde der aktuellen Session fährt.

### Rennrunden-Sounds {: #race-lap-sounds }

- **Rennen-Bestzeit**: Wird abgespielt, wenn der Fahrer die schnellste Runde des aktuellen Rennens fährt.
- **Rennspur-Bestzeit**: Wird abgespielt, wenn der Fahrer die schnellste Runde des Rennens auf seiner Spur erzielt.
- **Lauf-Bestzeit**: Wird abgespielt, wenn der Fahrer die schnellste Runde im aktuellen Lauf fährt.
- **Neuer Rennführender**: Wird abgespielt, wenn dieser Fahrer die Führung im Gesamtrennen übernimmt.
- **Neuer Laufführender**: Wird abgespielt, wenn dieser Fahrer die Führung im aktuellen Lauf übernimmt.

### Gesamt-/Streckenrekord-Sounds {: #overall-best-lap-sounds }

- **Gesamt-Bestzeit**: Wird abgespielt, wenn der Fahrer den allzeitigen Bahnrekord aller bisherigen Rennen bricht.
- **Gesamt-Spurbestzeit**: Wird abgespielt, wenn der Fahrer den allzeitigen Bahnrekord für eine bestimmte Spur bricht.

### Ereignis-Sounds {: #event-sounds }

- **Boxeneinfahrt**: Wird abgespielt, wenn der Fahrer in die Boxengasse einfährt und auftankt.
- **Treibstoff-Warnungen**: Gesprochene Warnungen oder Sounds für Kraftstoffstände (z. B. Warnung, Niedrig, Leer, Voll).
- **Frühstart / Strafe**: Wird abgespielt, wenn ein Frühstart oder eine Strafe festgestellt wird.
- **Drift-Runde**: Wird abgespielt, wenn ein Fahrzeug bei stromloser Bahn innerhalb des Driftzeit-Fensters über die Ziellinie ausrollt.

## Fahrer importieren

Race Coordinator AI unterstützt das stapelweise Importieren von Fahrern aus externen Dateien, einschließlich Massenerstellung, Konfliktbehebung, benutzerdefinierter Audio- und Bildmedien sowie Standardeinstellungen für leere Audioslots.

### Unterstützte Dateiformate

- **CSV (`.csv`)**: Textdateien mit Komma-, Semikolon- oder Tabulatortrennung. Spaltenüberschriften werden flexibel abgeglichen (ohne Berücksichtigung von Groß-/Kleinschreibung, Leerzeichen und Unterstrichen).
- **Excel (`.xlsx`, `.xls`)**: Microsoft Excel-Tabellen. Das erste Tabellenblatt wird anhand der Spaltenüberschriften verarbeitet.
- **JSON (`.json`)**: Ein Array von Fahrerobjekten oder ein Objekt mit einem `"drivers"`-Array.
- **ZIP-Paket (`.zip`)**: Ein ZIP-Archiv, das eine Datendatei (`drivers.csv`, `drivers.xlsx` oder `drivers.json`) zusammen mit referenzierten Audio- (`.wav`, `.mp3`, `.ogg`) und Avatar-Bilddateien (`.png`, `.jpg`, `.jpeg`) enthält.

### Spalten- & Feldzuordnung

Die folgenden Spalten und JSON-Felder werden erkannt:

| Feld | Erkannte Spalten-Aliase | Beschreibung | Standard / Fallback |
| :--- | :--- | :--- | :--- |
| **Name** | `Name`, `Driver`, `Driver Name`, `Full Name` | Vollständiger Fahrername (erforderlich). | Keiner (Zeilenfehler, wenn leer) |
| **Spitzname** | `Nickname`, `Nick`, `Callout`, `Display Name` | Kurzname oder gesprochener Rufname. | Fällt auf **Name** zurück, falls leer. Wird auf Duplikate geprüft. |
| **Avatar** | `Avatar`, `Image`, `Avatar URL`, `Photo` | Relativer Dateiname (z. B. `john.png`), Medienname oder URL. | Keiner |
| **Standard-Audio** | `Default Audio`, `Blank Audio`, `Audio Default` | Anweisung für leere Audioslots: `none` / `muted` oder `system` / `default`. | Aus Dateianweisung oder Modalauswahl |
| **Runden-Audio** | `Lap Audio`, `Lap Sound`, `Lap`, `Lap Callout` | Beim Beenden einer Standardrunde abgespielter Ton. | Gemäß Audiomodus vorgegeben |
| **Persönliche Bestzeit** | `Personal Best Audio`, `PB Audio`, `Personal Best`, `PB` | Beim Aufstellen einer persönlichen Bestzeit abgespielter Ton. | Gemäß Audiomodus vorgegeben |
| **Bahnrekord** | `Track Record Audio`, `Track Record`, `Record Audio` | Ton beim Brechen des Bahnrekords. | Gemäß Audiomodus vorgegeben |
| **Rennführung** | `Race Lead Audio`, `Race Leader`, `Leader Audio` | Ton bei Übernahme der Rennführung. | Gemäß Audiomodus vorgegeben |
| **Mindestrundenzeit** | `Min Lap Time Audio`, `Min Lap`, `Under Min Lap` | Ton bei Unterschreiten der Mindestrundenzeit. | Gemäß Audiomodus vorgegeben |
| **Drift-Runde** | `Drift Lap Audio`, `Drift Audio`, `Drift Sound` | Während einer Driftrunde abgespielter Ton. | Gemäß Audiomodus vorgegeben |
| **Frühstart** | `False Start Audio`, `False Start`, `Penalty Audio` | Ton bei Frühstart oder Strafe. | Gemäß Audiomodus vorgegeben |
| **Boxeneinfahrt** | `Pit In Audio`, `Pit In`, `Pit Stop` | Ton bei Einfahrt in die Boxengasse. | Gemäß Audiomodus vorgegeben |
| **Kraftstoffwarnung** | `Fuel Warning Audio`, `Fuel Warning`, `Low Fuel` | Ton bei niedrigem Kraftstoffstand. | Gemäß Audiomodus vorgegeben |
| **Kraftstoff leer** | `Fuel Out Audio`, `Fuel Out`, `Out of Fuel` | Ton, wenn das Fahrzeug ohne Kraftstoff liegenbleibt. | Gemäß Audiomodus vorgegeben |

### Syntax für Audio-Slots

Audiowerte können in folgenden Formaten angegeben werden:
- **`none`** oder **`off`** / **`mute`**: Slot ist stummgeschaltet (kein Ton).
- **`tts:<text>`** oder **`${nickname} übernimmt die Führung`**: Text-to-Speech-Ansage. Einfache Klammern `{nickname}` und `${driver}` werden unterstützt.
- **`preset:<sound>`**: Wählt eine beliebige Audiodatei aus dem Asset Manager aus – sowohl Standard-Presets als auch eigene hochgeladene Sounds (z. B. `preset:beep`, `preset:driveby`, `preset:cheer`).
- **Dateiname (z. B. `cheer.wav`, `v8_rev.mp3`)**: Verweist auf eine Begleitmediendatei, die mit dem Import hochgeladen oder in einer ZIP-Datei gebündelt wurde.

### Dateianweisungen für leere Audio-Slots

Sie können direkt in der Datei festlegen, wie leere Audio-Slots behandelt werden:
- In CSV: `# default-audio: none` oder `# default-audio: system` in Kommentarkopfzeilen.
- In JSON: `"default_audio": "none"` auf Stammobjektebene.
- In Excel/CSV: Geben Sie eine Spalte `Default Audio` pro Fahrerzeile an.
- In der Benutzeroberfläche: Verwenden Sie das Dropdown-Menü **Leere Audio-Slots** im Import-Modal.

### Medien- & Ressourcen-Auto-Import

Beim Importieren von Fahrern mit benutzerdefinierten Avataren oder Soundeffekten:
1. **Mehrfachauswahl per Drag & Drop**: Ziehen Sie Ihre `.csv`- oder `.xlsx`-Datei zusammen mit beliebigen `.wav`-, `.mp3`-, `.png`- oder `.jpg`-Begleitdateien gleichzeitig in den Upload-Bereich.
2. **ZIP-Paket**: Legen Sie Ihre Datendatei und Mediendateien in ein `.zip`-Archiv und laden Sie das Archiv hoch.
3. **Automatische Registrierung**: Der Server nimmt Medien in den internen Medien-Manager auf, berechnet SHA-256-Deduplizierungs-Hashes und verknüpft die resultierenden Assets automatisch mit den jeweiligen Fahrer-Avataren und Audioslots.

### Konfliktbehebung

Wenn ein Fahrer in der Datei mit einem vorhandenen Fahrernamen oder Spitznamen in der Datenbank übereinstimmt, erkennt die interaktive Vorschautabelle den Konflikt und bietet drei Lösungsstrategien:
- **Automatisch umbenennen**: Benennt den importierten Fahrer um (z. B. `Alice Walker (1)`), sodass vorhandene Profile unverändert bleiben.
- **Vorhandene überschreiben**: Aktualisiert das vorhandene Fahrerprofil mit den neu importierten Attributen, Avataren und Audiokonfigurationen.
- **Überspringen**: Ignoriert die betroffene Zeile beim Import.

Sie können Lösungen zeilenweise festlegen, eine Lösung auf alle Konflikte gleichzeitig anwenden oder Namen und Spitznamen direkt in der Vorschautabelle bearbeiten.

## Fahrer exportieren

Race Coordinator AI ermöglicht das Exportieren Ihrer Fahrer in ein portables ZIP-Paket, das auf jeden anderen Computer mit Race Coordinator AI übertragen oder für die Massenbearbeitung in Tabellenkalkulationen verwendet werden kann.

### Exportformat auswählen

Wenn Sie in der Symbolleiste auf **Fahrer exportieren** klicken, können Sie aus drei Dateiformaten wählen:
- **CSV (`.csv`)**: Kommagetrenntes Format, ideal für Tabellenkalkulationen oder Texteditoren.
- **Excel (`.xlsx`)**: Microsoft Excel-Arbeitsmappenformat mit formatierten Spaltenüberschriften und Datenzeilen.
- **JSON (`.json`)**: Formatiertes JSON-Array mit vollständigen Fahrerprofil- und Audiokonfigurationsobjekten.

### Logische Sortierung & Label-Export

- **Logische Sortierung**: In allen Exportformaten (CSV, Excel und JSON) werden Fahrer logisch nach Namen sortiert, sodass nummerierte Namen natürlich geordnet sind (z. B. steht `Fahrer 9` vor `Fahrer 10`).
- **Eigene Label-Spalten**: Jedes im System vorhandene Fahrer-Label wird in eine eigene Spalte (`Label 1`, `Label 2`, `Label 3` usw.) exportiert, logisch sortiert nach dem Label-Namen. Ist einem Fahrer das Label zugewiesen, enthält die Zelle den Label-Namen; andernfalls bleibt sie leer.
- **JSON-Labels**: Beim JSON-Export enthält jeder Fahrer ein `labels`-Array mit den zugewiesenen Label-Namen sowie einzelne Eigenschaften `label1`, `label2` usw.
- **Automatische Label-Erstellung beim Import**: Beim Importieren von Fahrern aus beliebigen Formaten werden Spalten wie `Label 1..N`, `labels` (kommagetrennte Liste) oder Spalten mit dem Namen eines vorhandenen Labels automatisch erkannt. Nicht in der Datenbank vorhandene Labels werden beim Bestätigen des Imports automatisch angelegt und verknüpft, wobei ihnen zufällige Farben zugewiesen werden, um sie von bestehenden und neu importierten Labels abzuheben.

### Bündelung von Audio- und Mediendateien

- Alle Audiodateien und Avatarbilder (sowohl benutzerdefinierte Medien als auch voreingestellte Standard-Sounds oder Helme), die von den exportierten Fahrern referenziert werden, werden automatisch gesammelt und zusammen mit der Datendatei (`drivers.csv`, `drivers.xlsx` oder `drivers.json`) in das ZIP-Archiv gepackt. Standard-Assets werden mitgebündelt, um das Archiv vollständig unabhängig und portabel zu machen, sodass der Import auch dann reibungslos funktioniert, wenn Standard-Assets auf dem Zielsystem gelöscht oder angepasst wurden.
- **Deduplizierung**: Wenn zwei oder mehr Fahrer denselben Soundeffekt oder dasselbe Avatarbild verwenden, wird die Datei **nur einmal** im ZIP-Archiv gespeichert. Relative Referenzen in der Datendatei verweisen auf den gemeinsamen Dateinamen.
- **Voreinstellungen & TTS erhalten**: Stummgeschaltete Slots und benutzerdefinierte Text-to-Speech-Ansagen (TTS) bleiben in der Exportdatei erhalten.
- **Sofort wieder importierbar**: Das resultierende ZIP-Paket kann direkt per Drag & Drop in das Dialogfeld **Fahrer importieren** auf jedem beliebigen Computer geladen werden.
