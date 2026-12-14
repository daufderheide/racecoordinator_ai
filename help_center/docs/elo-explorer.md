# ELO Rankings Explorer

The **ELO Rankings Explorer** lets you inspect, audit, simulate, and manage ELO ratings **outside of a live race**. Open it anytime from **Race Day Setup → File → ELO Explorer**, directly from the **Race Day ELO Rankings** header, or straight from **Season Editor**, **Season Results**, **Driver Editor**, or **Race Editor**.

---

## Scope & Filters

The scope and the filters sit in the left column, under **Filters**. Below them, the **Ranked Drivers** list shows every ranked driver and team; click one to open their **Driver Breakdown**. The four views are tabs on the right, and each shows its results as cards that fold open and closed. Use the **«** button at the top of the left column to fold it into a slim rail; **»** brings it back.

- **Overall**: Lifetime rating leaderboard computed chronologically across all ranked races.
- **Per Race**: Independent ELO series computed strictly from runs of a single race configuration (e.g., GT3 vs. Rally).
- **Season**: ELO computed exclusively across the races included in any saved championship season.
- **Real / Demo Toggle**: Keeps production history completely isolated from demo races.
- **Entries & Activity Filters**: Filter between **Drivers & Teams**, **Drivers Only**, or **Teams Only**, narrow by recent activity window (`3`, `6`, or `12` months), or search by name.

---

## Four Deep-Dive Views

### 1. Leaderboard & Graph
View full standings (`Rank`, `Rating`, `Net Change`, `Peak ELO`, `Races`, `Wins`, and `Last Raced`), sort by any metric, export CSV, or explore the **ELO Rating Over Time** graph below. Click any driver row to jump into their **Driver Breakdown**, or click any event on the graph to jump straight to that race in **Race-by-Race**.

### 2. Driver Breakdown
Inspect any driver or team's complete ELO career:
- **Summary Cards**: Current rating and net gain, career peak & lowest ELO, largest single-race gain & loss, and **Actual vs. Expected Matchup Wins** plus **Biggest Upset**.
- **Focused Over-Time Graph**: Plots the selected driver alongside an optional **Compare With** rival.
- **Chronological Race Audit Ledger**: Every counted race with date, rank, **Pre → Delta → Post** ratings, provisional multiplier (`×2`), and expandable per-opponent matchups.
- **Head-to-Head Rivalry Summary**: Cumulative `W-L-D` record and net ELO exchanged against every opponent faced.

### 3. Race-by-Race Audit
Inspect every race run in chronological order—including non-counted races tagged as **Practice**, **Excluded**, **Pre-Reset**, **<2 Entries**, or **Duplicate**—to verify why any race did or did not affect ratings. Directors can toggle **Exclude / Include in Rankings** directly on saved races and expand every participant's pairwise matchup math.

### 4. What-If Simulator
Build any hypothetical lineup using current scope ratings or custom hypothetical entrants to preview **Expected Rank**, **Average Win Chance**, **Sweep / Lose Stakes**, and pairwise matchup odds before racing.

---

## Non-Destructive ELO Reset & ELO Rules

- **Reset ELO** *(Director)*: Resets **Overall**, a **Specific Race Format**, a **Season**, or **Demo** ELO starting from **Now** or a **Custom Date & Time**. Resets are **non-destructive**: all race history, lap records, car stats, and season points stay intact, and you can restore pre-reset history anytime using **Restore** or the **Reset Active · View All History** pill.
- **ELO Rules**: Preview custom `K-Factor`, `Starting Rating`, `Provisional Races`, `Provisional Multiplier`, `Team Races` handling, and `Heat Groups` behavior temporarily—or save new database defaults as a Director.

---

## Club ELO Sync (Offline USB & Cloud Hub) {: #community-rankings }

By default, ELO Explorer runs in **Single-PC Mode**. Directors can opt in to **Club ELO Sync** using the sync icon in the top toolbar to share ELO rankings across multiple track computers in a club or publish rankings online:

- **Club Identity**: Enter your **Club Name** (required) and an optional **Location**.
- **Drivers matched by ID**: Every driver has a global ID that travels with the sync, so a renamed driver keeps one rating and two different drivers with the same name are never merged by accident. Drivers are never joined by their name alone: a director answers the "Same person?" question, or links them by pasting the driver's **Club Sync ID** in the [Driver Editor](driver-editor.md#club-sync-id).
- **"Same person?" questions**: When the Name, the Nickname or both match a driver from another PC, the sync dialog asks whether they're the same person. Click **Same person** or **Different people**; the answer goes to every PC of the club with the next sync or USB file. The sync button shows how many are waiting ("2 to check"), and the **Linked drivers** list lets you **Unlink** a pair.
- **Race data for the website**: Each synced race also carries how it was run (timed or laps, heats), the track and its lane lengths, every driver's totals (laps, best, average and median lap, consistency, laps led, per-lane laps and best laps, points, false starts, reaction time) and the car they raced with (name, brand, class, scale, motor; no pictures or notes). Tick **Also share every lap time on the club's website** to send every lap time too; it's off by default. Lap times are kept for the website only: other PCs never download them.
- **Offline USB Bundle (`.rcelo.json`)**: Export pending local races to a lightweight `.rcelo.json` file, import bundles from another track PC, or use an internet-connected PC to **Relay USB File to Cloud & Download Pack**.
- **Automatic Cloud / GitHub Hub**: Enable **Cloud Hub** to automatically push completed races, pull updates from other club PCs, and publish your club's rankings snapshot to the online leaderboard (shown by nickname, exactly as ELO Explorer computes them):
  - **Official RC AI Hub**: Leave **Cloud Hub URL** and **Access Key** blank on your first PC to register automatically and generate an access key (copy and share that key with other PCs in your club, or click **Open website** to view your club's public page).
  - **Custom Hub**: Enter your own Cloudflare Worker **Cloud Hub URL** (`cloud/elo-sync-hub/`) and **Access Key** to override the default hub and sync against your own GitHub repository.

See [Rankings Website](elo-website.md) for what the website shows, what your club shares and how to run your own hub.
