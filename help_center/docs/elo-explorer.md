# ELO Rankings Explorer

The **ELO Rankings Explorer** lets you inspect, audit, simulate, and manage ELO ratings **outside of a live race**. Open it anytime from **Race Day Setup → File → ELO Explorer**, directly from the **Race Day ELO Rankings** header, or straight from **Season Editor**, **Season Results**, **Driver Editor**, or **Race Editor**.

---

## Scope & Filters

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

## Club ELO Sync (Offline USB & Cloud Hub)

By default, ELO Explorer runs in **Single-PC Mode**. Directors can opt in to **Club ELO Sync** using the sync icon in the top toolbar to share ELO rankings across multiple track computers in a club:

- **Automatic `(Name, Nickname)` Linking**: Exact matches link drivers automatically across tracks without sharing IDs manually. Any partial collisions (same Name with a different Nickname, or vice versa) are highlighted inside the sync dialog.
- **Offline USB Bundle (`.rcelo.json`)**: Export pending local races to a lightweight `.rcelo.json` file, import bundles from another track PC, or use an internet-connected PC to **Relay USB File to Cloud & Download Pack**.
- **Automatic Cloud / GitHub Hub**: Configure a Club ID, Track Name, Access Key, and Cloudflare Worker Hub URL (`cloud/elo-sync-hub/`) to automatically push completed races and pull club updates whenever online—while queueing races locally whenever offline.

---

## Community Rankings {: #community-rankings }

Share your club's rankings on the **Race Coordinator AI Driver Rankings** website, next to other clubs. Open the sync dialog with the **Club Sync** button and use the **RC AI community rankings** card at the top:

- Switch on **Share our rankings with the community**, enter your **Club name** (and a location if you like), and click **Save**. The club registers itself; there's no account or setup.
- The website shows your ratings **exactly as the ELO Explorer shows them**: nothing is recalculated there. Drivers are shown by their nickname.
- The app sends the rankings when it starts and after every race. **Send now** sends them straight away, and **Open the website** opens your club's page.
- Switch it off to stop sending. Until the website is live, the card shows **Coming soon**.
