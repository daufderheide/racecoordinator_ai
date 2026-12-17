# Renntag-Einrichtung

Die **Renntag-Einrichtung** ist die zentrale Startseite für alle Rennveranstaltungen in Race Coordinator AI. Hier stellen Sie das Teilnehmerfeld zusammen, wählen Einzelrennen oder Mehretappen-Events und Meisterschaftssaisons aus, laden gespeicherte Rennen, verwalten Updates oder Serververbindungen und starten offizielle oder Demo-Rennen.

## Übersicht {: #overview }

Die Renntag-Einrichtung gliedert sich in drei Bereiche:

- **Fahrer-Pool (Linker Bereich)**: Unterteilt in **Verfügbare Fahrer** (alle startbereiten Fahrer und Teams Ihrer Datenbank) und **Teilnehmende Fahrer** (das aktive Teilnehmerfeld in Startreihenfolge).
- **Rennkonfiguration & Steuerung (Rechter Bereich)**: Enthält zwei **Schnellstart-Karten** für zuletzt gefahrene Rennen, durchsuchbare **Renn-/Event-** und **Saison-Auswahl**, Live-Übersichten für Einstellungen, Event-Zeitplan, Saisonstände oder ELO-Wertungen sowie die Startschaltflächen (**Rennen starten**, **Demo-Rennen**, **Duplizieren zum Starten**, **Beitreten / Beenden**).
- **Obere Menüleiste & Titelleiste**: Bietet Zugriff auf alle Menüs (**Datei**, **Verwalten**, **Optionen**, **Hilfe**) sowie in der Titelleiste auf die **Geführte Tour**, den **RC KI-Assistenten**, das **Hilfezentrum** und **Problem melden**.

## Verfügbare Fahrer {: #available-drivers }

Der Bereich **Verfügbare Fahrer** listet alle Fahrer und Teams Ihrer Datenbank auf, die für das Rennen bereitstehen:

- **Fahrer hinzufügen**: Ziehen Sie einen Fahrer oder ein Team per Drag-and-Drop in die Liste **Teilnehmende Fahrer** oder doppelklicken Sie auf den Eintrag.
- **Suche & Tastenkürzel**: Filtern Sie in Echtzeit nach Name oder Spitzname. Nutzen Sie **Pfeil Auf/Ab** zur Auswahl, **Enter** für den markierten Fahrer, **Umschalt+Enter** (oder **Strg+Enter**) für **alle** gefilterten Treffer oder **Esc** zum Zurücksetzen der Suche.
- **Label-Filter**: Filtern Sie über das Mehrfachauswahl-Menü nach farbigen Labels. Bei mehr als einem Label erscheint die Umschalt-Schaltfläche **Alle / Beliebige** (sowie eine Schaltfläche zum Zurücksetzen).
- **Fahrer- & Team-Verwaltung**: Die Pill-Schaltflächen **Teams** und **Fahrer** zeigen die Gesamtanzahl in der Datenbank und öffnen den Team- bzw. Fahrermanager. Per **Cmd/Strg+Klick** (oder **Cmd/Strg+E** bei ausgewähltem Eintrag) springen Sie direkt in den Editor.
- **Kader-Validierung**: Bereits teilnehmende Fahrer können nicht doppelt hinzugefügt werden. Wird ein **Team** hinzugefügt, werden dessen Mitglieder in den verfügbaren Fahrern ausgeblendet (und umgekehrt).

## Teilnehmende Fahrer {: #racing-drivers }

Der Bereich **Teilnehmende Fahrer** zeigt die gewählten Starter in ihrer Startreihenfolge:

