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
2. Klicken Sie in der linken Spalte auf die Schaltfläche **Neues benutzerdefiniertes Rotationsset** (oder wählen Sie in der Liste **Bibliothek** den Eintrag **Benutzerdefinierte Rotationssets** und klicken Sie auf eine vorhandene Karte).
3. Der **Rotations-Editor** wird geöffnet:
   - Ein neues Set ist zunächst leer und zeigt einen kurzen Hinweis mit dem Link **Weitere Informationen zu benutzerdefinierten Rotationssets** zu dieser Seite.
   - Geben Sie oben in der linken Spalte einen eindeutigen **Name der Serie** ein.
   - Wählen Sie direkt darunter Ihre **Strecke**. Sie legt die Spuranzahl für alle Rotationen im Set fest.
4. Klicken Sie auf **+ Rotation**, um Ihre erste Rotation anzulegen (siehe [Rotationen zum Set hinzufügen](#adding-rotations)).

### Orientierung {: #section-menu }

Der Rotations-Editor hat drei Spalten:

- **Links:** **Name der Serie**, **Strecke**, die Liste **Gespeicherte Rotationssets** und die Palette **Fahrer** der geöffneten Rotation.
- **Mitte:** ein Reiter pro Rotation, die Leiste der geöffneten Rotation und ihr **Laufraster**.
- **Rechts:** Live-Prüfungen der geöffneten Rotation: **Spurverteilung**, **Pause zwischen Läufen** und **Feldgrößen**.

Die Liste **Gespeicherte Rotationssets** zeigt alle Ihre Rotationssets. Klicken Sie auf ein Set, um es zu öffnen; bei ungespeicherten Änderungen werden Sie vorher gefragt. Ab mehr als sechs Sets erscheint ein Filterfeld, und die Liste lässt sich auf eine Zeile einklappen.

Mit der Schaltfläche **«** oben in der linken Spalte klappen Sie diese zu einer schmalen Leiste ein, damit das Raster mehr Platz hat; **»** holt sie zurück.

---

## Heats & Spuren gestalten {: #designing-heats }

### Rotationen zum Set hinzufügen {: #adding-rotations }

Jede Rotation hat über dem Raster einen eigenen Reiter, benannt nach ihrer Fahreranzahl (zum Beispiel **6 Fahrer**). Klicken Sie auf einen Reiter, um diese Rotation zu öffnen.

1. Klicken Sie auf **+ Rotation** hinter dem letzten Reiter (oder auf `+` in der Titelleiste). Die neue Rotation erhält die kleinste Fahreranzahl ab der Spuranzahl, die es im Set noch nicht gibt, und einen leeren Lauf.
2. Stellen Sie **Fahrer** in der Leiste unter den Reitern ein. Das ist die maximale Fahrerkapazität der Rotation; die Palette **Fahrer** folgt diesem Wert.
3. Geben Sie optional eine **Beschreibung** ein, um die Rotation zu erkennen (z. B. `EURO D18 G3-666 X>1`, `Sprintformat` oder `Showlauf`). Eine neue Rotation beginnt leer; eine importierte Rotation erhält den Dateinamen.
4. Klicken Sie auf **Als Round Robin füllen**, um die Läufe durch ein Round Robin zu ersetzen: ein Lauf pro Fahrer, und jeder Fahrer rückt pro Lauf eine Spur weiter. Bei mindestens so vielen Fahrern wie Spuren fährt jeder Fahrer jede Spur einmal.

Die Leiste zeigt außerdem die Anzahl der Läufe und enthält die Schaltflächen **+ Lauf**, **Exportieren**, **Spurgleichheit** und **Rotation löschen**.

### Heats hinzufügen und anordnen {: #adding-heats }

Das **Laufraster** hat eine Zeile pro Lauf und eine Spalte pro Spur in der Farbe der Spur. Wenn Fahrer einen Lauf aussetzen, werden sie in einer Zeile **Pausiert** direkt unter den Spuren dieses Laufs angezeigt und können zum Hervorheben angeklickt oder auf eine beliebige Spur gezogen werden.

- **Lauf hinzufügen:** Klicken Sie auf **+ Lauf** in der Rotationsleiste.
- **Laufbezeichnung:** Jede Zeile zeigt **Lauf k**, die Gruppe (und die Stufe, wenn die Rotation Stufen nutzt) sowie `#n`, die ursprüngliche Laufnummer. Die `#n` bleibt beim Verschieben am Lauf; neue Läufe zeigen `#--`.
- **Läufe neu anordnen:** Ziehen Sie eine Zeile am Griff (`drag_indicator`) rechts.
- **Lauf löschen:** Klicken Sie auf den Papierkorb am Ende der Zeile.

### Fahrer Spuren zuweisen {: #assigning-drivers }

Die Palette **Fahrer** in der linken Spalte hat einen Chip für jeden Fahrer der geöffneten Rotation (1 bis N). Das kleine **×k** auf einem Chip ist die Anzahl der Läufe, die dieser Fahrer fährt. Unter den Chips steht die Zeile **Aufstieg** mit den Aufsteiger-Chips (siehe [Pool der Aufsteiger](#step-up-driver-pool)).

- **Ziehen und Ablegen:** Ziehen Sie einen Chip auf eine Spur.
- **Tastatur:** Klicken Sie auf eine Spur und tippen Sie 1–9, um diesen Fahrer einzusetzen, oder `s` und dann eine Nummer für einen Aufsteiger. Nach einer Nummer springt die Auswahl zur nächsten Spur. Entf oder Rücktaste leert die Spur, die Pfeiltasten bewegen die Auswahl und Esc hebt sie auf. Nummern über der Fahreranzahl der Rotation werden ignoriert.
- **Tauschen:** Tippen oder ziehen Sie einen Fahrer ein, der schon in diesem Lauf fährt, tauschen die beiden die Spuren. Ziehen Sie einen Fahrer von einer Spur auf eine andere, um beide zu tauschen, auch zwischen Läufen.
- **Spur leeren:** Doppelklicken Sie auf eine Spur, um sie zu leeren.
- **Fahrer hervorheben:** Klicken Sie auf einen Chip (oder einen Fahrernamen in den Prüfungen rechts), um diesen Fahrer in allen Läufen hervorzuheben. Läufe ohne diesen Fahrer werden abgedunkelt, und Läufe mit einem hervorgehobenen Fahrer zeigen einen farbigen Punkt. Sie können mehrere Fahrer hervorheben, jeden in eigener Farbe; ein erneuter Klick hebt die Hervorhebung auf.

### Gruppenzuweisungen {: #group-assignments }

Jede Laufzeile hat neben dem Ziehgriff ein Zahlenfeld für die **Gruppe**:

- Weisen Sie Läufe unterschiedlichen Gruppennummern zu (z. B. Gruppe 1, Gruppe 2), wenn Sie Gruppenrennen veranstalten.
- Fahrer verschiedener Gruppen fahren unabhängig voneinander, und die Wertungen können in der Rennkonfiguration nach Gruppen getrennt werden.
- Nutzt die Rotation Gruppen oder Stufen, erscheint über dem Raster eine Filterleiste, mit der Sie jeweils eine Gruppe oder Stufe anzeigen.

### Prüfung der Spurgleichheit {: #lane-equality-validation }

Chancengleichheit ist beim Slotracing entscheidend. Race Coordinator AI prüft die Spurverteilung jeder Rotation laufend während der Bearbeitung:

- **Reitersymbol:** Jeder Rotationsreiter zeigt ein grünes Häkchen, wenn jeder Fahrer jede Spur gleich oft fährt, sonst eine orange Warnung.
- **Spurverteilung:** Das Feld oben rechts zeigt, wie oft jeder Fahrer jede Spur fährt. Grün ist ein gleicher Anteil, Orange zu wenig (oft 0), Rot zu viel (2 oder mehr). Über der Tabelle steht, ob jeder Fahrer jede Spur gleich oft fährt oder wie viele Fahrer nicht.
- **Gleichheitsbericht:** Klicken Sie auf **Spurgleichheit** in der Rotationsleiste, um den **Bericht zur Spurgleichheit** zu öffnen. Er nennt Spur für Spur, welche Fahrer sie öfter oder seltener fahren als die anderen.

### Pause zwischen Läufen {: #rest-between-heats }

Das Feld **Pause zwischen Läufen** hat pro Fahrer einen Streifen mit einem Block pro Lauf; die gefüllten Blöcke sind die Läufe, die dieser Fahrer fährt. Die Lücken zeigen, wie lange ein Fahrer wartet, und beim Überfahren eines Streifens sehen Sie die längste Pause. So erkennen Sie schnell, wer direkt hintereinander fährt oder zu lange wartet.

### Feldgrößen {: #field-sizes }

Das Feld **Feldgrößen** zeigt für jede Fahreranzahl, welche Rotation des Sets ein Rennen verwenden würde:

- **exakt:** Das Set hat eine Rotation für genau diese Fahreranzahl.
- **k leer:** Die nächstgrößere Rotation wird verwendet, und ihre k überzähligen Fahrerplätze laufen als leere Spuren.
- **k fahren nicht:** Es gibt nur kleinere Rotationen; die nächstkleinere wird verwendet, und k Fahrer fahren nicht.

Das ist dieselbe Regel wie beim [Algorithmus zur Rotationsauswahl](#rotation-selection-algorithm). Zeilen, die die geöffnete Rotation verwenden, sind hervorgehoben.

### Rotationen sortieren & organisieren {: #sorting-rotations }

- **Rotationen sortieren:** Klicken Sie auf die Schaltfläche **Rotationen nach Fahreranzahl sortieren** (`swap_vert`) in der Titelleiste, um die Rotationsreiter aufsteigend nach Fahreranzahl zu ordnen (z. B. 4 Fahrer, dann 5, dann 6).

---

## Step Up Rennen & Aufstiegsstufen {: #step-up-races }

Race Coordinator AI unterstützt **Step Up Rennen** (auch bekannt als Stufenleiter-, Hauptrennen-Progressions- oder Bump-Up-Rennen) in benutzerdefinierten Rotationssets vollständig. In einem Step Up Format ist das Rennen in aufsteigende Stufen oder Runden unterteilt—wie z. B. **D-Hauptlauf $\rightarrow$ C-Hauptlauf $\rightarrow$ B-Hauptlauf $\rightarrow$ A-Hauptlauf**. Niedriger gesetzte Teilnehmer treten in früheren Stufen an, und die bestplatzierten Fahrer steigen auf ("Step Up"), um in höheren Stufen gegen dort gesetzte Fahrer anzutreten.

### Pool der Aufsteiger {: #step-up-driver-pool }

Die Palette **Fahrer** hat unter den Fahrer-Chips eine Zeile **Aufstieg**:

- **Anzahl der Aufsteiger festlegen:** Das Zahlenfeld in der Zeile **Aufstieg** legt fest, wie viele Aufsteiger-Chips es gibt. Es ist standardmäßig auf die höchste im Rotationsset verwendete Aufsteigernummer eingestellt (oder auf `2`, wenn keine verwendet werden) und lässt sich von 1 bis 99 einstellen.
- **Aufsteiger-Chips:** Aufsteiger zeigen einen Pfeil nach oben (`arrow_upward`) und eine Nummer (`Aufsteiger 1`, `Aufsteiger 2` usw.).
- **Spuren zuweisen:** Ziehen Sie einen Aufsteiger-Chip auf eine Spur in Stufe 2 oder höher, oder klicken Sie auf die Spur und tippen Sie `s` und dann die Nummer. Im Rennen werden diese Plätze mit den Fahrern besetzt, die aus der vorherigen Stufe aufsteigen.

### Aufstiegsgrenzen & Stufen {: #step-up-boundaries }

Der Übergang zwischen den Stufen wird über **Aufstiegsgrenzen** gesteuert:

- **Stufe beenden:** Fahren Sie mit der Maus zwischen zwei Läufe und klicken Sie auf **+ Stufe hier beenden**. Eine violette Zeile erscheint, etwa *„Stufe 1 endet hier · die Besten steigen in Stufe 2 auf“*. Der Lauf darüber ist der letzte Lauf dieser Stufe.
- **Grenze entfernen:** Klicken Sie in der violetten Zeile auf **Entfernen**.
- **Automatische Stufenberechnung:** Jeder Lauf nach einer Grenze in dieser Gruppe rückt in die nächste Stufe (Stufe 1, dann **Stufe 2**, **Stufe 3** usw.). Die Stufe steht in der Bezeichnung jedes Laufs (`Stufe N`), und mit der Filterleiste zeigen Sie jeweils eine Stufe an.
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
- **Einzelne Rotation exportieren:** Klicken Sie auf **Exportieren** in der Rotationsleiste, um nur die geöffnete Rotation zu exportieren.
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
