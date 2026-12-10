# Driver ELO Rankings

Race Coordinator AI tracks a live skill rating for every driver and team using an **ELO rating system**. Open the **ELO Rankings** window from Race Day via **Windows → ELO Rankings** (or a custom **ELO Rankings** action button) to inspect the global leaderboard, see what is at stake in the active race, and watch ratings update in real time as drivers finish.

Demo races and real races each have their own ranking. During a demo race you see the **demo ranking**, under a striped **Demo data** banner, so you can try ELO out without touching your real ranking. **Sort by Ranking** on Race Day Setup, Club Sync and the rankings website only ever use the real ranking. During a race with **Use for Driver Rankings** off, a note at the top says that race won't change any rating: you see its possible changes as a preview.

---

## Summary Cards

Across the top of the window, four summary cards provide an at-a-glance snapshot:

- **Top Ranked**: Displays the driver or team currently holding the highest ELO rating across the leaderboard (including live projections during an active race).
- **Race Progress**: Shows how many participants in the active race have finished all of their scheduled heats (e.g., `2 / 6 Finished`).
- **Top Gainer**: Highlights the active race participant currently gaining the most ELO points based on live standings.
- **ELO System**: Displays the active rating parameters (`K=32 · Start 1500`).

---

## Filters & Matchup Controls

- **Overall & Race ELO Tabs**: When a race is loaded, four tabs let you switch both the rating pool and the visible participants:
  - **Overall: All Drivers**: Global ELO computed across all ranked races, showing every rated driver and team.
  - **Overall: Current Race**: Global ELO across all ranked races, filtered to only participants in the active race (preserving their overall ranks and ratings).
  - **This Race: All Drivers**: Individual-race ELO computed exclusively from historical runs of the active race configuration (starting at `1500` per race configuration) plus live projections, showing everyone who has competed in it.
  - **This Race: Current Race**: Individual-race ELO filtered to only the participants entered in the active race.
- **Expand All Matchups**: Expands or collapses the head-to-head matchup breakdown for every participant in the active race. You can also click any active-race row (or its chevron button) to toggle that driver's matchups individually.
- **Unranked Race Banner**: When a race has **Use for Driver Rankings** disabled (the default for Practice races), a notice appears at the top of the panel. Potential **Win / Loss Stakes** and **Win Chance** values remain visible as a preview, while **Race Change** stays at `0.0` because ratings will not change.

---

## Table Columns

Click any column header to sort ascending or descending:

| Column | Primary Value | Subtext / Badges |
| :--- | :--- | :--- |
| **Rank** | Global ELO rank (`#1`, `#2`, …) | **`▲N` / `▼N`** shows how many global spots the driver has gained or lost compared to their pre-race rank based on live standings. |
| **Driver** | Driver or team name | **`TEAM`** for team entries; **`PROV`** for provisional drivers (`< 5` ranked races); status badge **`IN RACE`**, **`RACING (heats raced/total)`**, or **`FINISHED`**. Rows pulse briefly when a driver transitions to **`FINISHED`**. |
| **ELO Rating** | Live ELO rating (`1512.3`) | **`Pre-Race → Live`** (e.g., `1521.8 → 1512.3`) when the race is underway and ranked. |
| **Race Change** | Live ELO delta (`+3.3`, `-9.5`) | **`Race #N`** shows the driver's current overall standing position in the active race. |
| **Win / Loss Stakes** | Best-case gain / worst-case loss (`+14.8 / -17.2`) | **`Exp. #N`** shows the driver's expected finishing place in the race/group derived purely from pre-race ELO win probabilities. |
| **Record** | Historical ranked races and wins (`6 races · 0 wins`) | **`Prev: +/-X.X`** shows the ELO change from the driver's most recent completed ranked race. |

---

## Head-to-Head Matchup Breakdown

Expanding any active-race driver reveals a grid of **Head-to-Head Matchup** cards—one for every opponent they are compared against in the race (or group):

- **Opponent & Race Place**: Opponent name, their pre-race ELO rating, and their current overall race rank (`#N`).
- **Win Chance**: Pre-race ELO win probability against that specific opponent.
- **Beat / Lose**: Exact ELO points gained for finishing ahead of that opponent (`Beat`) or lost for finishing behind them (`Lose`).
- **Impact & Status Pill**: The live ELO contribution from that single matchup (`Pending` before the race starts, `Ahead` / `Behind` / `Tied` while racing, and `Won` / `Lost` / `Draw` once both drivers finish). The sum of all matchup `Impact` values equals the driver's **Race Change**.

---

## ELO Rating Over Time Graph

Below the standings table, the **ELO Rating Over Time** chart plots each driver's rating progression across the chronological races in the currently selected tab (**Overall** vs. **This Race**, filtered to **All Drivers** or **Current Race**):

- **Axes**: The Y-axis shows the **ELO Rating** value (with a dashed reference line at the starting rating, e.g. `Start 1500`), and the X-axis shows the **Race Name** and **Date / Time** for every counted race run (plus the live in-progress race when started).
- **Interactive Legend**: Uses the same controls as the Race and Heat Results graphs:
  - **Hover** over a legend entry to highlight (or temporarily preview) that driver's glowing line and fade the others.
  - **Click** a legend entry to toggle that driver's line on or off.
  - **Double-click** a legend entry to isolate only that driver's line (double-click again to restore all drivers).
- **Hover Tooltip**: Move across points on the chart to inspect the exact race name, timestamp, rating, and ELO change per driver.

---

## How ELO Is Calculated

Ratings are recomputed deterministically on the server from completed race history (oldest to newest), so editing lap sections, correcting results, or toggling [Use for Driver Rankings](race-editor.md#general-settings) updates ratings consistently:

1. **Starting Rating & K-Factor**: New drivers and teams start at **`1500.0`**. Each race carries a base weight of **`K = 32`**, split evenly across all `(N - 1)` opponents in the race or group ($k = \frac{32}{N - 1}$) so race size never distorts point swings.
2. **Pairwise Expected Score**: For two entries with pre-race ratings $R_A$ and $R_B$, the expected win probability for $A$ over $B$ is:
   $$E_{A,B} = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$$
3. **Matchup Score & Update**: Against each opponent $B$, $A$ scores $S_{A,B} = 1.0$ for finishing ahead, $0.5$ for a tie, or $0.0$ for finishing behind. The base change is $\Delta_A = \sum_{B \neq A} k \cdot (S_{A,B} - E_{A,B})$.
4. **Provisional Multiplier (`PROV`)**: For a driver's or team's first **5** completed ranked races, ELO changes are multiplied by **`2×`** so new entrants settle near their true skill level faster.
5. **Groups, Teams, and Demo Separation**:
   - **Groups**: Drivers are compared head-to-head only against other drivers in the same heat group.
   - **Teams**: Team entries carry their own team rating separately from solo driver ratings.
   - **Demo vs. Real**: Demo races and real races maintain separate rating pools and never mix.
   - **Excluded / Practice Races**: Races with **Use for Driver Rankings** turned off (default for Practice) do not modify ELO ratings.
