# Asset Manager

## Übersicht {: #overview }

Der **Asset Manager** ermöglicht das Hochladen, Organisieren und Verwalten all Ihrer digitalen Rennressourcen, einschließlich Audiodateien, benutzerdefinierten Bildern, Bilderserien und Rotationsschemata in Race Coordinator AI.

Assets sind anpassbare Ressourcen, mit denen das Rennerlebnis personalisiert wird:

- **Sounddateien:** Benutzerdefinierte Audioansagen, Startsignale, Zielhörner und Kommentarausschnitte.
- **Audiosets:** Einheitliche Audio-Ressourcen, deren Einträge (Soundclips oder Text-to-Speech-Ansagen) durch Auslösevariablen wie verbleibende/verstrichene Sekunden, Runden oder den Kraftstoffprozentsatz (`%`) parametrisiert sind.
- **Bilder:** Fahrzeuggrafiken, Fahrer-Avatare, Flaggen, Sponsorenlogos und Hintergrundbilder. RC AI enthält wehende Flaggen und drei zusätzliche Sätze Startlampen (**Neon**, **Panel**, **Dial**). Sie wählen sie pro Rennen im Renneditor im Bereich für Bilder.
- **Bilderserien:** Einheitliche mehrstufige Grafikressourcen (z. B. Kraftstoffanzeigen), deren Einzelbilder von `0%` bis `100%` parametrisiert sind.
- **Benutzerdefinierte Rotationssets:** Benutzerdefinierte Heat-Rotationssets, die nach Fahreranzahl sowie Heat-/Schrittfolgen parametrisiert sind.

---

## Was ist ein Asset-Set? {: #asset-sets }

Ein **Asset-Set** bündelt zusammengehörige Elemente (Audioclips, TTS-Ansagen, Einzelbilder oder Rotationspläne) zu **einer einzigen Ressource**. Jeder Eintrag ist über Laufzeitvariablen **parametrisiert** (Sekunden, Runden, Kraftstoff-`%`, Auslösemodus oder Fahreranzahl). Sie weisen dieses eine Asset-Set in Renn-, Fahrer- oder Layout-Einstellungen zu; im Rennen wählt RC AI automatisch den passenden Klang, das Bild oder den Plan:

*   **Renn-Timer (`Audioset`):**
    *   **Countdown (`Default Countdown`):** Parametrisiert 6 Clips von `5`–`0`s (`Verbleibend`) und spielt beim Herunterzählen nacheinander ab.
    *   **Sekunden übrig (`Default Seconds Left`):** Parametrisiert Marken (`300`–`5`s) als `Verbleibend`/`Verstrichen` für automatische Timer-Ansagen.
*   **Kraftstoff (`Bilderserie` & `Audioset`):**
    *   **Tankanzeige (`Default Fuel Gauge`):** Parametrisiert 11 Bilder (`100%`–`0%`). RC AI berechnet `Kraftstoff / Kapazität × 100` und zeigt `0%` oder das nächstliegende Bild.
    *   **Warnungen (`Default Fuel Level`):** Parametrisiert Ansagen bei `100%` (Voll), `10%` (Niedrig) und `0%` (Leer) über einen Fahrer-Slot.
*   **Rotationssets:** Parametrisiert nach **Fahreranzahl**, sodass ein Set den passenden Plan wählt.

### Orientierung {: #section-menu }

Die linke Spalte enthält von oben nach unten:

- Die Liste **Bibliothek**: **Alle**, **Bilder**, **Bildersets**, **Töne**, **Audio-Sets** und **Benutzerdefinierte Rotationssets**, jeweils mit ihrer Anzahl. Klicken Sie auf einen Eintrag, um nur diesen Typ anzuzeigen. Wie die gespeicherten Listen in den Editoren lässt sie sich auf eine Zeile einklappen.
- Den Speicherverbrauch der aktiven Datenbank, je Asset-Typ.
- Die Upload-Zone und die Schaltflächen **Neue Bilderserie**, **Neues Audio-Set** und **Neues benutzerdefiniertes Rotationsset**.

Die Assets des gewählten Typs erscheinen rechts, unter einem Band mit dem Namen des Typs und der Anzahl seiner Assets.

---

## Assets hinzufügen {: #adding-assets }

Der untere Teil der linken Spalte bietet vier Steuerelemente, um neue Assets einzeln oder im Massenupload zur Bibliothek hinzuzufügen:

1. **Upload-Zone:** Ziehen Sie eine oder mehrere Dateien per Drag & Drop direkt in den gestrichelten Bereich oder klicken Sie darauf, um den Dateibrowser zu öffnen. Sie können mehrere Dateien gleichzeitig hochladen.
   - Unterstützte Bildformate: `.png`, `.jpg`, `.jpeg`, `.svg`, `.gif`, `.webp`.
   - Unterstützte Audioformate: `.wav`, `.mp3`, `.ogg`.
2. **Neuer Bildersatz:** Öffnet den Bildersatz-Editor zum Erstellen einer zusammenhängenden Bilderserie für Animationen und Statusanzeigen wie Kraftstoffanzeigen oder Ampelsequenzen.
3. **Neues Audioset:** Öffnet den Audiosatz-Editor zum Erstellen von mehrstufigen Audiosequenzen für Countdown-Timer, verbleibende Runden oder Kraftstoffwarnungen.
4. **Neues benutzerdefiniertes Rotationsset:** Öffnet den Rotationseditor zur Definition oder zum Import spezieller Spurwechsel- und Heat-Rotationsschemata.

---

## Asset-Bibliothek & Aktionen {: #asset-library }

