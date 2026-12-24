# Datenbankmanager

Der **Datenbankmanager** ermöglicht das Organisieren, Sichern, Wiederherstellen und Wechseln zwischen isolierten SQLite-Datenbanken in Race Coordinator 2. Jede Datenbank enthält eine eigenständige Sammlung von Fahrern, Teams, Strecken, Rennen, Veranstaltungen, Meisterschaften, benutzerdefinierten UI-Layouts und Multimedia-Assets.

---

## Übersicht {: #overview }

Der Datenbankmanager-Bildschirm ist wie die Editoren aufgebaut:

1. **Linke Spalte**: Der Name der ausgewählten Datenbank, die Liste **Gespeicherte Datenbanken** und ein Bereichsmenü. Die Liste zeigt alle Datenbankdateien in Ihrem lokalen Anwendungsverzeichnis; die aktive ist mit **Aktiv** gekennzeichnet. Klicken Sie auf eine Datenbank, um ihre Details rechts anzuzeigen. Ab sieben Datenbanken erscheint ein Filterfeld, und die Liste lässt sich wie das Bereichsmenü auf eine Zeile einklappen.
2. **Karten (rechte Seite)**: Die ausgewählte Datenbank als Karten in der Gruppe **Datenbank**: **Status** (ob sie gerade verwendet wird, und die Umschaltung), **Inhalt** (Anzahl der Fahrer, Teams und mehr) und **Speicher** (Renndatensätze, gespeicherte Rennen und Dateigröße). Jede Karte zeigt in ihrer Kopfzeile eine einzeilige Zusammenfassung; ein Klick auf die Kopfzeile klappt sie auf oder zu.
3. **Manager-Symbolleiste (Oberer Header)**: Bietet Aktionen zum Erstellen, Importieren, Exportieren, Duplizieren, Zurücksetzen oder Löschen von Datenbanken.

Mit der Schaltfläche **«** oben in der linken Spalte klappen Sie diese zu einer schmalen Leiste ein; **»** holt sie zurück.

---

## Datenbankstatistiken {: #database-statistics }

Wenn eine Datenbank aus der Liste ausgewählt wird, zeigen die Karten **Inhalt** und **Speicher** Echtzeitstatistiken und die Festplattenauslastung an:

| Metrik | Beschreibung |
| :--- | :--- |
| **Fahrer** | Gesamtzahl der konfigurierten Fahrerprofile. |
| **Teams** | Gesamtzahl der Rennteams. |
| **Slotcars** | Gesamtzahl der Slotcars. |
| **Strecken** | Gesamtzahl der Streckenkonfigurationen und Hardware-Setups. |
| **Rennen** | Gesamtzahl der konfigurierten Rennformate und Durchgangsrotationen. |
| **Veranstaltungen** | Gesamtzahl der mehrteiligen Veranstaltungen. |
| **Meisterschaften** | Gesamtzahl der Meisterschaften und Punktesysteme. |
| **Assets** | Gesamtzahl der Bilder, Audioclips, Bildersets, Audiosets und Rotationen. |
| **Renndatensätze** | Anzahl der abgeschlossenen Rennergebnisdatensätze und deren Speichergröße (in MB). |
| **Gespeicherte Rennen** | Anzahl der laufenden oder pausierten gespeicherten Rennsitzungen und deren Speichergröße (in MB). |
| **Gesamtgröße** | Die physische Größe der SQLite-Datenbankdatei auf der Festplatte (in MB). |

---

## Datenbanken wechseln {: #switching-databases }

Race Coordinator 2 arbeitet jeweils mit einer aktiven Datenbank. Der Status der ausgewählten Datenbank wird in der Karte **Status** angezeigt:

- <span class="material-icons" style="color: #4ade80; vertical-align: middle;">check_circle</span> **Aktiv**: Die Datenbank, die derzeit vom System für Zeitmessung, Rennbetrieb und Datenspeicherung verwendet wird.
- <span class="material-icons" style="color: #94a3b8; vertical-align: middle;">check_circle_outline</span> **Datenbank verwenden**: Erscheint bei einer Datenbank, die derzeit nicht aktiv ist.

### So wechseln Sie

1. Klicken Sie in der Liste **Gespeicherte Datenbanken** auf eine inaktive Datenbank.
2. Klicken Sie in der Karte **Status** auf **Datenbank verwenden**.
3. Bestätigen Sie den Wechsel im Bestätigungsdialog.

> [!WARNING]
> Durch das Wechseln der Datenbank wird der aktuelle Rennsitzungsstatus sofort zurückgesetzt und alle zwischengespeicherten Assets, Fahrer und Streckenkonfigurationen werden aus der neu aktivierten Datenbank neu geladen.

