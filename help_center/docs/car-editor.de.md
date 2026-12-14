# Slotcar-Editor

Der **Slotcar-Editor** führt eine Liste Ihrer Slotcars: was sie sind, in welcher Klasse sie fahren, ihr Maßstab und ihr Setup. Sie öffnen ihn im Race Day Setup über **Verwalten → Slotcars**.

!!! note
    Wählen Sie in Race Day Setup für jeden Fahrer ein Auto und tauschen Sie Autos zwischen den Läufen. Jeder Lauf speichert das Auto so, wie es auf der Strecke war, sodass die Ergebnisse auch nach einer Änderung das richtige Auto behalten.

    Das Abzeichen **Vorschau** neben dem Titel bedeutet, dass diese Funktion noch in Arbeit ist. Sie kann sich noch stark ändern oder sogar wieder entfernt werden, während wir Feedback sammeln. Sagen Sie uns Ihre Meinung auf GitHub oder SlotForum.

## Übersicht

Der Slotcar-Editor funktioniert wie der Team-Editor:

- **Auto-Auswahl**: Die Liste neben dem Seitentitel zeigt alle Ihre Autos, nach Namen sortiert.
- **Nur-Lese-Modus**: Beim Öffnen sehen Sie das gewählte Auto mit gesperrten Feldern.
- **Bearbeitungsmodus**: Klicken Sie auf das **Bearbeiten**-Symbol (Stift), um die Felder freizugeben. Während der Bearbeitung ist die Auto-Auswahl gesperrt.
- **Automatisches Speichern**: Änderungen werden im Hintergrund gespeichert, während Sie sie vornehmen.
- **Änderungen verwerfen**: Verlassen Sie den Editor mit ungespeicherten oder ungültigen Änderungen, werden Sie um Bestätigung gebeten. Verwerfen setzt das Auto auf die zuletzt gespeicherte Version zurück.

### Orientierung {: #section-menu }

Der Name des Autos, die gespeicherten Slotcars und ein Bereichsmenü stehen in der linken Spalte, die Angaben sind Karten auf der rechten Seite, in der Gruppe **Auto**: **Profil**, **Setup**, **Eigene Felder** und **Notizen**.

Jede Karte zeigt in ihrer Kopfzeile eine einzeilige Zusammenfassung; ein Klick auf die Kopfzeile klappt die Karte auf oder zu. Klicken Sie im Menü auf einen Bereich, um ihn zu öffnen und dorthin zu scrollen.

Die Liste **Gespeicherte Slotcars** unter dem Namen zeigt alle Ihre Autos. Klicken Sie auf ein Auto, um es zu öffnen; bei ungespeicherten Änderungen werden Sie vorher gefragt. Ab sieben Autos erscheint ein Filterfeld, und die Liste lässt sich wie das Bereichsmenü auf eine Zeile einklappen.

Mit der Schaltfläche **«** oben in der linken Spalte klappen Sie diese zu einer schmalen Leiste ein, sodass die Karten die volle Breite bekommen; **»** holt sie zurück. Jeder Editor mit Bereichsmenü merkt sich diese Wahl.

## Aktionen der Symbolleiste

