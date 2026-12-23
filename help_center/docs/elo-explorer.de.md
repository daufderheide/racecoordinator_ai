# ELO-Ranglisten-Explorer

Der **ELO-Ranglisten-Explorer** ermöglicht es, ELO-Wertungen **außerhalb eines laufenden Rennens** zu analysieren, zu prüfen, zu simulieren und zurückzusetzen. Öffnen Sie ihn über **Renntag-Einrichtung → Start → ELO-Explorer**, das **ELO-Explorer**-Symbol im Live-ELO-Fenster oder direkt aus **Saison-Editor**, **Saisonergebnisse**, **Fahrer-Editor** und **Renn-Editor**.

---

## Bereiche & Filter

Bereich und Filter stehen in der linken Spalte unter **Filter**. Darunter zeigt die Liste **Gewertete Fahrer** jeden gewerteten Fahrer und jedes Team; ein Klick darauf öffnet die **Fahreranalyse**. Die vier Ansichten sind Reiter auf der rechten Seite, und jede zeigt ihre Ergebnisse als Karten, die sich auf- und zuklappen lassen. Mit der Schaltfläche **«** oben in der linken Spalte klappen Sie diese zu einer schmalen Leiste ein; **»** holt sie zurück.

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

## Club-ELO-Sync (Offline-USB & Cloud-Hub) {: #community-rankings }

Standardmäßig arbeitet der ELO-Explorer im **Einzel-PC-Modus**. Rennleiter können über das Sync-Symbol in der Kopfzeile optional **Club-ELO-Sync** aktivieren, um ELO-Ranglisten zwischen mehreren Bahn-PCs zu teilen oder online zu veröffentlichen:

- **Club-Identität**: Gib deinen **Vereinsnamen** (erforderlich) und optional einen **Standort** ein.
- **Fahrer per ID zugeordnet**: Jeder Fahrer hat eine globale ID, die mit dem Sync mitreist. Ein umbenannter Fahrer behält so eine Wertung, und zwei verschiedene Fahrer mit gleichem Namen werden nie versehentlich zusammengelegt. Fahrer werden nie allein über ihren Namen zusammengelegt: Ein Director beantwortet die Frage „Dieselbe Person?“ oder verknüpft sie, indem er die **Club-Sync-ID** des Fahrers im [Fahrer-Editor](driver-editor.de.md#club-sync-id) einfügt.
- **Fragen „Dieselbe Person?“**: Stimmen der Name, der Spitzname oder beides mit einem Fahrer eines anderen PCs überein, fragt der Sync-Dialog, ob es dieselbe Person ist. Klicke **Dieselbe Person** oder **Verschiedene Personen**; die Antwort geht mit dem nächsten Sync oder der nächsten USB-Datei an alle PCs des Clubs. Der Sync-Knopf zeigt, wie viele warten („2 zu prüfen“), und in der Liste **Verknüpfte Fahrer** kannst du ein Paar **trennen**.
- **Renndaten für die Website**: Jedes synchronisierte Rennen enthält auch, wie es gefahren wurde (Zeit oder Runden, Läufe), die Bahn mit ihren Spurlängen, die Werte jedes Fahrers (Runden, beste, durchschnittliche und mittlere Runde, Konstanz, geführte Runden, Runden und beste Runde pro Spur, Punkte, Frühstarts, Reaktionszeit) und das gefahrene Auto (Name, Marke, Klasse, Maßstab, Motor; keine Bilder oder Notizen). Setze das Häkchen bei **Auch jede Rundenzeit auf der Club-Website teilen**, um auch jede Rundenzeit zu senden; standardmäßig ist es aus. Rundenzeiten gibt es nur für die Website: andere PCs laden sie nie herunter.
- **Offline-USB-Paket (`.rcelo.json`)**: Ausstehende Rennen als leichte `.rcelo.json`-Datei exportieren, Pakete anderer Bahnen importieren oder an einem Online-PC an die Cloud weiterleiten.
- **Automatischer Cloud-/GitHub-Hub**: Aktiviere **Cloud Hub**, um abgeschlossene Rennen automatisch auszutauschen, Updates abzurufen und die Rangliste online zu veröffentlichen (mit Spitznamen, exakt wie im ELO-Explorer berechnet):
  - **Offizieller RC AI Hub**: Lasse **Cloud Hub-URL** und **Zugangsschlüssel** am ersten PC leer, um dich automatisch zu registrieren und einen Schlüssel zu erhalten (teile ihn mit weiteren Club-PCs oder öffne deine Seite über **Website öffnen**).
  - **Eigener Hub**: Gib deine eigene Cloudflare-Worker-URL (`cloud/elo-sync-hub/`) und deinen **Zugangsschlüssel** ein, um stattdessen dein eigenes GitHub-Repository zu verwenden.

Unter [Ranglisten-Website](elo-website.md) erfahren Sie, was die Website zeigt, was Ihr Club teilt und wie Sie einen eigenen Hub betreiben.
