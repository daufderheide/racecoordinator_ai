# ELO-Ranglisten-Explorer

Der **ELO-Ranglisten-Explorer** ermöglicht es, ELO-Wertungen **außerhalb eines laufenden Rennens** zu analysieren, zu prüfen, zu simulieren und zurückzusetzen. Öffnen Sie ihn über **Renntag-Einrichtung → Datei → ELO-Explorer**, das **ELO-Explorer**-Symbol im Live-ELO-Fenster oder direkt aus **Saison-Editor**, **Saisonergebnisse**, **Fahrer-Editor** und **Renn-Editor**.

---

## Bereiche & Filter

- **Gesamt**: Lebenslange Rangliste über alle gewerteten Rennen.
- **Pro Rennen**: Eigenständige ELO-Wertung ausschließlich für Läufe eines bestimmten Rennformats.
- **Saison**: ELO-Berechnung strikt für die Rennen einer gespeicherten Meisterschaftssaison.
- **Real / Demo & Aktivität**: Trennt echte Rennen von Demo-Läufen und filtert nach Fahrer/Team, Aktivitätszeitraum (`3`, `6`, `12` Monate) oder Suchbegriff.

---

## Vier Analyseansichten

1. **Rangliste & Grafik**: Sortierbare Gesamttabelle inkl. Höchstwert, Netto-Differenz, CSV-Export und **ELO-Verlaufsgrafik**. Ein Klick auf einen Fahrer öffnet die **Fahreranalyse**, ein Klick im Diagramm das jeweilige Rennen.
2. **Fahreranalyse**: Zeigt Karriere-Höchst-/Tiefstwerte, größten Gewinn/Verlust, Ist- vs. erwartete Duell-Siege, ein fokussiertes Vergleichsdiagramm, ein chronologisches Renn-Ledger sowie die **Kopf-an-Kopf-Bilanz**.
3. **Rennen für Rennen**: Chronologischer Audit aller gewerteten und ausgeschlossenen Läufe (Training, Ausgeschlossen, Vor Reset, <2 Fahrer, Duplikat) inkl. Umschalten von „Für Fahrer-Rangliste verwenden“ und Paarungs-Details.
4. **Was-wäre-wenn-Simulator**: Beliebige Startaufstellungen testen und vorab Gewinnchancen sowie exakte ELO-Einsätze berechnen.

---

## Zerstörungsfreier ELO-Reset & Regeln

- **ELO zurücksetzen** *(Rennleiter)*: Setzt einen Startzeitpunkt für **Gesamt**, ein **Rennformat**, eine **Saison** oder **Demo**, ohne jemals Renndaten, Rundenrekorde oder Statistiken zu löschen. Frühere Verläufe lassen sich jederzeit über **Wiederherstellen** einblenden.
- **ELO-Regeln**: K-Faktor, Startwert, vorläufige Rennen, Team- und Gruppenregeln vorab testen oder als Standard speichern.

---

## Club-ELO-Sync (Offline-USB & Cloud-Hub)

Standardmäßig arbeitet der ELO-Explorer im **Einzel-PC-Modus**. Rennleiter können über das Sync-Symbol in der Kopfzeile optional **Club-ELO-Sync** aktivieren:

- **Automatische `(Name, Spitzname)`-Verknüpfung**: Exakte Übereinstimmungen werden bahnübergreifend automatisch verknüpft; Teilkonflikte werden im Sync-Dialog gemeldet.
- **Offline-USB-Paket (`.rcelo.json`)**: Ausstehende Rennen als leichte `.rcelo.json`-Datei exportieren, Pakete anderer Bahnen importieren oder an einem Online-PC an die Cloud weiterleiten.
- **Automatischer Cloud-/GitHub-Hub**: Club-ID, Bahnname, Schlüssel und Hub-URL konfigurieren, um abgeschlossene Rennen automatisch auszutauschen und Offline-Rennen lokal vorzumerken.

---

## Community-Rangliste {: #community-rankings }

Zeige die Rangliste deines Clubs auf der Website **Race Coordinator AI Driver Rankings**, neben anderen Clubs. Öffne den Sync-Dialog über **Club Sync** und nutze die Karte **RC AI Community-Rangliste** oben:

- Schalte **Unsere Rangliste mit der Community teilen** ein, gib den **Clubnamen** (und gern einen Ort) ein und klicke auf **Speichern**. Der Club registriert sich selbst; kein Konto und keine Einrichtung nötig.
- Die Website zeigt die Wertungen **genau wie der ELO Explorer**: dort wird nichts neu berechnet. Fahrer werden mit ihrem Spitznamen gezeigt.
- Die App sendet die Rangliste beim Start und nach jedem Rennen. **Jetzt senden** sendet sie sofort, und **Website öffnen** öffnet die Seite deines Clubs.
- Schalte es aus, um das Senden zu beenden. Solange die Website noch nicht online ist, zeigt die Karte **Bald verfügbar**.
