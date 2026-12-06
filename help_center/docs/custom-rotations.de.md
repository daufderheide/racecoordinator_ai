# Benutzerdefinierte Rotationssets

## Übersicht {: #overview }

Mit dem **Editor für benutzerdefinierte Rotationssets** können Sie maßgeschneiderte Heat-Rotationsschemata für Ihre Rennstrecke entwerfen, bearbeiten und organisieren. Während Race Coordinator AI standardmäßige algorithmische Rotationen wie **Round Robin**, **Europäisches Round Robin**, **Einzellauf** und **Aufstiegsrennen** bereitstellt, bieten benutzerdefinierte Rotationssets Rennleitern die vollständige, spurgenaue manuelle Kontrolle über Fahrerplanung, Heat-Reihenfolge und Spurzuweisungen.

Ein **Asset für ein benutzerdefiniertes Rotationsset** stellt eine Sammlung (oder ein Set) einzelner Rotationskonfigurationen dar, die speziell auf die physische Spuranzahl einer Strecke (z. B. 2, 4, 6 oder 8 Spuren) zugeschnitten sind. Innerhalb eines einzelnen benutzerdefinierten Rotationsset-Assets können Sie mehrere Rotationsmuster definieren, die für unterschiedliche Teilnehmerzahlen optimiert sind.

Benutzerdefinierte Rotationssets sind ideal für:

- **Spezielle Streckenkonfigurationen:** Strecken mit spezifischen Spureigenschaften, Handicap-Setups oder Boxengassen-Anforderungen.
- **Clubformate & Hausregeln:** Traditionelle Club-Rotationspläne, bei denen bestimmte Fahrerpaarungen oder Spurabfolgen strikt eingehalten werden müssen.
- **Feste Stufen- & Stint-Sequenzen:** Spezielle Einladungsrennen, Derbys oder Teamformate, bei denen algorithmische Round-Robin-Sequenzen nicht den Veranstaltungsregeln entsprechen.

---

## Funktionsweise benutzerdefinierter Rotationssets {: #how-custom-rotations-work }

### Maximale Fahrerkapazität pro Rotation {: #maximum-driver-capacity }

Ein benutzerdefiniertes Rotationsset-Asset definiert nicht nur einen einzelnen statischen Ablaufplan, sondern enthält ein **Set von Rotationen**, wobei **jede Rotation eine Rotation für eine maximale Anzahl von Fahrern** (`numDrivers`) festlegt.

Innerhalb jeder Rotation:

- **Virtuelle Fahrer-Startnummern:** Fahrer werden durch Startplatznummern identifiziert: `Fahrer 1`, `Fahrer 2`, ... bis zu `Fahrer N` (wobei `N` die maximale Fahrerkapazität der Rotation ist).
- **Spurzuweisungen:** Für jeden Heat wird jeder physischen Spur eine bestimmte virtuelle Fahrer-Startnummer zugewiesen (z. B. Spur 1: Fahrer 1, Spur 2: Fahrer 2) oder unbesetzt/leer gelassen.
- **Teilnehmer-Setzung:** Wenn ein Rennen beginnt, werden die registrierten Fahrer den Startplätzen 1 bis $M$ gemäß ihrer Startreihenfolge (oder einer zufälligen Qualifikationsreihenfolge) zugewiesen.

Beispielsweise kann ein Asset „4-Spur-Club-Sprint“ Folgendes enthalten:

- Eine **4-Fahrer-Rotation:** Ein Ablaufplan mit 4 Heats, bei dem 4 Fahrer jeweils einmal auf jeder der 4 Spuren fahren.
- Eine **5-Fahrer-Rotation:** Ein Ablaufplan mit 5 Heats, bei dem 5 Fahrer über die 4 Spuren rotieren und in jedem Heat ein Fahrer pausiert.
- Eine **6-Fahrer-Rotation:** Ein Ablaufplan mit 6 Heats, der eine ausgeglichene Fahrzeit gewährleistet.
- Eine **8-Fahrer-Rotation:** Ein Ablaufplan mit 8 Heats für größere Teilnehmerfelder.

---

### Algorithmus zur Rotationsauswahl {: #rotation-selection-algorithm }

