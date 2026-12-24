# Renntag-Einrichtung

Die **Renntag-Einrichtung** ist die zentrale Startseite für alle Rennveranstaltungen in Race Coordinator 2. Hier stellen Sie das Teilnehmerfeld zusammen, wählen Einzelrennen oder Mehretappen-Events und Meisterschaftssaisons aus, laden gespeicherte Rennen, verwalten Updates oder Serververbindungen und starten offizielle oder Demo-Rennen.

## Übersicht {: #overview }

Die Renntag-Einrichtung gliedert sich in drei Bereiche:

- **Fahrer-Pool (Linker Bereich)**: Aufgeteilt in **Verfügbare Fahrer** (alle Fahrer Ihrer Datenbank, die startbereit sind) und **Teilnehmende Fahrer** (die für das Rennen ausgewählten Fahrer samt ihrer Startreihenfolge).
- **Rennkonfiguration & Steuerung (Rechter Bereich)**: Beinhaltet Schnellstart-Karten für zuletzt gefahrene Rennen, Renn- und Saison-Auswahl, Konfigurationsübersichten und Schaltflächen zum Starten offizieller oder simulierter Rennen.
- **Obere Menüleiste**: Fünf Menüs (Start, Rennvorbereitung, Anpassen, Einstellungen und Hilfe) bieten schnellen Zugriff auf gespeicherte Rennen, alle Editoren und die Programmeinstellungen.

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

- **Renn-Auswahl**: Wählen Sie aus Einzelrennen oder Mehretappen-Events. Klicken Sie in das Feld, um die Liste zu öffnen, und tippen Sie sofort los, um Rennen und Events nach Namen zu filtern. Navigieren Sie mit den Pfeiltasten Auf/Ab, bestätigen Sie mit der Eingabetaste oder schließen Sie die Liste mit Esc. Jedes Format definiert Rotationspläne, Wertungen (Runden oder Zeit) und Rennabschlüsse.
- **Saison-Auswahl**: Verknüpfen Sie das Rennen mit einer Meisterschaftssaison, oder wählen Sie **Keine** für einen Einzellauf.
- **Konfigurations- & Stand-Übersicht**: Zeigt Details zu Wertungsmethode, Kraftstoffoptionen, Hands-Free-Modus, Strecke und Theme bzw. den Meisterschaftsstand.
- **ELO-Wertung**: Ohne ausgewählte Saison zeigt die Karte stattdessen die [ELO-Wertung](elo-rankings.md) aller echten Rennen: Platz, Wertung, Rennen und Siege, mit **PROV** bei einer vorläufigen Wertung. Demo-Rennen zählen nie. Das Kompass-Symbol öffnet den ELO Explorer.
- **Prognosen**: In den Layouts „Schritte“, „Startaufstellung“ und „Karten“ können Sie auf den Tab **Prognosen** wechseln, um Monte-Carlo-Vorstart-Prognosen (voraussichtliche Platzierung, Siegwahrscheinlichkeit, Podiumswahrscheinlichkeit und erwartete Runden oder Zeit) für das gewählte Rennen und Starterfeld anzuzeigen. Genau wie die ELO-Rangliste beim Renntag-Setup verwenden die Prognosen ausschließlich echte Rennverläufe und schließen Demo-Rennen aus.
- **Ausgewähltes Rennen bearbeiten**: Klicken Sie auf das Stift-Symbol, um das Rennen im Renn-Editor anzupassen.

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

Die obere Menüleiste ordnet alles danach, was Sie tun möchten. Der Rennbildschirm verwendet dieselben Namen, sodass Sie sich dort sofort zurechtfinden.

- **Start**: Ein gespeichertes Rennen fortsetzen, die Rennhistorie oder den ELO-Explorer öffnen oder das Programm beenden.
- **Rennvorbereitung**: Alles, was zu einem Rennen gehört: Fahrer, Teams, Slotcars, Strecken, Rennen, Events und Saisons sowie Demo-Rennen einrichten.
- **Anpassen**: Wie Race Coordinator 2 aussieht: der Layout-Editor, der Theme-Editor, UI anpassen und die Asset-Bibliothek.
- **Einstellungen**: Sprache, Server, Datenbanken, Software-Updates, Einstellungen exportieren und Einstellungen importieren (eine Sicherung Ihrer Einstellungen als JSON) sowie die Protokollebenen von Client und Server.
- **Hilfe**: Das Hilfezentrum oder den Über-Dialog öffnen.