- **Startreihenfolge (Seeding)**: Die Reihenfolge von oben nach unten legt das Seeding für die Heat-Rotation fest. Ziehen Sie Einträge innerhalb der Liste per Drag-and-Drop.
- **Fahrer entfernen**: Doppelklicken Sie auf einen Eintrag oder ziehen Sie ihn zurück zu **Verfügbare Fahrer**.
- **Aktionsleiste**:
    - **Gesamtkader anzeigen (`visibility`)**: Zeigt eine Gesamtübersicht des aktiven Teilnehmerfelds.
    - **Alle hinzufügen (`+`)**: Fügt alle derzeit verfügbaren und zulässigen Fahrer/Teams hinzu.
    - **Alle entfernen (`-`)**: Leert die komplette Rennliste.
    - **Mischen (`shuffle`)**: Mischt die Startreihenfolge zufällig.
    - **Nach Wertung sortieren (`leaderboard`)**: Sortiert das Feld nach aktueller **ELO-Wertung** (höchste Wertung zuerst; unbewertete Starter folgen am Ende). Es zählen nur echte Rennen, nie Demo-Rennen; aktiv ab zwei bewerteten Startern.
- **Suche & Label-Filter**: Filtern Sie auch **Teilnehmende Fahrer** nach Name oder Labels (**Alle / Beliebige**). Drücken Sie **Enter** zum Entfernen eines Treffers, **Umschalt+Enter** (oder **Strg+Enter**) zum Entfernen aller Treffer, **Esc** zum Löschen der Suche oder **Cmd/Strg+Klick** / **Cmd/Strg+E** zum Bearbeiten.
- **Slotcars & Fahrzeuge pro Spur**: Enthält die [Slotcar-Datenbank](car-editor.md) Fahrzeuge, erscheint bei jedem Starter ein Auto-Symbol (`directions_car`) zur Fahrzeugwahl (oder pro Teammitglied). Bei aktiviertem **Autos bleiben auf ihrer Spur** erscheint unterhalb der Liste eine Leiste zur Auswahl je eines Fahrzeugs pro Spur. Siehe [Slotcars im Rennen](car-editor.md#car-in-race) und [Autos bleiben auf ihrer Spur](car-editor.md#cars-in-lanes).

## Renn- und Saison-Auswahl {: #race-and-season-selection }

Wählen Sie das Wettbewerbsformat und prüfen Sie die Live-Übersicht rechts:

- **Renn- & Event-Auswahl**: Öffnen Sie das durchsuchbare Menü für Einzelrennen oder Mehretappen-**Events**. Tippen Sie sofort zum Filtern, wählen Sie mit **Auf/Ab** + **Enter** oder schließen Sie mit **Esc**.
- **Event-Zeitplan-Übersicht**: Bei ausgewähltem **Event** erscheinen der **Auto-Advance**-Countdown sowie eine Tabelle aller Etappen (**#**, **Rennname**, **Zielmethode**, **Zielwert**, **Max. Fahrer** / **Unbegrenzt**). Überschreitet das Starterfeld ein Limit, warnt ein Hinweisbanner vor dem Start.
- **Rennübersicht & Bearbeiten**: Zeigt **Laufwertung**, **Gesamtwertung**, **Zielmethode**, **Zielwert**, **Heat-Rotation**, **Kraftstoff-Rennen**, **Hands-Free** (Auto-Start), **Aufwärmzeit**, **Layout** und **Strecke**. Das Stift-Symbol (`edit`) öffnet direkt den Renn-Editor.
- **Kompatibilitäts-Abzeichen & Duplizieren zum Starten**:
    - Die Abzeichen **Schreibgeschützt (`lock`)** oder **Ignorierte Einstellungen (`warning_amber`)** weisen auf nicht unterstützte oder gesperrte Formate hin.
    - Kann ein Rennen nicht gestartet werden, erscheint im Kartenkopf und unten rechts **Duplizieren zum Starten (`content_copy`)**, um eine bearbeitbare Kopie anzulegen.
- **Saison- & ELO-Übersicht**: Verknüpfen Sie optional eine Meisterschafts-**Saison** (mit Live-Tabelle und Bearbeiten-Symbol) oder wählen Sie **Keine** für die Live-[ELO-Wertung](elo-rankings.md) aller echten Rennen (`PROV` = vorläufig) mit Kompass-Taste zum **ELO Explorer**.

## Schnellstart-Rennen {: #quick-start-races }

Über der Rennauswahl zeigen zwei **Schnellstart-Karten** Ihre beiden zuletzt genutzten Rennformate für die Direktauswahl per Klick.

## Rennen starten {: #starting-a-race }

- **Rennen starten**: Beginnt das offizielle Rennen mit Ihrer aktiven Streckenhardware (Arduino, Trackmate, Phidget oder DS).
- **Demo-Rennen**: Simuliert ein Rennen ohne Hardware-Sensoren (konfigurierbar unter **Optionen → Demo-Konfiguration**).
- **Rennen beitreten / beenden**: Läuft bereits ein Rennen auf dem Server, ersetzen **Rennen beitreten** und **Rennen beenden** (mit Sicherheitsabfrage) die Start-Schaltflächen.

## Gespeicherte Rennen, Auto-Speicherung & Verlauf {: #saved-races }

- **Auto-Speicherung (Wiederherstellung)**: Wurde ein laufendes Rennen unerwartet unterbrochen, fragt Race Day Setup beim Start automatisch nach dem Laden des **automatisch gespeicherten Rennens** (wird nach normalem Rennende gelöscht).
- **Rennen laden (`Datei → Rennen laden`)**: Listet gespeicherte Dateien inklusive **Demo**- und **Beschädigt**-Abzeichen auf; unterstützt direktes **Umbenennen** (`edit`), **Löschen** (`delete`) und **Laden**.
- **Rennverlauf (`Datei → Rennverlauf`)**: Öffnet gespeicherte Ergebnisse abgeschlossener Rennen.
- **Einstellungen ex-/importieren (`Datei`)**: Sichert oder lädt Client-Einstellungen als `racecoordinator_settings.json`.

## Updates, Serververbindung & Zugriffssteuerung {: #updates-and-connection }

- **Startbildschirm & Verbindungsverlust**: Zeigt während der Verbindung (oder bei Verbindungsabbruch) Client-/Server-Version, Adresse und die Schaltfläche **Server** an.
- **Server-Einstellungen & Rennleiter-Passwort (`Optionen → Server`)**: Ändern Sie IP/Port oder melden Sie sich mit dem **Rennleiter-Passwort** an, um Editoren und Rennsteuerung bei aktiver Authentifizierung freizuschalten.
- **Software-Updates & Kanäle (`Optionen → Nach Updates suchen`)**: Wechseln Sie zwischen **Alpha**, **Beta** und **Offiziell** bzw. prüfen Sie manuell auf Updates. Bei verfügbaren Updates bietet das Banner **Jetzt installieren**, **Später installieren**, **Version überspringen** sowie Fortschritt, **Wiederholen**, **Abbrechen** und eine Bestätigung bei Kanalwechsel/Downgrade.

## Menüleiste {: #menu-bar }

- **Datei**: **Rennen laden**, **Rennverlauf**, **ELO-Explorer**, **Einstellungen exportieren/importieren**, **Beenden** (`Cmd+Q` / `Alt+F4`).
- **Verwalten**: Manager für **Fahrer**, **Teams**, **Slotcars** (Vorschau), **Rennen**, **Events**, **Saisons**, **Strecken** (mit Warnhinweis bei laufendem Rennen), **Layouts**, **Assets** und **Datenbanken**.
- **Optionen**: **Benutzeroberfläche**, **Server**, **Sprache** (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`), **Updates / Release-Kanal**, **Demo-Konfiguration**.
- **Hilfe**: **Protokollstufen** (**Client**: `DEBUG`/`INFO`/`WARN`/`ERROR`; **Server**: `TRACE`/`DEBUG`/`INFO`/`WARN`/`ERROR`), **RC KI-Assistent**, **Hilfezentrum**, **Fehler melden** und **Über**.
