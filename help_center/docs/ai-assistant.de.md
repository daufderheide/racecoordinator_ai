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

## Anbieter, Tageskontingent & kostenlose Optionen {: #providers }

Öffnen Sie die **Assistent-Einstellungen** (`tune`), um Wissens-Updates abzurufen oder festzulegen, wie der Assistent Antworten erzeugt:

### Community-Relay & Tageskontingent {: #quota }

- **Standard ohne Einrichtung (`HYBRID`):** Nutzt das gemeinsame kostenlose Cloudflare-Workers-AI-Relay (`@cf/meta/llama-3.1-8b-instruct-fast`) mit automatischem lokalem Fallback.
- **Tageslimit:** Damit der Dienst für alle kostenlos bleibt, gilt pro Installation ein Tageskontingent (standardmäßig **25 KI-Anfragen pro Tag**, anonym über die Installations-ID gezählt; Rücksetzung täglich um **00:00 UTC**).
- **Automatischer lokaler Fallback:** Ist das Tageskontingent erschöpft oder keine Internetverbindung vorhanden, wechselt der Assistent automatisch in den **LOCAL**-Modus – Hilfe-Suche, **Zeig mir wo**, Artikellinks und Vorlagen bleiben unbegrenzt nutzbar.

## Antworten bewerten & Probleme melden {: #feedback }

Jede Antwort des Assistenten bietet rechts oben dezente Schaltflächen für **Hilfreich** (`thumb_up`) und **Nicht hilfreich** (`thumb_down`):

- Ein Klick auf **Hilfreich** erfasst anonymes Qualitäts-Feedback.
- Ein Klick auf **Nicht hilfreich** öffnet den Dialog **Problem melden** bereits vollständig vorausgefüllt mit Ihrer Frage, der erhaltenen Antwort, den Seiten-/Wissensdatenbank-Details, den vorgeschlagenen Aktionen und einem bereinigten Zustands-Schnappschuss – sodass Sie mit einem Klick einen vollständigen reproduzierbaren GitHub-Fehlerbericht senden können.

### Nur lokale Hilfe & Vorlagen (Offline) {: #local-only }

- **100 % offline (`LOCAL_ONLY`):** Verwendet ausschließlich Ihre lokale Wissensdatenbank, Konfigurationsvorlagen und **Zeig mir wo**-Markierungen ohne Netzwerk-KI-Aufrufe.

### Google Gemini (kostenloser API-Schlüssel) {: #gemini-setup }

Mit einem eigenen kostenlosen Gemini-Schlüssel erhalten Sie KI-Antworten unabhängig vom Community-Kontingent – ohne Kostenrisiko:

1. Öffnen Sie [Google AI Studio](https://aistudio.google.com) und melden Sie sich mit einem normalen Google-Konto an.
2. Klicken Sie auf **Get API key** → **Create API key** in einem Projekt **ohne** verknüpfte Kreditkarte oder Google-Cloud-Abrechnungskonto. *(Ohne hinterlegte Abrechnung stoppen Anfragen am kostenlosen Limit und verursachen niemals Kosten.)*
3. Öffnen Sie in Race Coordinator AI die **Assistent-Einstellungen** (`tune`), wählen Sie **Google Gemini**, fügen Sie den API-Schlüssel ein und klicken Sie auf **Einstellungen speichern**.
4. **Modellauswahl:** Lassen Sie **Modell** leer für den Standard (`gemini-3.5-flash-lite`) oder geben Sie ein anderes kostenlos verfügbares Gemini-Modell an (z. B. `gemini-2.5-flash-lite`).

### Groq (kostenloser API-Schlüssel) {: #groq-setup }

Mit einem eigenen Groq-Schlüssel nutzen Sie schnelle Llama-Modelle im kostenlosen Kontingent:

1. Melden Sie sich in der [GroqCloud Console](https://console.groq.com) an und erstellen Sie unter **API Keys** → **Create API Key** einen Schlüssel (für Standardlimits ist keine Kreditkarte nötig).
2. Wählen Sie in den **Assistent-Einstellungen** (`tune`) **Groq**, fügen Sie den API-Schlüssel ein und speichern Sie.
3. **Modellauswahl:** Leer lassen für den Standard (`llama-3.1-8b-instant`) oder ein anderes Groq-Chat-Modell angeben (z. B. `llama-3.3-70b-versatile`).

### Lokaler Ollama-Server {: #ollama-setup }

Führt KI-Modelle vollständig lokal auf Ihrem eigenen Rechner ohne Cloud-Kontingent oder API-Schlüssel aus:

1. Installieren Sie [Ollama](https://ollama.com) und laden Sie ein Modell herunter (z. B. `ollama pull llama3.2`).
2. Stellen Sie sicher, dass Ollama lokal läuft (Standard-Endpunkt: `http://localhost:11434`).
3. Wählen Sie in den **Assistent-Einstellungen** (`tune`) **Ollama**, prüfen Sie die URL (`http://localhost:11434`), lassen Sie **Modell** für `llama3.2` leer (oder geben Sie Ihr heruntergeladenes Modell an) und speichern Sie.