Die Bibliothek auf der rechten Seite zeigt die in der Datenbank gespeicherten Bild- und Audio-Assets.

Wenn Sie mit der Maus über eine Asset-Karte fahren, werden Schnellaktionen angezeigt:
- **Audio-Wiedergabe:** Klicken Sie auf die Wiedergabetaste bei Audiokarten, um Soundeffekte direkt vorzuhören.
- **Bildvorschau:** Zeigt Vollauflösungsvorschauen von Grafik-Assets und Einzelbilder von Bilderserien an.
- **Direktes Umbenennen:** Klicken Sie auf den Namen oder das Bearbeitungssymbol, um das Asset direkt in der Übersicht umzubenennen.
- **Asset löschen:** Klicken Sie auf das Papierkorbsymbol, um ungenutzte Dateien aus der Datenbank zu entfernen.

Durch Klicken auf Assets können Sie diese auswählen. Bei ausgewählten Assets bietet die obere Werkzeugleiste Aktionen zur Massenbearbeitung und zum Löschen.

---

## Filter & Layout-Optionen {: #filter-tabs }

Der Asset Manager bietet diese Filter- und Ansichtssteuerelemente:

- **Liste Bibliothek (linke Spalte):** Schnelles Filtern nach Ressourcentyp (Ihre Auswahl wird bei jedem Aufruf automatisch gespeichert und wiederhergestellt). Jeder Eintrag zeigt, wie viele Assets dieses Typs Sie haben:
  - **Alle:** Zeigt jedes Asset in der Datenbank an.
  - **Bilder:** Zeigt nur einzelne statische Bilddateien an (`.png`, `.jpg`, `.svg` usw.).
  - **Bildersets:** Zeigt mehrstufige Bilderserien und Tankanzeigen an.
  - **Töne:** Zeigt einzelne Sounddateien an (`.wav`, `.mp3`, `.ogg`).
  - **Audio-Sets:** Zeigt schwellenwertgesteuerte Audiosammlungen an.
  - **Benutzerdefinierte Rotationssets:** Zeigt benutzerdefinierte Rotationsschemata an.
- **Layout-Umschalter (oben in der Bibliothek):** Wechseln Sie zwischen **Listenansicht**, **Kleinen Miniaturansichten**, **Mittleren Miniaturansichten** und **Großen Miniaturansichten**.
- **Nach Namen filtern (oben in der Bibliothek):** Echtzeit-Suchfeld zur sofortigen Eingrenzung der Asset-Liste bei der Eingabe.

---

## Bilderserien & Prozent-Zuordnung {: #image-sets }

Eine **Bilderserie (Image Set)** fasst mehrere Einzelbilder zu einer einzigen Ressource zusammen, bei der jedes Bild über einen **Prozentsatz (`0%`–`100%`)** parametrisiert wird:

*   **Dynamische Auswahl:** Bei Zuweisung an eine dynamische Anzeige wie **Kraftstoffanzeige-Bild** im Renn-Editor oder ein Widget im Layout-Editor ordnet Race Coordinator AI den Live-Rennstatus einem Prozentwert zu (z. B. `Kraftstoffstand / Tankkapazität × 100`) und zeigt bei leerem Tank das `0%`-Bild bzw. sonst das nächstliegende Prozentbild an.
*   **Prozentwerte neu berechnen (`sync`):** Im Bildersatz-Editor können Sie mehrere Bilder per Drag & Drop hinzufügen und nummerierte Dateinamen automatisch von `0%` bis `100%` sortieren und skalieren (oder bei unnummerierten Dateien gleichmäßig verteilen).

---

## Audiosets & Schwellenwerte {: #audio-sets }

Ein **Audioset** ermöglicht es Ihnen, eine Reihe von Tönen oder gesprochenen Phrasen zu konfigurieren, die bei bestimmten numerischen Schwellenwerten ausgelöst werden:

*   **Zeit in Sekunden:** Wird in den Theme-Einstellungen für **Start-Countdown**, **Verbleibende Sekunden**, **Automatischer Start** und **Automatischer Durchlauf** verwendet.
*   **Rundenzahl:** Wird in den Theme-Einstellungen für **Verbleibende Runden** verwendet (z. B. Ansagen bei `10`, `5`, `1` und `0` verbleibenden Runden des Führenden).
*   **Kraftstoff-Prozentsatz (%):** Wird in den Fahrereinstellungen für **Kraftstoffstand-Töne** verwendet (z. B. bei `20%`, `10%`, `0%` leer oder `100%` voll).

### Doppelte Auslöser-Modi: Verbleibend vs. Verstrichen

Jeder Eintrag in einem Audioset kann mit einem **Auslösemodus** konfiguriert werden:

*   **Verbleibend (Countdown):** Wird ausgelöst, wenn sich das Rennen dem Ende oder der Ziellinie nähert.
*   **Verstrichen (Count-up):** Wird ausgelöst, wenn das Rennen ab dem Start voranschreitet.

---

## Verwendung von Assets in Rennen & UI-Layouts

Nach dem Erstellen oder Hochladen stehen Ihre Assets in der gesamten Anwendung zur Verfügung:

- Wählen Sie benutzerdefinierte Soundeffekte im [Renn-Editor](race-editor.de.md#media-audio) für Rundenzeiten, Führungswechsel und Start/Ziel-Signale.
- Weisen Sie Grafiken im [Fahrer-Editor](driver-editor.de.md) für Fahrzeugbilder und Avatare zu.
- Konfigurieren Sie visuelle Widgets und Instrumente im [Layout-Editor](layout-editor.de.md).
- Verknüpfen Sie benutzerdefinierte Rotationssets im [Renn-Editor](race-editor.de.md).
