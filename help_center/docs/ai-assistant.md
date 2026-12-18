# AI Assistant

The built-in **AI Assistant** helps you understand Race Coordinator AI features, locate settings in the interface, and review proposed configurations before applying them.

## Opening the Assistant {: #opening }

Click the **AI Assistant** (`smart_toy`) icon on the right side of the toolbar on any configuration page. The assistant automatically sees which page you are on (such as **Race Editor** or **Track Editor**), your active language, and your installed app version.

## Asking Questions & Finding Controls {: #asking }

- Ask questions in plain language (for example, *"How does drift time work?"* or *"How do I set up Arduino lap sensors?"*).
- Answers draw from the online **Help Center**, curated configuration guides, and community forum digests (with the packaged Help Center bundled as an offline fallback).
- Click **Show me where** on a response to highlight the relevant UI control with the guided tour spotlight, or **Open Recommended Page** when a setting lives in another editor.

## Diff-Only Review Mode (Race & Track Editors) {: #diff-review }

When you ask the assistant to configure settings on **Race Editor** or **Track Editor** (for example, *"Configure a 3-minute timed Round Robin race"*), it proposes specific changes and offers a **Review Changes** button:

1. Clicking **Review Changes** switches the editor into **Diff-Only Review Mode**, hiding unchanged sections and displaying only the modified fields alongside their current and proposed values.
2. Click **Accept** (`check`) or **Reject** (`close`) on individual fields, or use **Accept All** / **Reject All** in the review banner.
3. Click **Finish Review** to return to the full editor with only your accepted changes applied. Changes are pushed onto the Undo/Redo stack so you can undo or adjust them at any time.

## Providers, Daily Quota & Free Options {: #providers }

Open **Assistant Settings** (`tune`) inside the drawer to **Check Updates** for the latest Help Center and forum knowledge bundle, or choose how the assistant answers questions:

### Community Free Relay & Daily Quota {: #quota }

- **Zero-setup default (`HYBRID`):** Uses the shared community Cloudflare Workers AI relay (`@cf/meta/llama-3.1-8b-instruct-fast`) with automatic local Help Center fallback.
- **Daily limit:** To keep the shared free relay available for everyone at zero cost, each installation has a daily allowance (default **25 AI questions per day**, counted anonymously by installation ID and reset every day at **00:00 UTC**).
- **Automatic Local Fallback:** When the daily community allowance is reached (or when you have no internet connection), the assistant automatically switches to **LOCAL** mode so Help search, citations, **Show me where**, and configuration presets keep working with no daily limit.

## Rating Responses & Reporting Issues {: #feedback }

Every assistant reply includes subtle **Helpful** (`thumb_up`) and **Not helpful** (`thumb_down`) buttons in the top-right corner of the message:

- Clicking **Helpful** records anonymous quality feedback to help evaluate response accuracy.
- Clicking **Not helpful** opens the **Report a Bug** dialog pre-filled with the exact question, assistant response, page/KB version metadata, returned actions, and a sanitized editor state snapshot—so you can submit a complete, reproducible GitHub issue with one click (or add an optional note/screenshot before submitting).

### Local Help & Presets Only (Offline) {: #local-only }

- **100% offline (`LOCAL_ONLY`):** Uses only your local Help Center knowledge base, configuration presets, and **Show me where** UI targeting without sending any network AI requests.

### Google Gemini (Free-Tier API Key) {: #gemini-setup }

Use a personal Gemini key to get full AI answers outside the shared community quota—with **no charges** on Google's Free Tier:

1. Open [Google AI Studio](https://aistudio.google.com) and sign in with a standard Google account.
2. Click **Get API key** → **Create API key** in a project **without** a linked credit card or Google Cloud billing account. *(Without billing linked, Google stops at free-tier rate limits rather than ever charging you.)*
3. In Race Coordinator AI, open **Assistant Settings** (`tune`), set **Provider Mode** to **Google Gemini**, paste your API key, and click **Save Settings**.
4. **Model selection:** Leave **Model** blank to use the built-in default (`gemini-3.5-flash-lite`), or enter another Gemini model supported on your free key (for example `gemini-2.5-flash-lite`).

### Groq (Free-Tier API Key) {: #groq-setup }

Use a personal Groq key for fast open-weight Llama inference on Groq's free tier:

1. Sign in at [GroqCloud Console](https://console.groq.com) and open **API Keys** → **Create API Key** (free tier requires no credit card for standard developer/personal limits).
2. In Race Coordinator AI, open **Assistant Settings** (`tune`), set **Provider Mode** to **Groq**, paste your API key, and click **Save Settings**.
3. **Model selection:** Leave **Model** blank to use the built-in default (`llama-3.1-8b-instant`), or specify another Groq chat model such as `llama-3.3-70b-versatile`.

### Local Ollama Server {: #ollama-setup }

Run AI models completely locally on your own computer with zero cloud quotas or API keys:

1. Install [Ollama](https://ollama.com) on your machine and download a model (for example `ollama pull llama3.2`).
2. Make sure Ollama is running locally (default endpoint: `http://localhost:11434`).
3. In Race Coordinator AI, open **Assistant Settings** (`tune`), set **Provider Mode** to **Ollama**, confirm the **Endpoint URL** (`http://localhost:11434`), leave **Model** blank for `llama3.2` (or enter the model tag you pulled), and click **Save Settings**.