Wenn ein Rennen mit einem benutzerdefinierten Rotationsformat startet (oder wenn der Renn-Editor die Live-Heat-Vorschau generiert), bestimmt Race Coordinator AI automatisch, welche Rotation aus dem Set des Assets verwendet werden soll.

Das System zählt die Anzahl der aktiven, teilnehmenden Fahrer (`driverCount`) und wählt die optimale Rotation anhand einer strikten **dreistufigen Priorisierungsstrategie** aus:

#### 1. Stufe 1: Exakte Übereinstimmung {: #selection-tier-1 }
Das System sucht zuerst nach einer Rotation, deren konfigurierte maximale Fahreranzahl (`numDrivers`) **exakt mit der aktiven Fahreranzahl übereinstimmt** (`numDrivers == driverCount`).

- **Ergebnis:** Die exakt passende Rotation wird ausgewählt.
- **Spurzuordnung:** Jeder teilnehmende Fahrer entspricht 1:1 seinem virtuellen Startplatz (Fahrer 1 fährt als Startplatz 1, Fahrer 2 als Startplatz 2 usw.). Es gibt keine leeren Spuren, es sei denn, die Rotation selbst wurde explizit mit unbesetzten Spuren entworfen.

#### 2. Stufe 2: Nächsthöhere Rotation (Kleinste Rotation größer als die Fahreranzahl) {: #selection-tier-2 }
Gibt es keine Rotation mit der exakten Fahreranzahl, sucht das System nach allen Rotationen im Asset, deren Fahrerkapazität **größer als die aktive Fahreranzahl** ist (`numDrivers > driverCount`). Unter diesen wählt es die Rotation mit der **geringsten Differenz** aus:

$$\min(\text{numDrivers} - \text{driverCount})$$

- **Ergebnis:** Die nächsthöhere Rotation wird ausgewählt, um sicherzustellen, dass alle Fahrer antreten können.
- **Behandlung leerer Spuren:** Da weniger Fahrer anwesend sind, als für die Rotation vorgesehen war, wird jeder Spurplatz, der einer virtuellen Startnummer oberhalb der aktiven Fahreranzahl zugewiesen ist (`Startnummer > driverCount`), automatisch als **leere Spur** (`Driver.EMPTY_DRIVER`) behandelt. Diese Spur bleibt in diesem Heat unbesetzt, während alle teilnehmenden Fahrer auf ihren vorgesehenen Plätzen fahren.

#### 3. Stufe 3: Nächstniedrigere Rotation (Größte Rotation kleiner als die Fahreranzahl) {: #selection-tier-3 }
Übersteigt die aktive Fahreranzahl die Maximalkapazität **jeder** im Asset definierten Rotation (wenn beispielsweise 9 Fahrer antreten, die größte Rotation im Asset aber nur 8 Fahrer unterstützt), fällt das System auf die Rotation mit der **größten Kapazität unterhalb der aktiven Fahreranzahl** zurück:

$$\min(\text{driverCount} - \text{numDrivers})$$

- **Ergebnis:** Die nächstniedrigere Rotation wird ausgewählt.
- **Kapazitätsbegrenzung:** Nur Fahrer, deren Startplatz innerhalb der Kapazität der ausgewählten Rotation liegt (Fahrer 1 bis `numDrivers`), werden für Heats eingeteilt. Fahrer mit Startnummern oberhalb von `numDrivers` erhalten keine Heat-Einteilung.

!!! tip "Design-Tipp: Teilnehmerfelder abdecken"
    Um sicherzustellen, dass alle Fahrer ohne unberücksichtigte Teilnehmer oder unerwartete Leer-Spuren antreten können, erstellen Sie innerhalb desselben Assets für jede erwartete Teilnehmerzahl (z. B. 4, 5, 6, 7 und 8 Fahrer) eine eigene Rotation.

---

### Praxisbeispiele zur Auswahl {: #selection-examples }

Angenommen, Ihr Asset definiert drei Rotationen: **4 Fahrer**, **6 Fahrer** und **8 Fahrer**. Die folgende Tabelle zeigt, welche Rotation Race Coordinator AI abhängig von der Teilnehmerzahl auswählt:

