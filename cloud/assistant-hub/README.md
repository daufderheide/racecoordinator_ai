# Race Coordinator AI — Community Assistant Relay (Cloudflare Worker)

This directory contains the free-tier **Cloudflare Worker** relay used by Race Coordinator AI's built-in AI Assistant when users don't provide a personal API key. It runs on Cloudflare **Workers AI** (free daily neuron tier) and uses a KV namespace to enforce per-installation daily rate limits.

Static Knowledge Base bundles (`kb-manifest.json`, `kb-*.json`) are hosted on **GitHub Pages** alongside the Help Center (`/assistant-kb/`) at zero Cloudflare bandwidth cost.

---

## Deploying to Cloudflare

### 1. Create the KV Namespace
Run from `cloud/assistant-hub/`:

```bash
npx wrangler kv namespace create ASSISTANT_LIMITS
```

Copy the returned `id` into `cloud/assistant-hub/wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "ASSISTANT_LIMITS"
id = "<your-kv-namespace-id>"
```

*(Or in the Cloudflare Dashboard: **Workers & Pages → KV → Create a namespace** named `rcai-assistant-limits`, then bind it to the Worker as `ASSISTANT_LIMITS` under **Settings → Bindings**.)*

### 2. Deploy the Worker
```bash
cd cloud/assistant-hub
npx wrangler deploy
```

Note the deployed URL (e.g. `https://rcai-assistant-hub.<your-subdomain>.workers.dev`).

### 3. Point Race Coordinator AI at Your Worker
- Update `AssistantService.DEFAULT_COMMUNITY_HUB_URL` in `server/src/main/java/com/antigravity/service/AssistantService.java` (or override at runtime via `-Drcai.assistantHubUrl=...` / `RCAI_ASSISTANT_HUB_URL`).
- Users can also override the Worker URL or switch to their own free Gemini / Groq API key or local Ollama server directly inside the Assistant Settings panel.

### 4. Tuning Free-Tier Limits
- `AI_MODEL` in `wrangler.toml`: defaults to `@cf/meta/llama-3.1-8b-instruct-fast` (low neuron usage, fast JSON responses).
- `DAILY_LIMIT` in `wrangler.toml`: defaults to `25` AI turns per installation per day.
- `BLOCKED_INSTALLATIONS`: comma-separated installation IDs if abuse ever occurs.

---

## Running Tests
```bash
node --test cloud/assistant-hub/index.test.mjs
```
