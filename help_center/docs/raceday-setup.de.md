# Renntag-Einrichtung

Die **Renntag-Einrichtung** ist die zentrale Startseite für alle Rennveranstaltungen in Race Coordinator AI. Hier konfigurieren Sie die teilnehmenden Fahrer, wählen Rennformate und Saisons aus, prüfen Heat-Rotationen und starten offizielle oder Demo-Rennen.

## Übersicht {: #overview }

Die Renntag-Einrichtung ist in zwei Hauptbereiche unterteilt:

- **Fahrer-Pool (Linker Bereich)**: Aufgeteilt in **Verfügbare Fahrer** (alle Fahrer Ihrer Datenbank, die startbereit sind) und **Teilnehmende Fahrer** (die für das Rennen ausgewählten Fahrer samt ihrer Startreihenfolge).
- **Rennkonfiguration & Steuerung (Rechter Bereich)**: Beinhaltet Schnellstart-Karten für zuletzt gefahrene Rennen, Renn- und Saison-Auswahl, Konfigurationsübersichten und Schaltflächen zum Starten offizieller oder simulierter Rennen.
- **Obere Menüleiste**: Fünf Menüs (Start, Rennvorbereitung, Anpassen, Einstellungen und Hilfe) bieten schnellen Zugriff auf gespeicherte Rennen, alle Editoren und die Programmeinstellungen.

## Verfügbare Fahrer {: #available-drivers }

Der Bereich **Verfügbare Fahrer** listet alle Fahrer und Teams Ihrer Datenbank auf, die für das Rennen verfügbar sind:

- **Fahrer hinzufügen**: Ziehen Sie einen Fahrer per Drag-and-Drop in die Liste der teilnehmenden Fahrer oder doppelklicken Sie auf seinen Namen, um ihn am Ende der Startliste hinzuzufügen.
- **Suche & Filter**: Nutzen Sie das Suchfeld, um Fahrer in Echtzeit nach Name oder Spitzname zu filtern. Verwenden Sie die Pfeiltasten und drücken Sie Enter zum Hinzufügen.
- **Label-Filter**: Filtern Sie Fahrer anhand farbiger Labels (z. B. "Pro", "Rookie").
- **Fahrer- & Team-Verwaltung**: Klicken Sie auf **Teams** oder **Fahrer**, um den jeweiligen Manager zu öffnen. Sie können auch mit **Cmd/Strg+Klick** auf einen Fahrer oder ein Team klicken (oder bei ausgewähltem Eintrag **Cmd/Strg+E** drücken), um direkt in den Bearbeitungsmodus zu wechseln.
- **Kader-Validierung**: Fahrer im Rennkader können nicht doppelt hinzugefügt werden. Ist ein Team im Rennen, werden dessen Mitglieder aus der Liste der verfügbaren Fahrer ausgeblendet.

## Teilnehmende Fahrer {: #racing-drivers }

Der Bereich **Teilnehmende Fahrer** zeigt die für den aktuellen Lauf ausgewählten Starter an:

- **Startreihenfolge (Seeding)**: Die Reihenfolge in dieser Liste bestimmt die Startplätze der Heat-Rotation. Ziehen Sie Fahrer mit der Maus, um die Startplätze anzupassen.
- **Fahrer entfernen**: Doppelklicken Sie auf einen Fahrer oder ziehen Sie ihn aus der Liste, um ihn aus dem Rennen zu entfernen.
- **Aktionsleiste**:
    - **Gesamtkader anzeigen**: Öffnet die Übersicht aller Fahrer und Teams.
    - **Alle hinzufügen (+)**: Fügt alle verfügbaren Fahrer mit einem Klick hinzu.
    - **Alle entfernen (-)**: Leert die gesamte Rennliste.
    - **Mischen (Shuffle)**: Mischt die Startreihenfolge der Fahrer per Zufall.
    - **Nach Wertung sortieren**: Sortiert die Fahrer nach ihrer ELO-Wertung, die höchste zuerst, sodass der bestbewertete Fahrer den ersten Startplatz bekommt. Fahrer und Teams ohne Wertung kommen in ihrer bisherigen Reihenfolge ans Ende. Es zählen nur echte Rennen, nie Demo-Rennen. Die Schaltfläche ist aus, solange es keine Wertungen und keine zwei Starter gibt.
