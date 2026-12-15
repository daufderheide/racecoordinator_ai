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

## Providers & Offline Mode {: #providers }

Open **Assistant Settings** (`tune`) inside the drawer to:

- **Check Updates** to download the latest Help Center and forum knowledge bundle.
- Switch between the **Community Free Relay** (zero setup, with automatic local fallback), **Local Help & Presets Only** (100% offline), **Personal Google Gemini / Groq API Keys**, or a local **Ollama** server.