---

## Datenbank erstellen {: #creating-a-database }

So erstellen Sie eine neue Datenbank:

1. Klicken Sie in der oberen Symbolleiste auf die Schaltfläche **Hinzufügen** (<span class="material-icons" style="vertical-align: middle;">add</span>).
2. Geben Sie im modalen Dialog einen eindeutigen Namen für die neue Datenbank ein.
3. Klicken Sie auf **OK**. Race Coordinator 2 erstellt eine frische SQLite-Datenbank, die mit dem Standardschema und Standard-Assets initialisiert wird.

---

## Datenbank kopieren {: #copying-a-database }

So klonen Sie eine vorhandene Datenbank:

1. Wählen Sie die zu kopierende Datenbank in der Liste **Gespeicherte Datenbanken** aus.
2. Klicken Sie in der Symbolleiste auf die Schaltfläche **Kopieren** (<span class="material-icons" style="vertical-align: middle;">content_copy</span>).
3. Geben Sie einen eindeutigen Namen für das Duplikat ein.
4. Klicken Sie auf **OK**. Alle Fahrer, Strecken, Rennen, Meisterschaften, Assets und Verlaufsdatensätze werden in die neue Datenbankdatei kopiert.

---

## Datenbank löschen {: #deleting-a-database }

So entfernen Sie eine Datenbank dauerhaft:

1. Wählen Sie die zu löschende Datenbank in der Liste **Gespeicherte Datenbanken** aus.
2. Klicken Sie in der Symbolleiste auf die Schaltfläche **Löschen** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">delete</span>).
3. Bestätigen Sie den Löschvorgang im modalen Dialog.

> [!NOTE]
> Die aktuell aktive Datenbank kann nicht gelöscht werden. Um eine aktive Datenbank zu löschen, wechseln Sie zuerst zu einer anderen Datenbank.

---

## Werkseinstellungen & gelöschte Standardrennen wiederherstellen {: #factory-reset }

Wenn Sie die Standardrennen (*Lap Based*, *Fuel Race*, *Practice*), Standardstrecken oder Standardfahrer gelöscht haben, können Sie sie im **Datenbank-Manager** (`Verwalten → Datenbanken`) wiederherstellen:

1. **Aktive Datenbank zurücksetzen**: Wählen Sie die aktive Datenbank aus und klicken Sie in der Symbolleiste auf **Zurücksetzen** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">restart_alt</span>). Nach Bestätigung werden alle benutzerdefinierten Fahrer, Strecken, Rennen und Assets durch die Werkseinstellungen ersetzt (erstellen Sie bei Bedarf vorher ein `.zip`-Backup).
2. **Neue Datenbank mit Werkseinstellungen erstellen**: Klicken Sie in der Symbolleiste auf **Hinzufügen** (`+`), um eine separate Datenbank mit allen Standardrennen und Werkseinstellungen anzulegen, ohne Ihre bestehende Datenbank zu überschreiben.

> [!TIP]
> Wenn Sie nur ein Standard-**Layout** (statt eines Rennens) gelöscht haben, öffnen Sie den **Layout-Editor** (`Verwalten → Layouts`) und klicken Sie auf **Layout hinzufügen** (`+` / Neues Layout erstellen), um ein Standardlayout aus einer Vorlage neu zu erstellen.

---

## Sicherung und Wiederherstellung / Import & Export {: #import-and-export }

### Exportieren (Sicherung)

So erstellen Sie ein tragbares Sicherungsarchiv einer Datenbank:

1. Wählen Sie die zu exportierende Datenbank aus.
2. Klicken Sie in der Symbolleiste auf die Schaltfläche **Exportieren** (<span class="material-icons" style="vertical-align: middle;">file_download</span>).
3. Race Coordinator 2 erstellt ein mit einem Zeitstempel versehenes `.zip`-Archiv, das die SQLite-Datenbankdatei und alle gespeicherten Binär-Assets enthält.

### Importieren (Wiederherstellung)

So importieren Sie ein zuvor exportiertes Datenbankarchiv:

1. Klicken Sie in der Symbolleiste auf die Schaltfläche **Importieren** (<span class="material-icons" style="vertical-align: middle;">file_upload</span>).
2. Wählen Sie ein `.zip`-Archiv von Ihrem Computer aus.
3. Geben Sie einen eindeutigen Namen für die importierte Datenbank ein.
4. Race Coordinator 2 entpackt und registriert die Datenbank in Ihrer lokalen Installation.
