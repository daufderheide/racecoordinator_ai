# Race Coordinator AI — Club ELO Sync Hub (Cloudflare Worker + GitHub Template)

This directory contains everything needed to host **multi-club ELO synchronization** completely free using **GitHub** (data storage, audit history, Actions, optional Pages leaderboard) and a **Cloudflare Worker** (authenticated upload/download relay so track computers never need Git or personal GitHub accounts).

> **Who has to do this setup?**
> Only **one administrator** (either you for a shared multi-club hub, or one person per club) sets up the GitHub repo and Cloudflare Worker **once**. Individual track computers never touch GitHub or Cloudflare — they only enter the resulting **Cloud Hub URL**, **Club ID**, and **Access Key** inside Race Coordinator AI.

---

## Community Rankings (the official Race Coordinator AI hub)

One hub, run once by the Race Coordinator AI team, gives every club a public **Driver Rankings website** without any setup at the club:

1. In Race Coordinator AI, a club opens **ELO Explorer → Club Sync**, switches on **Enable Club ELO Synchronization** and **Enable Cloud Hub**, enters its **Club Name** and (optional) **Location**, leaves **Cloud Hub URL** and **Access Key** blank, and clicks **Save Sync Settings**.
2. The app registers the club with the hub, which hands back a club id and an access key. Only a hash of the key is kept at the hub. Other track PCs in the same club can enter that access key (with **Cloud Hub URL** blank) to join the same club.
3. On sync (startup, after every saved race, or **Sync Now**), the app pushes any unsynced local races, pulls other club tracks' races, and sends a **ratings snapshot**: each driver's rating, races, wins, podiums and rating history, **exactly as the ELO Explorer shows them**, plus the latest races. Drivers are sent by nickname in the website snapshot, with their global ids, so the website can find each driver's laps in the race files.
4. The Worker checks the snapshot and writes it to `clubs/<id>/ratings.json` in the data repo. The workflow runs `scripts/build_site.mjs`, which only reshapes the snapshots into `docs/data/` (it never recalculates a rating), and publishes `docs/` with GitHub Pages.
5. From the race files (`clubs/<id>/races/`), `build_site.mjs` also works out the race data on the website: laps, time on the track, track and lane records, cars, consistency, laps led and reaction times, per club and per driver. A race with lap times (when the club switched them on in Club Sync) also gets its own page with a lap chart, in `docs/data/races/<id>/`.

The website (`docs/index.html` and `docs/assets/`) has a Race Results theme by default and a classic theme behind the moon button. Dave's USB relay page is `docs/relay.html`.

### One-time setup for the official hub
Do sections 1 to 3 below, with these additions:
- Make the data repo **public**, so GitHub Pages is free; drivers are only ever shown by nickname on the website. Enable **Settings → Pages → Source: GitHub Actions**.
- In Cloudflare, create a **KV namespace** (for example `rcai-elo-clubs`) and bind it to the Worker as **`CLUBS`** (Worker → Settings → Bindings → KV namespace). With the CLI: `npx wrangler kv namespace create CLUBS` and paste the id into `wrangler.toml`.
- Add the Worker variable **`SITE_URL`**: the Pages address, such as `https://<owner>.github.io/<repo>/`. It's sent back to clubs as the link to their page.
- `CLUB_KEYS_JSON` can stay `{}` for the community hub; existing per-club keys keep working.
- Put the Worker's address in the app: `EloSyncService.DEFAULT_HUB_URL` (server). The official hub is `https://rcai-elo-sync-hub.daufderh.workers.dev`. Without a custom Cloud Hub URL, the app uses this official hub by default.

### Looking after it
- **Block a club:** add its id to the Worker variable `BLOCKED_CLUBS` (comma-separated), or set `"blocked": true` in its `club:<id>` record in the KV namespace. Then delete `clubs/<id>/` from the repo to take it off the website.
- **Limits:** 5 registrations per hour per address, 60 uploads per hour per club, snapshots up to 1.5 MB (2,000 drivers).
- **Try it locally:** start Race Coordinator AI with the environment variable `RCAI_ELO_COMMUNITY_HUB` (or `-Drcai.eloCommunityHub=`) pointing at a local copy of the Worker.
- **Preview the website with made-up clubs:** `node scripts/dev/make-sample-data.mjs <folder>`, `node scripts/build_site.mjs <folder>`, then serve `<folder>/docs`.
- **Tests:** `node --test "worker/*.test.mjs" "github-repo-template/scripts/*.test.mjs"` (from this folder).

---

## 1. Create Your Dedicated ELO Data GitHub Repository

1. On GitHub.com, create a new repository (for example, `racecoordinator_elo_data`).
   - **Private vs. Public:**
     - **Private** works for all Race Coordinator AI track-to-track syncing and PC-to-PC USB relaying (private repos get 2,000 free GitHub Actions minutes/month, and the Worker still reads races directly as fallback).
     - **Public** is only needed if you want to use the free **GitHub Pages** web leaderboard / browser relay page (`docs/index.html`) on a GitHub Free plan (and gives unlimited Actions minutes). Never commit keys or secrets to the repo.