| Gemeldete Fahrer | Im Asset vorhanden | Ausgewählte Rotation | Auswahlregel | Verhalten bei Leer-Spuren & Feld |
| :---: | :---: | :---: | :---: | :--- |
| **4 Fahrer** | 4, 6, 8 | **4-Fahrer-Rotation** | **Stufe 1 (Exakte Übereinstimmung)** | Perfekte Passung. Alle Spuren belegt; alle 4 Fahrer fahren. |
| **5 Fahrer** | 4, 6, 8 | **6-Fahrer-Rotation** | **Stufe 2 (Nächsthöhere Rotation)** | Startplatz 6 läuft als leere Spur. Fahrer 1–5 fahren. |
| **6 Fahrer** | 4, 6, 8 | **6-Fahrer-Rotation** | **Stufe 1 (Exakte Übereinstimmung)** | Perfekte Passung. Alle Spuren belegt; alle 6 Fahrer fahren. |
| **7 Fahrer** | 4, 6, 8 | **8-Fahrer-Rotation** | **Stufe 2 (Nächsthöhere Rotation)** | Startplatz 8 läuft als leere Spur. Fahrer 1–7 fahren. |
| **8 Fahrer** | 4, 6, 8 | **8-Fahrer-Rotation** | **Stufe 1 (Exakte Übereinstimmung)** | Perfekte Passung. Alle Spuren belegt; alle 8 Fahrer fahren. |
| **9 Fahrer** | 4, 6, 8 | **8-Fahrer-Rotation** | **Stufe 3 (Nächstniedrigere Rotation)** | Fahrer 1–8 fahren. Fahrer 9 bleibt unberücksichtigt. |

---

## Erstellen eines benutzerdefinierten Rotationssets {: #creating-custom-rotations }

So erstellen Sie ein neues Asset für ein benutzerdefiniertes Rotationsset:

1. Öffnen Sie den **Asset Manager** über das Hauptmenü oder den Einrichtungsbildschirm.
2. Klicken Sie im linken Bereich auf die Schaltfläche **Neues benutzerdefiniertes Rotationsset** (oder filtern Sie nach **Benutzerdefinierte Rotationssets** und klicken Sie auf eine vorhandene Karte).
3. Der **Rotations-Editor** wird geöffnet:
   - Beim Erstellen eines neuen Rotationsset-Assets zeigt der Editor zunächst einen Hinweisbereich im Leerzustand mit Erläuterungen und einem Link **Weitere Informationen zu benutzerdefinierten Rotationssets** zu dieser Dokumentation an.
   - Geben Sie im Konfigurationsbereich einen eindeutigen **Asset-Namen** ein.
   - Wählen Sie Ihre Ziel-**Strecke** aus. Die Streckenauswahl konfiguriert automatisch die Spuranzahl für alle Rotationen im Set.

---

## Heats & Spuren gestalten {: #designing-heats }

### Rotationen zum Set hinzufügen {: #adding-rotations }

1. Klicken Sie in der oberen Symbolleiste auf die Schaltfläche **Rotation hinzufügen** (`+`), um Ihre erste Rotationskarte zu erstellen.
2. Legen Sie im Kopfbereich der Karte das Feld **Anzahl der Fahrer** fest. Dies definiert die maximale Fahrerkapazität für diese spezifische Rotation.
3. Geben Sie optional eine **Beschreibung** (Bezeichnung) in der Kopfzeile ein, um die Rotation zu kennzeichnen (z. B. `EURO D18 G3-666 X>1`, `Sprintformat` oder `Schaurennen`). Beim Erstellen einer neuen Rotation ist dieses Feld leer; beim Importieren einer Datei wird automatisch der Dateiname als Standard übernommen.
4. Die Rotationskarte wird automatisch mit einem ersten Heat befüllt, der Spurplätze für Ihre Strecke enthält.

### Heats hinzufügen und anordnen {: #adding-heats }

- **Heat hinzufügen:** Klicken Sie im Rotationskopf auf das `+`-Symbol, um weitere Heats anzuhängen.
- **Ursprüngliche Heat-Nummer:** Jede Heat-Kartenunterzeile zeigt ein **Ursprünglicher Heat**-Badge mit der anfänglichen Sequenznummer an (`Ursprünglicher Heat: 1`, `Ursprünglicher Heat: 2`). Werden Heats per Drag-and-Drop neu angeordnet oder verschoben, bleibt dieses Badge fixiert, um die ursprüngliche Position nachzuverfolgen. Neu hinzugefügte Heats zeigen `--`.
- **Heats neu anordnen:** Ziehen Sie Heat-Karten per Drag-and-Drop im Raster an die gewünschte Position.
- **Heat löschen:** Klicken Sie auf das Mülleimer-Symbol einer Heat-Karte, um sie zu entfernen.

