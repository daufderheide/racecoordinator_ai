# Race Coordinator AI — Bug Report Relay (Cloudflare Worker + R2)

This Cloudflare Worker accepts in-app bug reports from Race Coordinator AI, stores screenshots and scrubbed diagnostic logs in **Cloudflare R2**, and creates public GitHub issues in `daufderheide/racecoordinator_ai`.

Track computers never hold GitHub credentials or need a personal GitHub account.

---

## One-Time Setup

### 1. Create a Fine-Grained GitHub Access Token

1. On GitHub.com, open **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Name it `rcai-bug-reporter`.
3. Under **Repository access**, choose **Only select repositories** → `racecoordinator_ai`.
4. Under **Repository permissions**, set **Issues** to **Read and write** (no other write permissions are needed).
5. Generate and copy the token (`github_pat_...`).

### 2. Create the R2 Bucket & KV Namespace

From `cloud/bug-report-relay/worker/`:

```bash
npx wrangler r2 bucket create rcai-bug-attachments
npx wrangler kv namespace create RATE_LIMIT
```

Copy the returned `RATE_LIMIT` KV `id` into `worker/wrangler.toml` (uncommenting the `[[kv_namespaces]]` block).

### 3. Deploy the Worker

```bash
cd cloud/bug-report-relay/worker
npx wrangler secret put GITHUB_TOKEN
npx wrangler deploy
```

Wrangler prints your deployed Worker URL, e.g.:
`https://rcai-bug-report-relay.<your-subdomain>.workers.dev`

Set `BugReportService.DEFAULT_RELAY_URL` in `server/src/main/java/com/antigravity/service/BugReportService.java` to that deployed URL (or override it during local testing with `-Drcai.bugReportRelay=...` / `RCAI_BUG_REPORT_RELAY=...`).

---

## Local Testing

Run Worker unit tests (Node 18+):

```bash
node --test cloud/bug-report-relay/worker/index.test.mjs
```
