# Ranglisten-Website

Die **Ranglisten-Website** zeigt die ELO-Ranglisten aller Clubs, die sie teilen, mit Diagrammen, Rekorden und Rennergebnissen: [daufderheide.github.io/racecoordinator_elo_data](https://daufderheide.github.io/racecoordinator_elo_data/). Jeder Club bekommt eine eigene Seite, und **All drivers** listet die Fahrer aller Clubs gemeinsam auf.

## Ihren Club auf die Website bringen {: #join }

Ihr Club erscheint auf der Website, sobald er seine Ranglisten mit **Club-Sync** teilt:

1. Öffnen Sie den **ELO-Explorer** und klicken Sie auf das Sync-Symbol in der Symbolleiste.
2. Schalten Sie **Club-ELO-Synchronisierung aktivieren** und **Cloud-Hub aktivieren** ein.
3. Füllen Sie **Vereinsname** und, wenn Sie möchten, **Standort** aus. Lassen Sie **Cloud-Hub-URL** und **Zugangsschlüssel** leer.
4. Klicken Sie auf **Sync-Einstellungen speichern**. Die App registriert Ihren Club beim offiziellen Hub und zeigt den **Zugangsschlüssel** Ihres Clubs. Klicken Sie auf **Website öffnen**, um die Seite Ihres Clubs zu sehen.

Um einen weiteren PC desselben Clubs hinzuzufügen, geben Sie dort diesen **Zugangsschlüssel** ein (mit leerer **Cloud-Hub-URL**). Danach sendet jeder PC seine Rennen nach jedem Rennen, beim Start und mit **Jetzt synchronisieren**. Die Website aktualisiert sich wenige Minuten später.

Alle Einstellungen, auch die USB-Datei für einen PC ohne Internet, finden Sie unter [Club-ELO-Sync](elo-explorer.md#community-rankings).

## Was die Website zeigt {: #whats-on-it }

- **Clubs**: eine Karte pro Club mit der Zahl seiner Fahrer und Rennen und seiner schnellsten Runde.
- **Die Seite eines Clubs**: die Rangliste mit Wertung, Form und Trend jedes Fahrers, Diagramme zum Verlauf der Wertungen, die größten Auf- und Absteiger, Renntage, Bahnrekorde pro Spur, die meistgefahrenen Autos, die konstantesten Fahrer, Runden, Führungsrunden und Reaktionszeiten sowie die neuesten Rennergebnisse.
- **Die Seite eines Fahrers**: seine Wertung im Zeitverlauf, seine Rennen, besten Runden und die Autos, die er gefahren ist.
- **Die Seite eines Rennens**: die Ergebnisse und ein Rundendiagramm, wenn der Club Rundenzeiten teilt. Das Rundendiagramm lässt den stehenden Start und Unfallrunden weg und zeigt so das echte Tempo.
- **All drivers**: die Fahrer aller Clubs in einer Liste.

Die Wertungen sind **genau die, die der ELO-Explorer** auf Ihrem PC zeigt: Die Website berechnet sie nie neu.

## Was Ihr Club teilt {: #what-is-shared }

- **Fahrer per Spitzname**, mit Wertung, Rennen, Siegen, Podestplätzen und Wertungsverlauf. Nur echte Rennen zählen; Demo-Rennen werden nie gesendet.
- **Renndaten** zu jedem Rennen: wie es gefahren wurde, die Bahn und ihre Spuren, die Runden jedes Fahrers, beste und durchschnittliche Runde, Konstanz, Führungsrunden, Punkte, Frühstarts und Reaktionszeit sowie das gefahrene Auto (Name, Marke, Klasse, Maßstab und Motor; keine Bilder oder Notizen).
- **Rundenzeiten** nur, wenn Sie in Club-Sync **Auch jede Rundenzeit auf der Club-Website teilen** ankreuzen. Standardmäßig ist es aus.

## Derselbe Fahrer auf mehreren PCs {: #same-driver }

Jeder PC gibt seinen eigenen Fahrern eine eigene **Club-Sync-ID**, daher beginnt dieselbe Person, die auf zwei PCs eingetragen ist, als zwei Fahrer. Club Sync legt sie nie über den Namen zusammen. Stimmen die Namen überein, fragt Club Sync „Dieselbe Person?“; Sie können sie auch selbst verknüpfen, indem Sie die ID des anderen PCs im [Fahrer-Editor](driver-editor.md#club-sync-id) einfügen. Nach der Verknüpfung zeigt die Website sie als einen Fahrer.

## Einen Club von der Website nehmen {: #remove }

Der offizielle Hub wird vom Race-Coordinator-AI-Team betrieben. Um Ihren Club von der Website zu nehmen, schalten Sie **Cloud-Hub aktivieren** aus und fragen Sie auf der [GitHub-Seite von Race Coordinator AI](https://github.com/daufderheide/racecoordinator_ai/issues) nach.

## Ihr eigener Hub {: #own-hub }

Ein Club oder eine Gruppe von Clubs kann auch kostenlos einen eigenen Hub betreiben, mit einem **GitHub**-Repository und einem **Cloudflare Worker**. Eine Person richtet ihn einmal ein; die Bahn-PCs brauchen nur die Adresse des Hubs und einen Schlüssel.

1. **Daten-Repository**: Erstellen Sie ein GitHub-Repository und kopieren Sie den Inhalt des Ordners `cloud/elo-sync-hub/github-repo-template/` hinein. Machen Sie es **öffentlich** und stellen Sie **Settings → Pages → Source** auf **GitHub Actions**, wenn Sie eine eigene Ranglisten-Website möchten.
2. **Zugriffstoken**: Erstellen Sie ein Fine-grained-Token von GitHub mit **Contents: Read and write** nur für dieses Repository.
3. **Worker**: Erstellen Sie im Cloudflare-Dashboard einen Worker, fügen Sie `cloud/elo-sync-hub/worker/index.js` ein und stellen Sie ihn bereit. Fügen Sie die Variablen `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_TOKEN` (Secret) und `CLUB_KEYS_JSON` (Secret: die Clubs und ihre Zugangsschlüssel) hinzu.
4. **Bahn-PCs**: Geben Sie in Club-Sync die Adresse des Workers als **Cloud-Hub-URL** und den Schlüssel Ihres Clubs aus `CLUB_KEYS_JSON` als **Zugangsschlüssel** ein.

Alle Schritte stehen in der [README des Hubs auf GitHub](https://github.com/daufderheide/racecoordinator_ai/tree/develop/cloud/elo-sync-hub#readme).