- **Fahrer durchsuchen**: Suchen Sie in der aktiven Rennliste, entfernen Sie Fahrer mit der Eingabetaste oder bearbeiten Sie einen Eintrag direkt per **Cmd/Strg+Klick** bzw. **Cmd/Strg+E**.
- **Slotcars**: Wenn die [Slotcar-Datenbank](car-editor.md) Autos enthält, zeigt jeder Starter ein Auto-Symbol: Klicken Sie darauf, um sein Auto zu wählen (ein Team fährt ein Auto oder eines pro Fahrer). Die Wahl wird für das nächste Mal gespeichert. Mit **Autos bleiben auf ihrer Spur** wählen Sie stattdessen ein Auto pro Spur. Siehe [Slotcars im Rennen](car-editor.md#car-in-race) und [Autos bleiben auf ihrer Spur](car-editor.md#cars-in-lanes).

## Renn- und Saison-Auswahl {: #race-and-season-selection }

In diesem Bereich legen Sie fest, welcher Wettbewerb ausgetragen werden soll:

- **Renn-Auswahl**: Wählen Sie aus Einzelrennen oder Mehretappen-Events. Klicken Sie in das Feld, um die Liste zu öffnen, und tippen Sie sofort los, um Rennen und Events nach Namen zu filtern. Navigieren Sie mit den Pfeiltasten Auf/Ab, bestätigen Sie mit der Eingabetaste oder schließen Sie die Liste mit Esc. Jedes Format definiert Rotationspläne, Wertungen (Runden oder Zeit) und Rennabschlüsse.
- **Saison-Auswahl**: Verknüpfen Sie das Rennen mit einer Meisterschaftssaison, oder wählen Sie **Keine** für einen Einzellauf.
- **Konfigurations- & Stand-Übersicht**: Zeigt Details zu Wertungsmethode, Kraftstoffoptionen, Hands-Free-Modus, Strecke und Theme bzw. den Meisterschaftsstand.
- **ELO-Wertung**: Ohne ausgewählte Saison zeigt die Karte stattdessen die [ELO-Wertung](elo-rankings.md) aller echten Rennen: Platz, Wertung, Rennen und Siege, mit **PROV** bei einer vorläufigen Wertung. Demo-Rennen zählen nie. Das Kompass-Symbol öffnet den ELO Explorer.
- **Prognosen**: In den Layouts „Schritte“, „Startaufstellung“ und „Karten“ können Sie auf den Tab **Prognosen** wechseln, um Monte-Carlo-Vorstart-Prognosen (voraussichtliche Platzierung, Siegwahrscheinlichkeit, Podiumswahrscheinlichkeit und erwartete Runden oder Zeit) für das gewählte Rennen und Starterfeld anhand historischer Rundenzeiten anzuzeigen. Wenn für eine Strecke noch keine echten Rennen vorliegen, greifen die Prognosen automatisch auf abgeschlossene Demo-Rennen zurück (mit einem **DEMO**-Badge markiert); sobald beide Datensätze existieren, können Sie direkt zwischen Echt und Demo umschalten.
- **Ausgewähltes Rennen bearbeiten**: Klicken Sie auf das Stift-Symbol, um das Rennen im Renn-Editor anzupassen.

## Schnellstart-Rennen {: #quick-start-races }

Über der Rennauswahl zeigen zwei große **Schnellstart-Karten** Ihre zuletzt gefahrenen Rennen an. Ein Klick wählt das Rennen sofort aus.

## Rennen starten {: #starting-a-race }

Sobald Starterfeld und Rennformat bereitstehen, nutzen Sie die Aktionsschaltflächen unten rechts:

- **Rennen starten**: Beginnt das offizielle Rennen mit aktiver Streckenhardware (z. B. Arduino, Phidget, Trakmate).
- **Demo-Rennen**: Startet ein simuliertes Rennen ohne Streckensensoren zum Testen von Audio und Bildschirmlayouts.
- **Rennen beitreten / beenden**: Bei laufendem Rennen können Sie der Sitzung wieder beitreten oder sie beenden.

## Menüleiste {: #menu-bar }

Die obere Menüleiste ordnet alles danach, was Sie tun möchten. Der Rennbildschirm verwendet dieselben Namen, sodass Sie sich dort sofort zurechtfinden.

- **Start**: Ein gespeichertes Rennen fortsetzen, die Rennhistorie oder den ELO-Explorer öffnen oder das Programm beenden.
- **Rennvorbereitung**: Alles, was zu einem Rennen gehört: Fahrer, Teams, Slotcars, Strecken, Rennformate, Events und Saisons sowie Demo-Rennen einrichten.
- **Anpassen**: Wie Race Coordinator aussieht: der Layout-Editor, der Theme-Editor, UI anpassen und die Asset-Bibliothek.
- **Einstellungen**: Sprache, Server, Datenbanken, Software-Updates, Einstellungen exportieren und Einstellungen importieren (eine Sicherung Ihrer Einstellungen als JSON) sowie die Protokollebenen von Client und Server.
- **Hilfe**: Das Hilfezentrum oder den Über-Dialog öffnen.
