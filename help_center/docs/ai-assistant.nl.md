# AI-assistent

De ingebouwde **AI-assistent** helpt je Race Coordinator AI te begrijpen, instellingen terug te vinden en voorgestelde wijzigingen te controleren voordat ze worden toegepast.

## De assistent openen {: #opening }

Klik op het **AI-assistent**-pictogram (`smart_toy`) rechts in de werkbalk op elke configuratiepagina. De assistent ziet automatisch op welke pagina je bent (zoals **Race-editor** of **Baan-editor**), je taal en je geïnstalleerde app-versie.

## Vragen stellen & instellingen vinden {: #asking }

- Stel vragen in gewone taal (bijvoorbeeld *"Hoe werkt drifttijd?"*).
- Antwoorden komen uit het online **Helpcentrum**, samengestelde gidsen en forumoverzichten (met offline back-up inbegrepen).
- Klik op **Laat zien waar** om de bijbehorende knop of invoer uit te lichten, of op **Aanbevolen pagina openen** wanneer een instelling op een andere pagina staat.

## Alleen-diff weergave (Race- & Baan-editor) {: #diff-review }

Wanneer je vraagt om instellingen in de **Race-editor** of **Baan-editor** aan te passen, klik je op **Wijzigingen bekijken**:

1. Ongewijzigde secties worden verborgen zodat alleen de voorgestelde velden met huidige en voorgestelde waarden zichtbaar blijven.
2. Klik per veld op **Accepteren** (`check`) of **Weigeren** (`close`), of gebruik **Alles accepteren** / **Alles weigeren**.
3. Klik op **Review voltooien** om terug te keren naar de volledige editor met de geaccepteerde wijzigingen toegepast op de Ongedaan maken/Opnieuw-geschiedenis.

## Providers, dagelijks quotum & gratis opties {: #providers }

Open **Assistent-instellingen** (`tune`) om updates voor de kennisbank op te halen of te kiezen hoe de assistent vragen beantwoordt:

### Gratis community-relay & dagelijks quotum {: #quota }

- **Standaard zonder configuratie (`HYBRID`):** Gebruikt de gedeelde gratis Cloudflare Workers AI-relay (`@cf/meta/llama-3.1-8b-instruct-fast`) met automatische lokale terugval.
- **Dagelijkse limiet:** Om de gedeelde dienst gratis beschikbaar te houden, geldt per installatie een daglimiet (standaard **25 AI-vragen per dag**, anoniem geteld per installatie-ID en dagelijks gereset om **00:00 UTC**).
- **Automatische lokale terugval:** Zodra de daglimiet is bereikt (of offline), schakelt de assistent automatisch over op **LOCAL**: zoeken in het Helpcentrum, **Laat zien waar**, artikelkoppelingen en voorinstellingen blijven onbeperkt werken.

## Antwoorden beoordelen & problemen melden {: #feedback }

Elk antwoord van de assistent heeft rechtsboven subtiele knoppen voor **Nuttig** (`thumb_up`) en **Niet nuttig** (`thumb_down`):

- Klikken op **Nuttig** registreert anonieme kwaliteitsfeedback.
- Klikken op **Niet nuttig** opent het venster **Een bug melden**, volledig vooraf ingevuld met je vraag, het gegeven antwoord, KB-versiegegevens en een opgeschoonde contextopname zodat je met één klik een reproduceerbaar GitHub-issue kunt aanmaken.

### Alleen lokale help & voorinstellingen (Offline) {: #local-only }

- **100 % offline (`LOCAL_ONLY`):** Gebruikt alleen de lokale kennisbank, voorinstellingen en **Laat zien waar** zonder netwerkverzoeken naar een AI-dienst.

### Google Gemini (Gratis API-sleutel) {: #gemini-setup }

Gebruik een persoonlijke gratis Gemini-sleutel zonder kostenrisico:

1. Open [Google AI Studio](https://aistudio.google.com) en log in met een standaard Google-account.
2. Klik op **Get API key** → **Create API key** in een project **zonder** gekoppelde creditcard of factureringsaccount. *(Zonder facturering stoppen verzoeken bij de gratis limiet zonder ooit kosten te rekenen.)*
3. Open in Race Coordinator AI **Assistent-instellingen** (`tune`), kies **Google Gemini**, plak de API-sleutel en klik op **Opslaan**.
4. **Modelkeuze:** Laat **Model** leeg voor de standaard (`gemini-3.5-flash-lite`), of kies een ander ondersteund gratis model zoals `gemini-2.5-flash-lite`.

### Groq (Gratis API-sleutel) {: #groq-setup }

Gebruik een gratis Groq-sleutel voor snelle Llama-modellen:

1. Log in bij [GroqCloud Console](https://console.groq.com) en maak een sleutel via **API Keys** → **Create API Key** (geen betaalkaart nodig voor het gratis basisniveau).
2. Kies in **Assistent-instellingen** (`tune`) voor **Groq**, plak je sleutel en sla op.
3. **Modelkeuze:** Laat leeg voor `llama-3.1-8b-instant` of vul een ander Groq-model in zoals `llama-3.3-70b-versatile`.

### Lokale Ollama-server {: #ollama-setup }

Draai AI-modellen volledig lokaal op je eigen computer zonder cloudlimieten of API-sleutels:

1. Installeer [Ollama](https://ollama.com) en download een model (bijv. `ollama pull llama3.2`).
2. Zorg dat Ollama lokaal draait (standaard-URL: `http://localhost:11434`).
3. Kies in **Assistent-instellingen** (`tune`) voor **Ollama**, controleer `http://localhost:11434`, laat **Model** leeg voor `llama3.2` (of vul je modelnaam in) en sla op.
