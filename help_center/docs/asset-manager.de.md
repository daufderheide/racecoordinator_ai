# Asset Manager

## Übersicht {: #overview }

Der **Asset Manager** ermöglicht das Hochladen, Organisieren und Verwalten all Ihrer digitalen Rennressourcen, einschließlich Audiodateien, benutzerdefinierten Bildern, Bilderserien und Rotationsschemata in Race Coordinator AI.

Assets sind anpassbare Ressourcen, mit denen das Rennerlebnis personalisiert wird:

- **Sounddateien:** Benutzerdefinierte Audioansagen, Startsignale, Zielhörner und Kommentarausschnitte.
- **Audiosets:** Gruppierte Sammlungen von Audiodateien oder Text-to-Speech (TTS)-Ansagen, die bestimmten Schwellenwerten zugeordnet sind (Zeit in Sekunden, verbleibende Runden oder Kraftstoffprozentsatz).
- **Bilder:** Fahrzeuggrafiken, Fahrer-Avatare, Flaggen, Sponsorenlogos und Hintergrundbilder. RC AI enthält wehende Flaggen und drei zusätzliche Sätze Startlampen (**Neon**, **Panel**, **Dial**). Sie wählen sie pro Rennen im Renneditor im Bereich für Bilder.
- **Bilderserien:** Sammlungen aufeinanderfolgender Bilder (z. B. für Kraftstoffanzeigen oder Countdown-Sequenzen).
- **Benutzerdefinierte Rotationssets:** Benutzerdefinierte Heat-Rotationssets für spezielle Rennformate.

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

## Audiosets & Schwellenwerte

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