- **Zurück**: Zurück zum Race Day Setup.
- **Slotcar hinzufügen (+)**: Legt ein neues Auto an und öffnet es zur Bearbeitung.
- **Duplizieren**: Kopiert das gewählte Auto unter einem neuen, eindeutigen Namen. Praktisch für ein zweites Auto desselben Typs.
- **Bearbeiten / Fertig**: Wechselt zwischen Nur-Lese- und Bearbeitungsmodus.
- **Löschen**: Löscht das gewählte Auto nach Bestätigung.
- **Exportieren**: Speichert Ihre Slotcars in einer ZIP-Datei. Siehe [Slotcars exportieren](#car-export).
- **Importieren**: Fügt Slotcars aus einer Datei hinzu. Siehe [Slotcars importieren](#car-import).
- **Rückgängig / Wiederholen**: Geht durch Ihre letzten Änderungen zurück oder vor.
- **Hilfe (?)**: Startet die geführte Tour.

## Das Auto {: #car-profile }

Der Name steht oben in der linken Spalte; die Karte **Profil** enthält, was das Auto ist:

- **Name**: Pflichtfeld und eindeutig unter Ihren Autos (zum Beispiel „Porsche 911 RSR #92").
- **Bild**: Wählen Sie ein Bild oder laden Sie ein Foto des Autos hoch.
- **Marke / Hersteller**: Zum Beispiel Carrera, Scalextric, Slot.it oder NSR.
- **Klasse**: Die Klasse, in der das Auto fährt, etwa GT3 oder Classic. Beim Tippen werden die Klassen Ihrer anderen Autos vorgeschlagen, damit dieselbe Klasse immer gleich geschrieben wird.
- **Maßstab**: 1:24, 1:32, 1:43, 1:64 (HO), Andere oder Nicht festgelegt.

## Setup {: #car-setup }

Die Karte **Setup** enthält, wie das Auto aufgebaut ist. Jedes Feld ist Freitext, damit Sie es so beschreiben können, wie Ihr Club es tut:

- **Motor**: Zum Beispiel „Slot.it V12/4 21.5k", oder Pancake / Inline bei HO.
- **Magnet**: Typ und Stärke, oder „keiner" für Rennen ohne Magnet.
- **Chassis**, **Übersetzung** (zum Beispiel 9/27) und **Reifen**.
- **Modifiziert**: Ankreuzen, wenn das Auto gegenüber dem Auslieferungszustand verändert ist; bei einem Serienauto leer lassen.

Die Karte **Notizen** enthält alles Weitere zum Auto.

## Eigene Felder {: #car-custom-fields }

In der Karte **Eigene Felder** können Sie eigene Felder hinzufügen, für alles, was Ihr Club erfasst (zum Beispiel Gewicht, Ritzel oder Leitkiel). Klicken Sie im Bearbeitungsmodus auf **Felder verwalten**:

- **Neues Feld**: Name vergeben und Typ wählen: **Text**, **Zahl**, **Ja / nein** oder **Auswahl aus einer Liste** (eine Auswahl pro Zeile).
- **Bearbeiten**: Feld umbenennen oder Auswahlmöglichkeiten ändern. Der Typ kann nach dem Hinzufügen nicht mehr geändert werden.
- **Nach oben / unten**: ändert die Reihenfolge der Felder.
- **Löschen**: entfernt das Feld und seinen Wert bei jedem Auto, nach Bestätigung.

Jedes Auto bekommt dieselben Felder und behält seine eigenen Werte. Ein leer gelassenes Feld bleibt leer.

## Slotcars im Rennen {: #car-in-race }

- **Race Day Setup**: Klicken Sie in der Liste der startenden Fahrer auf das Auto-Symbol einer Zeile, um ein Slotcar zu wählen. Ein Team wählt **Ein Auto für das Team** oder **Ein Auto pro Fahrer**. Ein Auto fährt für einen Fahrer: Ein Auto, das ein anderer schon hat, ist ausgegraut, und eine Zeile zeigt eine Warnung, wenn eine gemerkte Auswahl kollidiert. RC AI merkt sich Ihre Auswahl für das nächste Rennen.
- **Tauschen zwischen den Läufen**: Öffnen Sie am Renntag **Rennleiter → Slotcars…**. Dort steht der nächste Lauf Spur für Spur; wählen Sie ein anderes Auto, und es wird sofort getauscht. Während ein Lauf läuft, sind die Listen gesperrt.
- **Läufe ändern**: Das Auto-Symbol bei einem Fahrer ändert sein Auto für alle Läufe, die noch nicht gefahren sind.
- **Ergebnisse**: Jeder Lauf behält eine Kopie des Autos, wie es gefahren ist. Spätere Änderungen oder das Löschen eines Autos ändern alte Ergebnisse nicht.

Das Auto-Symbol und der Menüpunkt Slotcars… erscheinen erst, wenn es Slotcars in der Datenbank gibt.

## Autos bleiben auf ihrer Spur (IROC) {: #cars-in-lanes }

In einem IROC-Rennen bleiben die Autos das ganze Rennen auf ihrer Spur und die Fahrer wechseln durch die Spuren, so fährt jeder Fahrer jedes Auto.

- **Rennen-Editor**: Haken Sie im Abschnitt **Heats** **Autos bleiben auf ihrer Spur (IROC)** an.
- **Renntag-Setup**: Unter der Liste **Fahrer im Rennen** erscheint ein Feld **Autos je Spur**. Klicken Sie darauf, um das Auto für jede Spur zu wählen. RC AI merkt sich die Autos je Strecke. Die Auto-Symbole bei den Fahrern sind ausgeblendet, denn das Auto gehört zur Spur.
- **Zwischen den Läufen tauschen**: **Rennleiter → Slotcars…** zeigt jede Spur mit ihrem Auto. Ein neues Auto gilt ab dem nächsten Lauf, der noch nicht gefahren ist.
- **Ergebnisse**: Jeder Lauf speichert das Auto jeder Spur, so sehen Sie, welcher Fahrer welches Auto gefahren ist.

## Slotcars in den Ergebnissen {: #cars-in-results }

Die Ergebnisse zeigen das Auto, das jeder Fahrer gefahren ist, so wie es in diesem Lauf war. Wenn Sie ein Auto später ändern, bleiben alte Ergebnisse gleich.

- **Laufergebnisse** und die Ergebnisseite eines Fahrers: Jede Laufkarte zeigt das Auto neben der Spur. Zeigen Sie darauf, um Klasse, Maßstab und Setup zu sehen.
- **Rennergebnisse**: Jeder Fahrer zeigt sein Auto unter seinem Namen. Ist er mehr als ein Auto gefahren (ein IROC-Rennen oder ein Tausch), steht dort, wie viele; zeigen Sie darauf, um die Liste zu sehen.

## Auto-Statistik {: #car-stats }

Die **Auto-Statistik** zeigt, wie Ihre Slotcars in Ihren gespeicherten Rennen abgeschnitten haben. Öffnen Sie sie mit der Diagramm-Schaltfläche oben im Slotcar-Editor; sie startet mit dem Auto, das gerade angezeigt wird. Die Filter stehen in der linken Spalte (die Schaltfläche **«** klappt sie ein), die Ergebnisse sind eine Karte auf der rechten Seite, eine Zeile je Gruppe.

- **Gruppieren nach**: eine Zeile je Auto, Klasse, Setup-Feld (Marke, Maßstab, Motor, Magnet, Chassis, Übersetzung, Reifen), eigenem Feld, Strecke oder Fahrer. Wählen Sie ein Auto und gruppieren Sie nach Strecke oder Fahrer, um zu sehen, wo und mit wem es am schnellsten war.
- **Filter**: Grenzen Sie die Ergebnisse auf ein Auto, eine Klasse, eine Strecke oder einen Fahrer ein.
- **Demo-Rennen**: Haken Sie es an, um die Ergebnisse von Demo-Rennen zu sehen.
- Die Zahlen verwenden das Auto jedes Laufs, wie es gefahren ist; spätere Änderungen am Auto ändern sie nicht. Runden unter der Mindestrundenzeit des Rennens und Runden, die nicht für Rekorde zählen, werden nicht mitgezählt.

## Slotcars exportieren {: #car-export }

Klicken Sie in der Werkzeugleiste auf **Exportieren**, um alle Ihre Slotcars in einer ZIP-Datei zu speichern, als Sicherung oder um sie mit einem anderen Club zu teilen.

- **Format**: Wählen Sie **CSV** oder **Excel** für eine Tabelle oder **JSON** für eine strukturierte Datei.
- **Inhalt**: eine Zeile pro Auto mit allen Angaben: Name, Bild, Marke, Klasse, Maßstab, Setup, Modifiziert (Yes/No) und Notizen.
- **Ihre Felder**: Jedes eigene Feld bekommt eine Spalte mit dem Namen des Feldes.
- **Bilder**: Die Fahrzeugbilder kommen in einen Ordner `images` im ZIP, jedes Bild nur einmal. Die Spalte Picture nennt die Datei.
- **Keine IDs**: Autos und Felder werden über den Namen zugeordnet, daher funktioniert die Datei in jeder Datenbank.

## Slotcars importieren {: #car-import }

Klicken Sie in der Werkzeugleiste auf **Importieren**, um Slotcars aus einer CSV-, Excel- oder JSON-Datei oder aus einem ZIP von **Exportieren** hinzuzufügen. Laden Sie im Dialog eine Vorlage herunter, um mit den richtigen Spalten zu beginnen.

- **Bilder**: Verwenden Sie ein ZIP aus dem Export oder fügen Sie die Bilddateien neben der CSV hinzu. Die Spalte Picture nennt die Datei.
- **Erst eine Vorschau**: Sie sehen jedes Auto, bevor etwas gespeichert wird. Ein Auto mit einem Namen, den Sie schon haben, ist ein Konflikt: **Überspringen**, Ihr Auto **Überschreiben** oder **Automatisch umbenennen**, um es als Kopie zu importieren, etwa "Audi R8 (1)".
- **Überschreiben** ändert nur, was in der Datei steht. Spalten, die die Datei nicht hat, behalten ihren Wert.
- **Maßstab**: so wie im Editor (1:24, 1:32, 1:43, 1:64 (HO) oder Andere) oder als 1/32, HO oder 32. Ein Maßstab, der nicht in der Liste steht, wird als Andere importiert; die Vorschau weist darauf hin.
- **Ihre Felder**: Eine Spalte, die keine Fahrzeugangabe ist, wird eines Ihrer eigenen Felder, gesucht über den Namen. Ein Feld, das Sie noch nicht haben, wird hinzugefügt (aus einem JSON-Export mit seinem Typ, sonst als Text), und ein neuer Auswahlwert wird dem Feld hinzugefügt. Die Vorschau zeigt, was hinzukommt.