2. Copy the **contents** of [`github-repo-template/`](github-repo-template/) directly into the **root** of your new repository (not inside a `github-repo-template/` subfolder). Your repo root must look like:
   ```text
   racecoordinator_elo_data/
   ├── .github/
   │   └── workflows/
   │       └── rebuild-elo.yml
   ├── docs/
   │   ├── index.html      (the community rankings website)
   │   ├── assets/
   │   └── relay.html      (USB relay page)
   └── scripts/
       ├── rebuild_club.mjs
       └── build_site.mjs
   ```
   *(Make sure the hidden `.github/` folder is included — press `Cmd + Shift + .` on macOS Finder or copy via terminal with `cp -r cloud/elo-sync-hub/github-repo-template/. /path/to/racecoordinator_elo_data/`.)*
3. *(Optional — Public repos only)* Enable **GitHub Pages** under **Settings → Pages → Source: GitHub Actions** if you want to host the browser leaderboard & USB relay page (`docs/index.html`).

---

## 2. Create a Scoped GitHub Access Token

1. On GitHub.com, open **Profile Icon (top right) → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Name it `rcai-elo-sync`.
3. Under **Repository access**, select **Only select repositories** and choose `racecoordinator_elo_data`.
4. Under **Repository permissions**, set **Contents** to **Read and write**.
5. Click **Generate token** and copy the token (`github_pat_...`).

---

## 3. Deploy the Free Cloudflare Worker Relay

Choose either the browser dashboard walkthrough (**Option A — no CLI required**) or `wrangler` CLI (**Option B**).

### Option A: Browser Dashboard Setup (Recommended, No Terminal)

1. Sign in (or create a free account) at [dash.cloudflare.com](https://dash.cloudflare.com).
2. In the left sidebar, click **Compute (Workers & Pages) → Create → Start with Hello World!** (under Workers).
3. Name the worker `rcai-elo-sync-hub` and click **Deploy**.
   - Cloudflare immediately shows your live URL (for example `https://rcai-elo-sync-hub.<your-subdomain>.workers.dev`). Copy this URL — it is what track PCs paste into **Cloud Hub URL**.
4. Click **Edit Code**, delete the sample code, paste the entire contents of [`worker/index.js`](worker/index.js), and click **Deploy** (top right).
5. Return to the Worker's page and open **Settings → Variables and Secrets**. Add these **4 entries**:
   - `GITHUB_OWNER` (**Text**): your GitHub username or org (e.g. `daufderheide`)
   - `GITHUB_REPO` (**Text**): your data repo name (e.g. `racecoordinator_elo_data`)
   - `GITHUB_TOKEN` (**Secret**): the `github_pat_...` token from Step 2
   - `CLUB_KEYS_JSON` (**Secret**): JSON mapping each Club ID to allowed key(s). Example for one club or multiple isolated clubs:
     ```json
     {
       "rc-ai-test-1": ["replace-with-your-secret-key"],
       "austin-slot-club": {
         "trk-1": "austin-track-1-key",
         "trk-2": "austin-track-2-key"
       },
       "ohio-club": [
         "ohio-shared-club-key"
       ]
     }
     ```
   *(Click **Deploy** / **Save** if prompted after adding variables.)*

### Option B: Wrangler CLI Setup

1. Edit `worker/wrangler.toml` with your `GITHUB_OWNER` and `GITHUB_REPO`.
2. In `worker/`, set secrets and deploy:
   ```bash
   npx wrangler secret put GITHUB_TOKEN
   npx wrangler secret put CLUB_KEYS_JSON
   npx wrangler deploy
   ```
   Cloudflare prints your deployed `https://rcai-elo-sync-hub.<your-subdomain>.workers.dev` URL at the end of `wrangler deploy`.

---

## 4. Connect Race Coordinator AI Track Computers

- **Online Track PC (Custom Hub or Default RC AI Hub):**
  1. Open **ELO Explorer → Club Sync**.
  2. Check **Enable Club ELO Synchronization** and enter your **Club Name** (e.g. `rc-ai-test-1` or `Basement Raceway`) and optional **Location**.
  3. Check **Enable Cloud Hub**.
  4. **Default RC AI Hub:** Leave **Cloud Hub URL** blank and **Club / Track Access Key** blank on the first PC to auto-register and generate your access key (share that key with other track PCs in your club).
  5. **Custom Hub:** Paste your **deployed Worker URL** (`https://rcai-elo-sync-hub.<your-subdomain>.workers.dev`) into **Cloud Hub URL** and enter the matching key from `CLUB_KEYS_JSON` into **Club / Track Access Key**.
  6. Click **Save Sync Settings**, then click **Sync Now** (check **Include all historical local races on Sync Now** if syncing past races).
- **Offline Basement Track PC:**
  1. Export a `.rcelo.json` bundle to a USB stick under **Offline USB Bundle Sync → Export USB Bundle**.
  2. On an internet-connected PC, upload that USB file either inside Race Coordinator AI (**Relay USB File to Cloud & Download Pack**) or in any web browser via your GitHub Pages portal (`docs/index.html`).
  3. Copy the downloaded snapshot pack back to the USB stick and click **Import USB Bundle** on the offline PC.

---

## 5. Verify Everything Uploaded

- **In Race Coordinator AI:** Open **ELO Explorer → Club ELO Sync** and verify `Pending: 0`, a **`Last Sync:`** timestamp chip is shown, and no error banner appears.
- **On GitHub:** Open your data repository (`racecoordinator_elo_data`) and check `clubs/<clubId>/races/<timestamp>_<fingerprint>.json` and `clubs/<clubId>/drivers.json`. *(If Actions is enabled, `.github/workflows/rebuild-elo.yml` also updates `clubs/<clubId>/snapshot.json`.)*