### Fahrer Spuren zuweisen {: #assigning-drivers }

- **Pool virtueller Fahrer:** Der linke Bereich bietet einen Pool virtueller Fahrer (`Fahrer 1`, `Fahrer 2` usw.). Sie können die Anzahl der Fahrer im Pool anpassen, um beliebig viele Startplätze bereitzustellen.
- **Pool der Aufsteiger:** Direkt unter dem Pool der virtuellen Fahrer angeordnet; stellt dynamische Aufsteiger-Chips für Step Up Rennen bereit (siehe [Step Up Rennen & Aufstiegsstufen](#step-up-races) weiter unten).
- **Fahrer-Hervorhebung:** Klicken Sie auf einen Fahrernamen im Fahrerpool, Aufsteigerpool oder auf einer Heat-Spur, um die visuelle Hervorhebung umzuschalten. Hervorgehobene Fahrer erhalten unverwechselbare Akzentfarben aus einer Palette, pulsierende Punkte und Farbpunkte (Pips) in den Kopfzeilen teilnehmender Heats. Nicht teilnehmende Heats und nicht hervorgehobene Fahrer werden abgedunkelt, um Pausenzeiten und Turnusabstände auf einen Blick zu prüfen. Mehrere Fahrer können gleichzeitig hervorgehoben werden; ein erneuter Klick oder das Leeren der Hervorhebungen setzt die Ansicht zurück.
- **Drag-and-Drop:** Ziehen Sie Fahrerchips aus dem Pool direkt in die Spurplätze einer Heat-Karte.
- **Spurtausch:** Ziehen Sie einen Fahrerchip von einer Spur auf eine andere, um deren Zuweisungen zu tauschen.
- **Spur leeren:** Doppelklicken Sie auf einen zugewiesenen Fahrer in einer Heat-Spur, um diesen Platz sofort zu leeren. Alternativ können Sie einen Fahrer aus einer Spur herausziehen, um sie unbesetzt zu lassen.

### Gruppenzuweisungen {: #group-assignments }

Jede Heat-Karte enthält ein Eingabefeld für die **Gruppe**:

- Weisen Sie Heats unterschiedlichen Gruppennummern zu (z. B. Gruppe 1, Gruppe 2), wenn Sie mehrstufige oder Gruppenrennen veranstalten.
- Fahrer verschiedener Gruppen fahren unabhängig voneinander, und die Wertungen können in der Rennkonfiguration nach Gruppen getrennt werden.

### Prüfung der Spurgleichheit {: #lane-equality-validation }

Chancengleichheit ist beim Slotracing entscheidend. Race Coordinator AI prüft kontinuierlich die Spurverteilung jeder Rotation:

- **Häkchen-Badge (Grün):** Zeigt an, dass jeder Fahrer in der Rotation gleich oft auf jeder Spur antritt.
- **Warn-Badge (Orange):** Zeigt an, dass die Spurzuweisungen ungleichmäßig sind (z. B. fährt Fahrer 1 zweimal auf Spur 1, aber nie auf Spur 4).
- **Gleichheitsbericht:** Klicken Sie auf das Gleichheits-Badge, um den detaillierten **Spurgleichheitsbericht** zu öffnen. Er zeigt eine Matrix mit der genauen Anzahl der Starts jedes Fahrers auf jeder Spur.

### Rotationen sortieren & organisieren {: #sorting-rotations }

- **Rotationen sortieren:** Klicken Sie in der Titelleiste auf die Schaltfläche **Rotationen sortieren** (`swap_vert`), um alle Rotationskarten automatisch aufsteigend nach ihrer maximalen Fahreranzahl zu sortieren.
- **Alle erweitern / minimieren:** Beim Öffnen eines bestehenden benutzerdefinierten Rotationssets sind alle Rotationskarten zunächst eingeklappt, sodass Sie den Inhalt des Sets leicht überblicken können. Klicken Sie auf eine Rotationskopfzeile, um sie einzeln umzuschalten, oder klicken Sie in der Symbolleiste auf **Alle erweitern / minimieren** (`unfold_more` / `unfold_less`, Tastenkürzel `X`), um alle Rotationen gleichzeitig zu öffnen oder zu schließen.

---

## Step Up Rennen & Aufstiegsstufen {: #step-up-races }

Race Coordinator AI unterstützt **Step Up Rennen** (auch bekannt als Stufenleiter-, Hauptrennen-Progressions- oder Bump-Up-Rennen) in benutzerdefinierten Rotationssets vollständig. In einem Step Up Format ist das Rennen in aufsteigende Stufen oder Runden unterteilt—wie z. B. **D-Hauptlauf $\rightarrow$ C-Hauptlauf $\rightarrow$ B-Hauptlauf $\rightarrow$ A-Hauptlauf**. Niedriger gesetzte Teilnehmer treten in früheren Stufen an, und die bestplatzierten Fahrer steigen auf ("Step Up"), um in höheren Stufen gegen dort gesetzte Fahrer anzutreten.

### Pool der Aufsteiger {: #step-up-driver-pool }

Die linke Seitenleiste enthält einen dedizierten Pool für **Aufsteiger**, der sich direkt unter der Liste der virtuellen Fahrer befindet:

- **Aufsteigeranzahl konfigurieren:** Geben Sie die gewünschte Anzahl an Aufsteigerplätzen im Eingabefeld **Anzahl der Fahrer** ein. Standardmäßig ist dieser Wert auf die Anzahl der Bahnspuren minus eins initialisiert ($\text{numLanes} - 1$), kann jedoch flexibel von 1 bis 99 eingestellt werden.
- **Aufsteiger-Chips:** Virtuelle Aufsteiger werden durch ein Pfeil-nach-oben-Symbol (`arrow_upward`) und nummerierte Bezeichnungen gekennzeichnet (`Aufsteiger 1`, `Aufsteiger 2` usw.).
- **Spuren zuweisen:** Ziehen Sie Aufsteiger-Chips per Drag-and-Drop in die Spurplätze von Heats ab Stufe 2. Während des Rennens werden diese Platzhalter automatisch mit den aufsteigenden Fahrern der vorherigen Stufe besetzt.

### Aufstiegsgrenzen & Stufen {: #step-up-boundaries }

Der Übergang zwischen den Stufen wird über **Aufstiegsgrenzen** gesteuert:

- **Grenzen umschalten:** Jeder Heat-Kopf verfügt über eine Schaltfläche **Aufstiegsgrenze**. Klicken Sie darauf, um den Heat als entscheidenden Abschluss-Heat dieser Stufe festzulegen.
- **Visuelle Kennzeichnung:** Grenz-Heats werden durch ein aktives Aufstiegsgrenzen-Badge und eine hervorgehobene Umrandung deutlich sichtbar markiert.
- **Automatische Stufenberechnung:** Das Markieren eines Heats als Grenze schaltet alle nachfolgenden Heats dieser Gruppe automatisch auf die nächste Stufe weiter (z. B. wechseln Heats von Stufe 1 zu **Stufe 2**, dann **Stufe 3** usw.). Die aktuelle Stufe wird im Titel-Badge des Heats angezeigt (`- Stufe N`).
- **Dynamischer Aufstieg am Renntag:** Sobald der festgelegte Grenz-Heat am Renntag beendet ist, berechnet die Renn-Engine den Zwischenstand dieser Stufe und befördert die Bestplatzierten unmittelbar auf die Startplätze `Aufsteiger 1`, `Aufsteiger 2` usw. der nächsten Stufe.

### Variable Aufsteiger pro Stufe {: #variable-step-ups }

Während standardmäßige algoritmische Step Up Rennen eine einheitliche Aufsteigerzahl über alle Runden vorgeben (z. B. steigen immer genau 2 Fahrer auf), ermöglichen benutzerdefinierte Rotationssets **variable Aufsteiger pro Stufe**:

- **Individuelle Aufstiegsschemata:** Sie können für jede Stufe eine unterschiedliche Anzahl aufsteigender Fahrer festlegen. Zum Beispiel:
  - **Stufe 1 (D-Lauf):** Die besten 2 Fahrer steigen in Stufe 2 auf (`Aufsteiger 1` und `Aufsteiger 2`).
  - **Stufe 2 (C-Lauf):** Die besten 3 Fahrer steigen in Stufe 3 auf (`Aufsteiger 1`, `Aufsteiger 2` und `Aufsteiger 3`).
  - **Stufe 3 (B-Lauf):** Nur der beste 1 Fahrer steigt in das A-Finale auf (`Aufsteiger 1`).
- Die Renn-Engine ermittelt anhand der platzierten Aufsteiger-Chips in jeder Stufe exakt, wie viele Fahrer befördert werden müssen.

### Aufstiegsregeln & Validierung {: #step-up-validation }

Der Editor erzwingt wichtige Regeln zur Gewährleistung eines korrekten Rennablaufs:

- **Keine Aufsteiger in Stufe 1:** Stufe 1 ist die Einstiegsrunde, in der alle Teilnehmer regulär gesetzte Fahrer sein müssen. Das Zuweisen eines Aufsteigers in Stufe 1 ist ungültig, da keine vorherige Runde existiert. Der Editor zeigt ein Warnsymbol (`warning`) mit dem Hinweis *"Stufe 1 darf keine Aufsteiger enthalten."*, und das Speichern ungültiger Stufe-1-Zuweisungen wird serverseitig abgewiesen.
- **Unabhängige Gruppen:** Werden mehrere Gruppen verwendet (z. B. Gruppe 1 und Gruppe 2), laufen Stufenleitern und Aufstiege innerhalb jeder Gruppe vollkommen unabhängig voneinander ab.
- **Ablaufschutz:** Step Up Rennen erfordern eine strikt aufeinanderfolgende Durchführung der Heats, damit aufsteigende Fahrer feststehen, bevor die nächste Stufe startet. Optionen wie **Heat-Durchläufe** ($> 1$) und **Heats umkehren** werden für Step Up Rennen automatisch deaktiviert, um die Rangfolge nicht zu verfälschen.

---

## Rotationen importieren & exportieren {: #importing-exporting }

Sie können Rotationen zwischen Systemen teilen oder archivieren:

- **Gesamtes Asset exportieren:** Klicken Sie in der oberen Symbolleiste auf **Exportieren**, um das gesamte Asset als `.json`-Datei herunterzuladen.
- **Einzelne Rotation exportieren:** Klicken Sie auf das Export-Symbol (`upload`) einer einzelnen Rotationskarte, um nur diese Fahreranzahl-Konfiguration zu exportieren.
- **Rotationen importieren:** Klicken Sie auf **Importieren**, um `.json`-Rotationsdateien oder ältere Race Coordinator-Dateien (`.txt` im RC1-Format) in Ihr Asset zu laden. Die Beschreibung der Rotation übernimmt automatisch den importierten Dateinamen als Standard.

---

## Benutzerdefinierte Rotationssets in Rennen verwenden {: #using-in-races }

Sobald Ihr Asset gespeichert ist:

1. Öffnen Sie den [Renn-Editor](race-editor.md).
2. Stellen Sie im Abschnitt **Renn-Setup** das **Heat-Rotationsformat** auf **Benutzerdefiniertes Rotationsset**.
3. Wählen Sie Ihr benutzerdefiniertes Rotationsset-Asset aus dem Dropdown-Menü **Benutzerdefiniertes Rotationsset** aus.
4. Passen Sie die Renneinstellungen wie gewünscht an:
   - **Heat-Durchläufe:** Wiederholt die gesamte benutzerdefinierte Sequenz $N$-mal (deaktiviert bei Step Up Rennen).
   - **Heats umkehren:** Kehrt die Heat-Reihenfolge um (deaktiviert bei Step Up Rennen).
5. **Step Up Integration:** Enthält Ihr benutzerdefiniertes Rotationsset Aufstiegsgrenzen und Aufsteiger, verwaltet Race Coordinator AI den Aufstieg der Fahrer während des Rennens vollautomatisch. In der **Live-Heat-Vorschau** zeigen Anfangsstufen die gesetzten Fahrer, während höhere Stufen Aufsteiger-Platzhalter aufweisen, die sich am Renntag dynamisch füllen.
6. Nutzen Sie den Schieberegler für die **Fahreranzahl-Vorschau** und prüfen Sie die **Live-Heat-Vorschau**, um die Heateinteilung vor dem Renntag zu verifizieren.
