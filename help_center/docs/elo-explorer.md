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
