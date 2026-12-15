# KI-Assistent

Der integrierte **KI-Assistent** hilft Ihnen, Funktionen von Race Coordinator AI zu verstehen, Einstellungen in der Oberfläche zu finden und vorgeschlagene Konfigurationen vor der Übernahme zu prüfen.

## Assistent öffnen {: #opening }

Klicken Sie auf das **KI-Assistent**-Symbol (`smart_toy`) rechts in der Symbolleiste auf einer beliebigen Konfigurationsseite. Der Assistent erkennt automatisch Ihre aktuelle Seite (z. B. **Renn-Editor** oder **Bahn-Editor**), Ihre aktive Sprache und Ihre installierte App-Version.

## Fragen stellen & Steuerelemente finden {: #asking }

- Stellen Sie Fragen in natürlicher Sprache (z. B. *„Wie funktioniert die Drift-Zeit?“* oder *„Wie richte ich Arduino-Rundensensoren ein?“*).
- Antworten stammen aus dem Online-**Hilfe-Center**, kuratierten Konfigurationsleitfäden und Foren-Zusammenfassungen (mit dem integrierten Hilfe-Center als Offline-Fallback).
- Klicken Sie auf **Zeig mir wo**, um das passende Steuerelement mit der geführten Tour hervorzuheben, oder auf **Empfohlene Seite öffnen**, falls sich die Einstellung in einem anderen Editor befindet.

## Nur-Diff-Prüfmodus (Renn- & Bahn-Editor) {: #diff-review }

Wenn Sie den Assistenten bitten, Einstellungen im **Renn-Editor** oder **Bahn-Editor** zu konfigurieren, schlägt er konkrete Änderungen vor und bietet **Änderungen prüfen** an:

1. Ein Klick auf **Änderungen prüfen** blendet unveränderte Abschnitte aus und zeigt nur die betroffenen Felder mit aktuellem und vorgeschlagenem Wert an.
2. Klicken Sie pro Feld auf **Annehmen** (`check`) oder **Ablehnen** (`close`), oder nutzen Sie **Alle annehmen** / **Alle ablehnen**.
3. Klicken Sie auf **Prüfung abschließen**, um mit den akzeptierten Änderungen in den vollständigen Editor zurückzukehren (inklusive Rückgängig/Wiederholen-Verlauf).

## Anbieter & Offline-Modus {: #providers }

Öffnen Sie die **Assistent-Einstellungen** (`tune`), um Wissens-Updates abzurufen oder zwischen **Community-Relay**, **Nur lokale Hilfe & Vorlagen (Offline)**, eigenem **Google Gemini / Groq Schlüssel** oder **Ollama** zu wechseln.
