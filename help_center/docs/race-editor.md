# Race Editor

The **Race Editor** allows you to create, customize, and manage race configurations. Here you can set up scoring rules, heat rotations, fuel simulations, and race options.

---

## Overview & Auto-Saving

The Race Editor provides a unified interface for selecting, viewing, configuring, and testing your slot car race formats:

- **Race Selector**: Located in the top header next to the page title, this dropdown lists all configured races and allows you to quickly switch between races.
- **Read-Only Mode**: By default, opening the editor displays race properties, scoring rules, rotation settings, and fuel configuration in read-only mode. Form inputs, options, and settings are locked to prevent accidental modifications, while accordion sections and heat previews remain fully expandable and interactive.
- **Edit Mode**: Clicking the **Edit** (pencil) icon on the toolbar unlocks all configuration controls, scoring methods, and fuel settings. While in Edit Mode, the race selector dropdown is locked to prevent accidental navigation away from unsaved edits.
- **Continuous Auto-Save**: As you make changes (renaming, adjusting heat durations, changing scoring methods, modifying fuel curves), your edits are automatically saved to the server in the background without dropping out of Edit Mode.
- **Exiting Edit Mode**: Clicking the **Done Editing** (checkmark) icon validates your changes, ensures all edits are persisted, and returns the editor to Read-Only Mode.
- **Discarding Changes**: If you attempt to leave the editor or click Discard, the unsaved changes dialog prompts you to confirm. Discarding changes reverts all edits back to the last-saved version and restores Read-Only Mode.

The editor workspace is split into two synchronized working panels:

- **Left Panel (Race Configuration)**: Configure general race properties, race format, scoring methods, rotation type, team settings, group options, and analog/digital fuel simulations.
- **Right Panel (Live Heat Preview)**: Dynamically generates and displays the complete list of heats based on the active rotation type, driver count, and lane assignments, updating in real time as you adjust settings.

---

## Race Setup {: #race-setup }

The left panel configures the core format and track association for your race:

- **Race Name**: Unique name identifying the race format across race day and statistics.
- **Track**: The physical track associated with this race. The selected track determines whether Analog Fuel or Digital Fuel simulation is available.
- **Layout**: The race day UI layout displayed when running this race.
- **Heat Rotation Format**: Choose between standard rotations (**Round Robin**, **Ladder**, **Tournament**) or custom defined sequences.
- **Heat Times Through**: Specifies how many times each driver cycles through the complete heat rotation.
- **Reverse Heats**: Inverts the rotation order so drivers run heats in reverse sequence.
- **Driver Count Preview**: Dynamically previews the generated heat list based on the configured driver count.

The right panel displays the **Live Heat Preview**, dynamically generating the complete list of heats, driver rotations, and lane assignments in real time as you adjust settings.

---

## Section Menu {: #navigation-tabs }

The menu in the left column, under the race name, lists the race settings in groups: **Race** (General, Heats, Groups, Teams, Crash and Learn), **Start and scoring** (Start Method, Scoring), **Points** (Points Scoring, Season Points), **Fuel** (Analog Fuel, Digital Fuel) and **Extras** (Tech Inspection Flags). The settings follow the same order, under the same group names.

- Click a section to open it and scroll to it. The section you're looking at is highlighted, and the **Find an option** box searches all configuration options across every section so you can jump directly to any matching setting.
- **On** or **Off** next to Groups, Crash and Learn, the fuel sections and Tech Inspection Flags shows whether that feature is switched on.
- The menu folds away to a single **Sections** bar with the arrow on its right. The bar still names the section you're looking at.
- The **«** button at the top of the left column folds the whole column into a slim rail, so the cards get the full width; **»** brings it back. The choice is remembered for every editor with a section menu.

## Section Cards {: #section-cards }

Each section is a card. Its header sums up the main settings in one line, such as the rotation, the number of heats and the auto start time, so you can see what's set without opening it. Inside, the settings are grouped under small headings, switches sit on the right with a short explanation, and laps and seconds show their unit.

Groups, Crash and Learn, Analog Fuel, Digital Fuel and Tech Inspection Flags have a switch in their card header. While a feature is off, its card stays closed; switching it on opens it. A fuel switch can only be used when the track has the matching fuel hardware.

## Heat Preview {: #heat-preview }

The **Heat Preview** at the bottom of the **Heats** card shows the heats of the race: a row per heat and a column per lane, in the lane colors. Set the number of drivers with **−** and **+**. These are example drivers: the real ones are picked in Race Day Setup.

---

## General Settings {: #general-settings }

The General Settings expander controls presentation, timing filters, and race management behavior:

- **Layout Selection**: Select which Race Day UI layout is displayed when running this race.
- **Audio Callouts**: Enable automated voice announcements for lead changes, fast laps, pit stops, and race finishes.
- **Minimum Lap Time (s)**: Minimum allowable lap time to filter out electrical glitches or false sensor triggers.
- **Auto Yellow on Min Lap Time**: Off by default. When enabled, a crossing that triggers the minimum lap time filter acts as a track call on that lane—entering Racing Yellow (if enabled) or pausing the heat.
- **Drift Time (s)**: Sensor trigger window to handle car drift or sliding over the finish line.
- **Exclude Laps With Drift from Records**: When enabled, laps completed with drifting are excluded from race, heat, and driver records.
- **Use for Driver Rankings**: On by default. Switch it off for races that shouldn't change the driver rankings, such as qualifying or fun races. Switching **Practice** on in the Practice Format card switches this off, so practice races don't count unless you switch it back on. Switching it later also changes the races already run with this race. See [Driver ELO Rankings](elo-rankings.md) for how ratings and head-to-head matchups work.
- **Yellow Flag Rules**: Automatic or manual yellow flag pauses and track power cutoff.
- **Custom UI Options**: Select specialized leaderboards and custom telemetry widgets.

### Drifting & Drift Timing Mechanics {: #drifting-and-drift-timing }

In slot car racing, cars are propelled by electric voltage delivered through rails embedded in the track surface. When track power is interrupted—such as during a yellow flag pause, at the conclusion of a heat (**Heat Over**), or when the race ends (**Race Over**)—the cars do not stop instantly at zero velocity. Because of physical inertia, mass, motor magnets, and track friction, moving cars continue to roll forward or coast down the track after power has been cut.

In Race Coordinator AI and slot car terminology, this unpowered coasting motion is referred to as **"drifting"**.

!!! note "Drifting Defined"
    In slot car racing, "drifting" does **not** refer to lateral sliding, power-sliding around corners, or driving stunts. It refers strictly to a car's forward coasting motion under residual momentum after track power has been shut off.

When a car approaches the start/finish line or sensor gantry right as power drops, its forward momentum may carry it across the sensor before coming to a complete stop. Race Coordinator AI provides precision hardware timing and rule controls to manage these situations fairly.

#### The Distinction: "Drift Lap" vs. "Lap With Drift in It"

A critical distinction exists in Race Coordinator AI between a **Drift Lap** and a **Lap With Drift in It**. Understanding this difference is essential for race directors configuring timing rules and interpreting race telemetry:

##### 1. A "Drift Lap" (`isDrift = true`)
A **Drift Lap** is a lap that is physically registered and counted when a car crosses the start/finish line or detection sensor **while track power is turned OFF** (specifically during a `Paused` / yellow flag, `HeatOver`, or `RaceOver` state), within the configured **Drift Time** window.

- **Physical Event**: The car crosses the line while coasting with zero track power.
- **Visual Indicator**: The lane column on the main Raceday display and the lap inspection dialog display a prominent **`DRIFT`** badge next to the lap time.
- **Audio Announcement**: Triggers the driver's configured **Drift Lap Sound** (`driftLapAudio`) as an urgent priority voice announcement (e.g., *"Drift lap for {driver.nickname}"*).
- **Lap Crediting**: The lap is credited to the driver's total lap count for the heat and overall standings. The lap time recorded combines any partial time accumulated prior to the power cut with the fractional coasting duration across the sensor.
- **Statistics**: Increments the race statistics drift lap counter (`driftLapCount`). Auto-calculated partial segments are cleared.

##### 2. A "Lap With Drift in It" (`driftInvolved = true`, but `isDrift = false`)
A **Lap With Drift in It** is a lap that was completed and registered under **normal GREEN FLAG powered racing**, but whose total elapsed lap duration contains an interrupted period or carried-over time resulting from a track pause or heat transition.

- **Physical Event**: The car crosses the start/finish line with track power **ON** while racing under the green flag. However, during the course of that single lap, track power was cut and subsequently restored.
- **Common Scenarios**:
    - **Yellow Flag Pause & Resume During a Lap**: A driver completes 3.2 seconds of a 5.0-second lap when a yellow flag is called. Track power cuts, and the car coasts to a halt on the back straight (it does *not* cross the sensor, so this is not a drift lap). The hardware timer halts, and the 3.2-second partial time is safely banked into the driver's pending lap time with drift time marked (`markDriftTime()`). When racing resumes under the green flag, timers restart from zero. The car completes the remaining 1.8 seconds under power and crosses the finish line. The final recorded lap time is 5.0 seconds ($3.2\text{s} + 1.8\text{s}$). Because the car crossed the sensor under green flag power, it is **not a Drift Lap** (no `DRIFT` badge appears, and normal lap audio plays), but it is a **Lap With Drift in It** because its duration was split by a track stoppage.
    - **Staggered Multi-Heat Racing (`Start at Current`)**: In continuous formats where drivers stop in place at the end of a heat and resume from their exact physical track position in their next heat (`start_at_current = true`), the unfinished partial lap time from the prior heat is saved as carry-over time. When the driver starts their next heat, that carry-over time is loaded into pending lap time and marked with `markDriftTime()`. When the driver completes their first lap of the new heat under green flag power, that lap incorporates the time from the previous heat. It is a **Lap With Drift in It**.

---

#### Race Configuration Options

Race Coordinator AI provides two dedicated race configuration options in the **General Settings** expander to control drift timing and record eligibility:

```
+---------------------------------------------------------------------------------+
| Minimum Lap Time (s): [ 2.0 ]       Drift Time (s): [ 0.5 ]                     |
|                                                                                 |
| [X] Exclude Laps With Drift from Records                                          |
+---------------------------------------------------------------------------------+
```

##### Option 1: Drift Time (`drift_time`)
- **Setting Type**: Decimal number in seconds (e.g., `0.0`, `0.5`, `1.0`, `2.0`).
- **Default Value**: `0.5` seconds.
- **Description**: Defines the allowable time window immediately following an immediate track power cutoff (yellow flag pause, heat finish, or race end) during which the timing system will accept a sensor crossing as a legitimate coasting lap.

!!! warning "Tracks Without Power Control Relays"
    If your track does not have relays installed to control track power, track power remains energized during pauses, heat finishes, and race completion. On these tracks, **Drift Time should be set to `0` (no drift laps)**. If left at a non-zero value, drivers continuing to drive under throttle while the heat is paused or finished could be erroneously credited with drift laps.

When track power drops, the system marks the exact millisecond timestamp of the stoppage. When a sensor trigger is detected while the track is stopped:

$$\Delta t = \text{Trigger Time} - \text{Stoppage Time}$$

$$\begin{aligned}
\text{If } \Delta t \le \text{Drift Time} &\implies \textbf{Accepted as a Drift Lap } (\text{isDrift} = \text{true}) \\
\text{If } \Delta t > \text{Drift Time} &\implies \textbf{Rejected and Ignored}
\end{aligned}$$

- **Why a Drift Time Limit is Essential**:
    - **Fairness for Coasting Cars**: A car that was inches from the finish line when a track call occurred deserves credit for the lap if its forward momentum carries it across moments later.
    - **Preventing False Laps from Marshaling**: Without a finite cutoff, a turn marshal retrieving a de-slotted car might accidentally push a car over the dead strip or sensor seconds or minutes after the yellow flag was called, erroneously granting an unearned lap.
- **Tuning Guidelines**:
    - **Tracks Without Power Control Relays**: If your track setup lacks relays to cut track power, **Drift Time should be set to `0` (0.0s)** (no drift laps). Without relays to drop power, cars can continue driving under throttle; a non-zero drift window would erroneously count these powered laps as drift laps.
    - **Magnet Cars (HO, 1/32 High Downforce)**: Heavy motor and traction magnets create strong magnetic braking against steel rails when power drops, stopping cars very quickly. Recommended: `0.3` to `0.8` seconds.
    - **Non-Magnet / Heavier Cars (1/24 Commercial, Wood Tracks)**: Cars have high inertia and free-rolling drivetrains without magnetic braking, allowing them to coast significant distances. Recommended: `1.0` to `2.5` seconds.
    - **Disabled (`0.0s`)**: Setting Drift Time to `0.0` disables drift lap acceptance completely. Any sensor trigger registered while power is off is discarded immediately.

##### Option 2: Exclude Laps With Drift from Records (`adjust_drift_laps`)
- **Setting Type**: Checkbox toggle (`true` / `false`).
- **Default Value**: Disabled (`false`).
- **Description**: Determines whether laps involving any form of drifting are permitted to count toward personal, heat, race, or track lap records.

When a lap is completed, Race Coordinator AI evaluates whether drift was involved:

$$\text{driftInvolved} = \text{isDrift} \lor \text{hasDriftTime}$$

$$\text{countTowardsRecords} = \neg(\text{adjust\_drift\_laps} \land \text{driftInvolved})$$

- **When Enabled (`true`)**:
    - Any lap where drift was involved—whether it was a **Drift Lap** (`isDrift = true`) OR a **Lap With Drift in It** (where power was paused or carried over across heats)—is disqualified from setting records (`countTowardsRecords = false`).
    - The lap is excluded from:
        1. **Driver Personal Best Lap (`bestLapTime`)**: The driver's personal best lap time will not update.
        2. **Heat Best Lap**: Will not be credited as the fastest lap in the current heat.
        3. **Race Best Lap**: Will not be credited as the fastest lap in the race.
        4. **Track & Lane Records**: Disqualified from establishing all-time track records or lane records.
        5. **Record Audio Callouts**: Suppresses celebratory fast lap or record audio announcements.
    - **Crucial Distinction**: The lap **still counts 100% toward the driver's lap total, heat standings, and race rankings**. Only record-book recognition is withheld.
- **When Disabled (`false`)**:
    - Any lap that satisfies the track's Minimum Lap Time filter is eligible for all record tiers, even if the lap spanned a pause, a heat rotation, or was completed while coasting across the line without power.
- **Why Sanctioned Clubs Enable This Option**:
    - Interrupted laps that span a pause or heat rotation introduce mechanical and timing anomalies. Motors and tires cool down during pauses, and restarting from a dead stop on the track can result in unnatural timing splits compared to a continuous, flying green-flag lap.
    - Coasting across the line during a yellow flag also exhibits abnormal deceleration dynamics.
    - In competitive leagues, lap records must reflect continuous, uninterrupted flying laps run at full race pace. Enabling this setting protects the integrity of the record book without penalizing drivers in race standings.

---

#### Comparison Summary Matrix

| Attribute / Behavior | Normal Green Flag Lap | Drift Lap (`isDrift = true`) | Lap With Drift in It (`hasDriftTime = true`, `isDrift = false`) |
| :--- | :--- | :--- | :--- |
| **Track Power Status at Finish Sensor** | **ON** (Green Flag) | **OFF** (Yellow Flag, Heat Over, Race Over) | **ON** (Green Flag) |
| **Sensor Crossing Trigger Condition** | Under electrical power | Coasting within `drift_time` window | Under electrical power after a pause or heat carry-over |
| **`isDrift` Data Flag** | `false` | `true` | `false` |
| **`driftInvolved` Internal State** | `false` | `true` | `true` |
| **Raceday UI Badge** | None | **`DRIFT`** badge on lane column | None |
| **Audio Notification** | Standard lap / best lap sound | **Drift Lap Sound** (`driftLapAudio`, urgent priority) | Standard lap sound (no drift callout) |
| **Counts Toward Lap Total & Standings** | **Yes** (full credit) | **Yes** (full credit) | **Yes** (full credit) |
| **Qualifies for Records (`adjust_drift_laps` = OFF)** | **Yes** | **Yes** (if faster than prior best) | **Yes** (if faster than prior best) |
| **Qualifies for Records (`adjust_drift_laps` = ON)** | **Yes** | **Excluded / Disqualified** | **Excluded / Disqualified** |

---

## Practice Format {: #practice-format }

Turn on **Practice** using the toggle switch in the section header to configure how the practice runs:

- **Free practice**: One session. No drivers needed: anyone can go on any lane.
    - **Keep going until I stop it**: Turn it off to end the session after a set time.
- **Driver sessions**: Several sessions with a pause in between. The drivers you pick take turns.
    - **Session time** and **Number of sessions**. Turn on **No limit** and sessions keep coming until you stop the practice.
    - **Drivers change lanes**: On: everyone drives every lane. Off: drivers keep their lane; with more drivers than lanes, the drivers with the fewest sessions drive the next one.
    - **Pause between sessions**: after a session, Auto-Advance gets the next one ready and Auto-Start starts it. Set one to 0 and it waits for your click.

Practice Format uses the same settings as the Heats and Scoring cards. For a free practice or driver sessions, those cards show them greyed out with a note: the lane rotation, Heat Times Through and the time are set here, and for driver sessions also Auto-Start and Auto-Advance. A practice that ends on laps (an older race) uses the Heats and Scoring cards as usual; there **Heat Times Through** 0 means unlimited.

You can start a practice without drivers. Lanes without one are called Lane 1, Lane 2 and so on, and they count laps. Click a lane number on the race screen to put a driver on it; during a break the change is for the next session.

Every lane beeps, also without a driver. Choose the sounds under Driver Audio Overrides.

---

## Heat Options {: #heat-options }

The Heat Options expander configures automated pacing, heat cycle counts, and rotation sequencing:

- **Auto Advance Time (s)**: Seconds to wait after a heat concludes before automatically moving to the next heat in the schedule.
- **Auto Advance Cooldown Time (s)** (`auto_advance_warmup_time`): Powered cooldown duration at the **end of the Auto-Advance period**, right before automatically advancing to the next heat.
- **Auto Start Time (s)**: Automated countdown delay before initiating the next heat once drivers are staged.
- **Auto Start Warmup Time (s)** (`auto_start_warmup_time`): Powered warmup duration at the **beginning of the Auto-Start period**, before track power drops for the start countdown.
- **Count Warmup/Cooldown Laps** (`allow_warmup_lap_counting`): Controls whether laps register during warmup/cooldown (defaults to enabled). When enabled, laps update the live heat display only and never count toward heat score, overall standings, or race records.

### Warmup & Cooldown Timing {: #warmup-cooldown-timing }

During both **Cooldown Time** and **Warmup Time**, **track power remains ON** so drivers can test cars, warm tires, and practice on the track without laps counting toward their official heat score, overall standings, or records:

- **Auto-Advance Cooldown Time** happens at the **end of Auto-Advance** (after lane changes, immediately before advancing to the next heat).
- **Auto-Start Warmup Time** happens at the **beginning of Auto-Start** (right after advancing, before track power shuts off for the start countdown).
- **Continuous Powered Practice Window:** Because Cooldown ends right as Auto-Start Warmup begins, configuring both creates one **continuous period with track power ON** across heat transitions for drivers to practice on the track without affecting their heat score.
- **Heat Times Through**: Specifies how many times each driver cycles through the entire heat rotation schedule.
- **Reverse Heats**: Inverts the scheduled heat sequence so drivers run heats in reverse order.
- **Cars Stay in Their Lanes (IROC)**: Off by default. Each car stays in its lane for the whole race while the drivers rotate through the lanes. You pick the car for each lane in Race Day Setup, and the results show which driver raced which car. Only useful when the [Slot Car database](car-editor.md) has cars. See [Cars Stay in Their Lanes](car-editor.md#cars-in-lanes).
- **Driver Lane Selection**: Controls whether the Modify Heats screen automatically opens in Lane Choice mode for drivers to select their lane assignments:
    - **Enabled**: Automatically opens the Modify Heats screen in Lane Choice mode whenever lane choices are needed (at the start of the race for standard races and group-only races, and at the start of each step/group set in step-up races). For group-only races without step-ups, all groups complete their lane assignments at the start of the race using the group tabs (which indicate which groups are done or still need picks), so Lane Choice does not reopen before subsequent groups' first heats. Drivers select their starting lane (or sit-out position) in seed order, and all heats for that set are derived from their picks.
    - **Disabled** (Default): Heats run in standard rotation without opening the Lane Choice screen.
    - **Auto-Start Timer Interaction**: When driver lane selection is enabled, any configured auto-start countdown timer continues ticking down normally while Modify Heats is open. If the timer expires while the Modify Heats screen is open, the auto-start does not fire; once the director closes the Modify Heats screen, the heat awaits manual start by the user.
---

## Scoring Rules {: #scoring-rules }

The Scoring Rules expander defines how drivers are ranked in heats and across the entire race:

- **Heat Ranking Method**: Rank drivers in each heat by **Most Laps**, **Fastest Lap**, or **Fastest Total Time**, with configurable tiebreakers.
- **Finish Method**: Set how the end of a heat is determined (by target **Lap Count** or elapsed **Time** in seconds).
- **Allow Finish**: Choose how cars complete their laps when the leader finishes or time expires (e.g., immediate end, allow all to finish, single lap finish, or automatic segment credit). See [Allow Finish Modes & Automatic Segment Calculations](#allow-finish-options) below for exhaustive details.
- **Overall Ranking Method**: Rank overall race standings across all completed heats by **Lap Count**, **Fastest Lap**, **Total Time**, **Average Lap**, or **Points**, with customizable tiebreakers (including **Lap Count**) and dropped heats.
- **Step-Up**: Configures progressive ladder step-up racing. Defaults to `0` (disabled). When set to a positive integer $S > 0$, heats are organized into progressive ladder steps where drivers in higher steps await advancing qualifiers from lower steps.

### Step-Up Ladder Racing

When **Step-Up** is configured to a positive integer ($S > 0$), Race Coordinator AI reorganizes heats and standings into a progressive ladder:

- **Ladder Steps**: Drivers are seeded into progressive steps based on qualifying or seeded ranking. The lowest-seeded drivers race in Step 1 (the bottom step).
- **Driver Distribution**:
  - The bottom step contains between 2 and the track lane count ($2 \le N_{bottom} \le L$) drivers.
  - Each subsequent higher step contains $L - S$ seeded drivers and $S$ step-up slots reserved for advancing drivers from the prior step.
  - The top step represents the Finals, where the highest-seeded drivers await the step-up qualifiers.
- **Full Rotations Per Step**: Every step executes the race configuration's full heat rotation (e.g., Round Robin, Single Lane Heats, or Custom Rotations).
- **Advancement & Score Reset**: When a step concludes (marked by the step boundary heat), the top $S$ drivers advance to the next step. Advancing drivers have their scored overall statistics reset—only heats completed in their highest step reached count toward overall standings.
- **Tiered Overall Standings**: Drivers in lower steps cannot rank higher in the overall race standings than drivers in higher steps, regardless of their raw lap counts or times. The winner of the final step is crowned the winner of the race.
- **Group Races**: In group races with step-up enabled, each group progresses through its own step-up ladder independently.
- **Modify Heats Support**: On the Modify Heats screen, step-up drivers and group assignments can be isolated using dedicated **Group and Step filter tabs**, step boundary heats can be inspected and toggled, and heats can be reassigned between groups using custom select dropdowns.

### Allow Finish Modes & Automatic Segment Calculations {: #allow-finish-options }

The **Allow Finish** setting defines how cars finish a heat when the primary finishing trigger occurs—either when the leading driver completes the scheduled lap distance (in a **Lap-based** race) or when the countdown timer reaches zero (in a **Timed** race).

Different slot car racing disciplines, clubs, and sanctioning bodies handle heat finishes differently. Some cut power immediately and leave cars where they stop. Others allow trailing cars to complete their current lap, or award fractional lap credit based on physical track segments (e.g., European and commercial segment racing). Race Coordinator AI supports five distinct **Allow Finish** modes, including two advanced options that **automatically calculate fractional segments without requiring manual track inspections**:

```
+---------------------------------------------------------------------------------+
| Allow Finish: [ Allow Finish (single lap) (auto segments)                     v]|
|   - Do not allow finish                                                         |
|   - Allow finish                                                                |
|   - Allow finish (single lap)                                                   |
|   - Do not allow finish (auto segments)                                         |
|   - Allow finish (single lap) (auto segments)                                   |
+---------------------------------------------------------------------------------+
```

#### The Five Allow Finish Modes

##### 1. Do Not Allow Finish (`None`)
- **Core Concept**: The heat concludes immediately for all drivers the exact instant the finish condition is met.
- **Lap-Based Heats**: As soon as the first driver crosses the finish line on the target lap (`finish_value`), master track power cuts off immediately for the entire track. Trailing drivers keep only the full laps completed before the cutoff.
- **Timed Heats**: When the countdown clock reaches zero (`raceTime <= 0`), master track power cuts off immediately. Only full laps completed before the clock expired (or coasting drift laps accepted within `drift_time`) are credited.
- **Track Power**: Master relay cuts power to all lanes at the same time.
- **Auto Segments**: None (`0.0`). Trailing cars receive no partial lap credit.

##### 2. Allow Finish (`Allow`)
- **Core Concept**: Every active driver is permitted to complete the full scheduled distance or lap.
- **Lap-Based Heats**: When the race leader finishes the scheduled lap count, the leader's individual lane power turns **OFF**, their lane flag switches to **Driver Finished** (Red), and audio alerts the driver. Power remains **ON** for all other active lanes. Trailing drivers continue racing until they also reach the full target lap count. As each driver completes the distance, their lane power shuts off. Once all drivers cross the finish line for their final lap, master power drops and the heat concludes.
- **Timed Heats**: When the countdown clock hits zero, power remains **ON** for all lanes. Drivers continue racing until they cross the start/finish line to complete their current lap. When a driver crosses, that crossing is credited as a full lap, their lane power turns off, and they are marked finished. The heat concludes when all drivers have completed their final lap.
- **Track Power**: Uses individual lane power relays to turn off lanes independently as drivers finish. If the track only has a master power relay, power will remain on for all lanes until the last car finishes.
- **Auto Segments**: None (`0.0`). All credited laps are full physical laps.

##### 3. Allow Finish (Single Lap) (`SingleLap`)
- **Core Concept**: When the finish condition occurs, all remaining active drivers are allowed to complete **only their current in-progress lap** (one additional sensor crossing) and then stop.
- **Lap-Based Heats**: The leader completes the target lap count and finishes (leader lane power turns off). Trailing drivers are allowed to complete their *current* lap. When a trailing driver crosses the finish line next, that lap is credited as a **full lap**, their lane power turns off, and they are marked finished.
- **Timed Heats**: When time expires, power remains on. Each driver continues until they cross the finish line once to complete their current lap. That lap is credited as a full lap, their lane power turns off, and they are marked finished.
- **Track Power**: Individual lane power turns off per driver upon their single finish line crossing.
- **Auto Segments**: None (`0.0`). The single finishing lap counts as 1.0 full lap.

##### 4. Do Not Allow Finish (Auto Segments) (`NoneAutoSegments`)
- **Core Concept**: Track power cuts off immediately when the finish condition occurs, but trailing drivers are **automatically awarded fractional lap credit (auto segments)** proportional to how far they traveled on their unfinished lap!
- **Lap-Based Heats**: The instant the leader completes the target lap count, master track power cuts off immediately for all lanes. The server calculates each trailing driver's auto segments based on the time elapsed on their unfinished lap.
- **Timed Heats**: The instant the clock hits zero, master track power cuts off. The server calculates each driver's auto segments based on the time elapsed on their unfinished lap prior to the clock reaching zero.
- **Track Power**: Master relay cuts power to all lanes immediately.
- **Live Yellow Flag / Pause Segments**: During a yellow flag pause while active racing is underway, the server also calculates and broadcasts temporary auto segments to update live standings so the scoreboard reflects cars' physical positions on track during the stoppage. When green-flag racing resumes, temporary pause segments are cleared. If the heat is skipped while paused, the auto segments are preserved for the final heat result.

##### 5. Allow Finish (Single Lap) (Auto Segments) (`SingleLapAutoSegments`)
- **Core Concept**: The best of both worlds! Eliminates manual track-walking while keeping cars moving safely back to the start/finish line under power:
  1. The instant the finish condition occurs (time expires in timed race or leader finishes in lap race), Race Coordinator AI **freezes and captures the exact elapsed partial lap time** for every active driver on the track.
  2. Master track power **remains ON**.
  3. Drivers continue circulating under power for **one final cooldown/finishing lap** back to the start/finish line.
  4. When each driver crosses the start/finish line sensor:
     - The crossing does **NOT** count as a full lap (`lapCount` does not increment).
     - Instead, the server uses their captured partial lap time to compute and credit their **fractional auto-calculated segments** ($\text{Auto-Calculated Laps}$).
     - That specific lane's power turns **OFF**, their lane flag changes to **Driver Finished** (Red), and the car stops safely past the start/finish line.
     - Trailing drivers continue racing until they also cross the line and receive their auto-segment credit.
  5. Once all active drivers cross the finish line, master power turns off and the heat concludes.
- **Why Clubs Love This Mode**:
  - Cars never stop dead in inaccessible corners, tunnels, or flyovers where turn marshals have to bend over the track.
  - No one needs to walk around the track reading numbered stickers or hash marks with a clipboard.
  - Standings reflect exact fractional lap performance with zero human error or delay between heats.
- **Yellow Flags During the Finishing Lap**: If a track call (pause) occurs while cars are circulating on their finishing lap, race time remains locked at `0.0s`, the checkered flag is preserved, and previously finished lanes stay off. When racing resumes, power is restored only to unfinished lanes until each driver crosses the finish line.

---

#### Automatic Segment Calculation Mechanics {: #auto-segments }

In competitions that use segment scoring (such as commercial 1/24 or European slot car racing), a driver's final score consists of their total completed laps plus the fractional portion of the track traversed on their final lap (e.g., $142.65\text{ laps}$).

##### The Mathematical Formula

Race Coordinator AI calculates automatic segment credit mathematically on the server:

$$\text{Auto-Calculated Laps} = \frac{\text{Partial Lap Time}}{\text{Median Lap Time}}$$

Where:
- **$\text{Partial Lap Time}$**:
  - In `NoneAutoSegments`: The duration the car had been traveling on its unfinished lap up to the moment track power cut off ($\text{timeSinceLastLap}$, adjusted for any clock overshoot in timed heats: $\max(0, \text{timeSinceLastLap} - \text{overshoot})$).
  - In `SingleLapAutoSegments`: The exact elapsed time frozen at the millisecond the leader crossed the line or the clock hit zero ($\text{capturedPartialLapTime}$).
- **$\text{Median Lap Time}$**: The mathematical median of all completed, valid physical lap times recorded by that driver on that lane during the current heat.

##### Why Median Lap Time? (Resilience Against Outliers)

Race Coordinator AI uses the driver's **median lap time** rather than average lap time or best lap time:

- **Immune to Crashes and Track Calls**: If a driver had a 15-second deslot or an interrupted lap during the heat, an *average* lap time would be artificially inflated, causing the partial lap calculation to underestimate how far the car had traveled.
- **Immune to Peak Laps**: The *fastest* (best) lap time represents an exceptional, peak lap that does not reflect continuous racing pace.
- **True Baseline Pace**: The median represents the driver's true, typical operating pace on that specific lane, providing a remarkably precise estimate of the car's actual physical position on the circuit.

##### Boundary Clamping Rules

To maintain absolute competitive integrity, the server applies strict mathematical boundary guards:

1. **Upper Cap at `0.99`**:
   $$\text{Auto-Calculated Laps} \le 0.99$$
   Even if a car had been traveling on its unfinished lap for longer than its median lap time (for example, if the car spun or slowed down just before the finish condition), auto-calculated laps are **capped at `0.99`**. A driver can **never** be credited with a full lap ($1.00$) without physically triggering the start/finish timing sensor.
2. **Lower Bound at `0.0`**:
   $$\text{Auto-Calculated Laps} \ge 0.0$$
   Negative values are strictly prevented.
3. **No Prior Laps / Median $\le 0$**:
   If a driver has not completed any full laps yet in the heat ($\text{Median Lap Time} \le 0$), auto segments default safely to `0.0`.
4. **Finished Drivers**:
   Drivers who have already completed the full target race distance (such as the heat winner in a lap-based race) receive `0.0` auto segments.

##### Converting Fractional Laps to Track Sections

In the **Track Editor**, track owners can configure the **Number of Track Sections** (`numTrackSections`, default `100`), representing the physical hash marks or segments marked along the track surface:

$$\text{Auto Segments} = \text{round}(\text{Auto-Calculated Laps} \times \text{numTrackSections})$$

For example, on a track configured with $100$ sections:
- An auto-calculated lap value of $0.452$ converts to **$45\text{ segments}$**.
- On the Raceday screen and in the **Add Lap Sections Dialog**, this is displayed as:
  $$\mathbf{45 \ (0.45\text{ laps})}$$

##### Total Adjusted Lap Formula

Auto segments feed directly into the server's authoritative adjusted lap count:

$$\text{Adjusted Lap Count} = \text{Physical Laps} + \text{Penalty Laps} + \text{User Laps} + \text{Auto Segments}$$

When the heat ranking method is **Most Laps**, the adjusted lap count determines heat finishing positions and overall race standings.

---

#### Allow Finish Modes Comparison Matrix

| Option Name | Enum / Value | Track Power at Finish Trigger | Final Lap Action | Final Lap Lap Count Credit | Auto-Calculated Segment Credit | Primary Use Case |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Do not allow finish** | `None` | **Instant OFF** (Master power) | Cars coast to halt | None (only full laps crossed count) | None (`0.0`) | Traditional sprint races, sudden-death timed heats |
| **Allow finish** | `Allow` | **Per-lane OFF** as each finishes | Continue until full target laps/time crossed | Full lap credit (+1 full lap) | None (`0.0`) | Equal-distance heats, endurance qualifying |
| **Allow finish (single lap)** | `SingleLap` | **Per-lane OFF** as each crosses line | Complete current lap only (1 crossing) | Full lap credit (+1 full lap) | None (`0.0`) | NASCAR-style green-white-checkered single-lap finish |
| **Do not allow finish (auto segments)** | `NoneAutoSegments` | **Instant OFF** (Master power) | Cars coast to halt | None (full laps only) | **Yes** ($\text{timeSinceLastLap} / \text{median}$) | Segment racing with instant power cut and manual marshaling |
| **Allow finish (single lap) (auto segments)** | `SingleLapAutoSegments` | **Stays ON**; per-lane OFF at line | Circulate 1 cooldown lap to line | **No** (lapCount unchanged) | **Yes** ($\text{capturedTime} / \text{median}$) | Modern commercial & club segment racing (no track walk required) |

---

### Lap and Time Adjustments (Impact on Rankings and Metrics)

Race Coordinator AI allows race directors to manually adjust a driver's lap count and total heat time during or after a heat (via cell click on lap/time columns, keyboard shortcuts, or the Race Control menu). Because the server acts as the authoritative source of truth for all calculations, manual adjustments flow deterministically into heat standings, overall rankings, and telemetry statistics:

- **Adjusted Laps (`userLaps`)**:
  - **Formula**: $\text{Adjusted Lap Count} = \text{Physical Laps} + \text{Penalty Laps} + \text{User Laps} + \text{Auto Segments}$.
  - **Rankings**: When the ranking method is **Most Laps**, adjusted laps directly determine heat and overall standings.
  - **Metrics**: Physical lap count remains untouched (reflects actual sensor crossings). Average lap time ($\text{Total Time} / \text{Physical Laps}$), best lap time, and median lap time are unaffected. Lap gaps update immediately.
- **Adjusted Time (`userTime`)**:
  - **Formula**: $\text{Adjusted Total Time} = \sum (\text{Physical Lap Times}) + \text{User Time}$.
  - **Rankings**: When the ranking method is **Fastest Total Time**, adjusted time directly determines the standings (lower time ranks higher). When ranking by **Most Laps**, adjusted time serves as the primary tiebreaker for drivers tied on laps. Overall standings sum the adjusted total times across all scored heats.
  - **Metrics**: Average lap time ($\text{Adjusted Total Time} / \text{Physical Laps}$) is directly impacted—adding penalty time increases average lap time (slower pace). Gap metrics (`gapLeader`, `gapPosition`, `gapLeaderF1`, `gapPositionF1`) recalculate to reflect the time adjustment.
  - **Protected Metrics**: **Best lap time** and **median lap time** are **NOT impacted** by time adjustments. Best lap time strictly represents the fastest single physical lap recorded, and median lap time represents the middle physical lap time.

| Metric / Standings Feature | Adjusted Laps (`userLaps`) | Adjusted Time (`userTime`) |
| :--- | :--- | :--- |
| **Adjusted Lap Count** | **Directly changes** ($\pm\text{sections}/\text{laps}$) | Unaffected |
| **Physical Lap Count** | Unaffected (actual sensor laps only) | Unaffected (actual sensor laps only) |
| **Heat Total Time** | Unaffected | **Directly changes** ($+ \text{userTime}$) |
| **Overall Total Time** | Unaffected | **Directly changes** (sums heat total times) |
| **Standings (Most Laps)** | **Primary ranking factor** | **Tiebreaker factor** (lower time wins) |
| **Standings (Fastest Total Time)** | Tiebreaker factor | **Primary ranking factor** (lower time wins) |
| **Average Lap Time** | Unaffected ($\text{Time} / \text{Physical Laps}$) | **Directly changes** ($\text{Adjusted Time} / \text{Physical Laps}$) |
| **Best Lap Time** | **No impact** (fastest physical lap) | **No impact** (fastest physical lap) |
| **Median Lap Time** | **No impact** (median physical lap) | **No impact** (median physical lap) |
| **Gaps (`gapLeader`, `gapPosition`)** | Updates lap differential | Updates time and pace differential |

---

## Points Scoring {: #points-scoring }

The Points Scoring expander configures points-based overall race scoring. When the overall ranking method is set to **Points**, drivers earn points in each heat according to their heat finish positions and bonus criteria, and overall standings are ranked by total points.

> [!NOTE]
> This expander is only enabled when **Overall Ranking Method** is set to **Points**. When any other ranking method is selected, the expander is disabled with a "Not a Points Race" indicator.

- **Heat Position Points**: Assign points awarded for finishing positions in each individual heat (e.g., 3 points for 1st, 2 for 2nd, 1 for 3rd, 0 for 4th).
- **Overall Bonuses**:
    - *Fastest Lap*: Bonus points awarded to the driver with the fastest single lap across the entire race.
    - *Fastest Lap Per Lane*: Bonus points awarded to the fastest driver on each individual track lane.
    - *Led a Lap*: Bonus points awarded for leading at least one lap across the race.
    - *Most Laps Led*: Bonus points awarded to the driver who led the most laps overall.
    - *One Bonus Limit*: Restricts each driver to at most one overall bonus (the highest value).
- **Heat Bonuses**:
    - *Carryover %*: Percentage of heat laps added to the heat points score.
    - *Fastest Lap*: Bonus points awarded for setting the fastest lap in a heat.
    - *Led a Lap*: Bonus points awarded for leading a lap in a heat.
    - *Most Laps Led*: Bonus points awarded for leading the most laps in a heat.
    - *One Bonus Limit*: Restricts each driver to at most one bonus per heat.
- **Tiebreakers**: When drivers finish with equal total points, standings are broken using configurable tiebreakers including **Lap Count**, **Fastest Lap Time**, **Median Lap Time**, **Average Lap Time**, and **Total Time**.

---

## Groups {: #groups-and-stages }

The **Groups** section divides drivers into separate racing groups (such as skill classes or A/B heat pools). Drivers in each group run their own heats independently according to the rotation setup and never race on the track against drivers from other groups:

- **Enable Groups**: Turns group division on or off for the race.
- **Max Groups**: Sets the maximum number of distinct groups permitted for the race.
- **Min Advancing**: Automatically places top finishers from each group at the top of the overall standings leaderboard.
- **Balance Seeds**: Automatically balances seeded driver counts evenly across all groups.
- **Allow Empty Lanes**: Permits heats to run with unoccupied lanes when groups do not divide evenly across track lanes.
- **Force Multiple of Max**: Ensures total heats run in multiples of the maximum group capacity.
- **Interleave Group Heats**: Alternates heats across different groups rather than completing one group's heats entirely before starting the next.
- **Group Names**: Assigns custom names to each group (e.g., Pro, Semi-Pro, Amateur, or Group A/B/C).

---

## Start Methods {: #start-methods }

Enable **Racing Yellow** to start a rolling caution from the main or any individual lane call button, the Race Day Track Call widget, or Spacebar. The heat clock and laps continue. Use the main Track Call, its Race Day widget, or Spacebar again to return to green. Lane buttons can still report an incident while the caution is active. Use **Pause Heat** in the Race Control menu for a full power-cut pause.

Track power stays on during the caution, so drivers slow down themselves. Racing Yellow is its own race state: RC AI keeps timing the heat and shows a caution flag.

When you end the caution, RC AI first counts down to green. The banner shows the seconds left, and the yellow flags stay up while the heat keeps running. Set the length under **Countdown to green (s)**; `0` goes straight to green. A main or lane call during the countdown keeps the caution.

The Arduino extended race-state message reports Racing Yellow as state `9`. Returning to green sends the regular racing state `4`.

The Start Methods expander configures how heats begin, car positioning on the track, and start penalties:

- **Start / Restart Time (s)**: Countdown duration before a heat begins or restarts after a track call.
- **Randomizer Delays (s)**: Random delay added to the countdown to prevent drivers from timing the start lights.
- **Start Behind Sensor**: Requires cars to be positioned behind the start/finish timing sensors on lap zero.
- **Start at Current Position**: Allows cars to restart from their current physical location on the track after a pause rather than returning to the start line.
- **Hot Starts**: Enables power to remain on at the start of a heat so cars can accelerate immediately when the countdown finishes.
- **Restart on False Start**: Automatically halts and restarts the heat countdown if a false start is detected.
- **False Start Penalties**: Configures lap count deductions or time penalties assessed against drivers who jump the start.
---

## Team Racing Options {: #team-racing }

The Team Racing Options expander enables endurance racing formats with multi-driver teams:

- **Team Racing Mode**: Toggle team-based scoring where teams of drivers share heat assignments.
- **Driver Rotation Strategy**: Automatically cycle team drivers round-robin through successive heats.
- **Mid-Heat Driver Swaps**: Allow team drivers to swap places during pit stops or at designated lap milestones.
- **Stint Limits**: Set minimum and maximum driving stints per driver to guarantee balanced participation.
- **Mandatory Driver Swaps**: Enforce minimum pit stops and driver changes per heat or race.

---

## Analog Fuel Simulation {: #analog-fuel-simulation }

Analog fuel simulates fuel consumption on a **per-lap basis**. Because analog tracks detect cars when they cross the start/finish timing sensors, fuel is calculated and deducted each time a lap is completed.

### Configuration Options

- **Enable Analog Fuel**: Master toggle for analog fuel tracking. When unchecked, fuel simulation is disabled for the race and cars run without fuel restrictions.
- **Fuel Usage Type**: Determines the mathematical curve used to calculate fuel consumption based on lap pace:
    - **Linear**: Fuel consumption scales linearly with lap time. Faster laps burn more fuel, while laps twice as slow consume half the base fuel.
    - **Quadratic**: Fuel consumption scales with the inverse square of lap time, heavily penalizing very fast laps.
    - **Cubic**: Fuel consumption increases steeply for fast laps, aggressively penalizing drivers pushing for record lap times.
    - **Custom Curve**: Allows interactive, point-by-point shaping of the fuel curve directly on the SVG graph.
- **Fastest Time (s)**: The fastest expected lap time for the track and car class (in seconds).
- **Slowest Time (s)**: The slowest lap time (in seconds) for minimum fuel consumption.
- **Max Fuel Usage per Fastest Lap**: The fuel units consumed per lap when driving at or faster than the **Fastest Time**.
- **Min Fuel Usage per Slowest Lap**: The fuel units consumed per lap when driving at or slower than the **Slowest Time**.
    - For lap times between the Fastest Time and Slowest Time, fuel consumption transitions smoothly according to the selected **Fuel Usage Type** (Linear, Quadratic, Cubic, or Custom Curve).
- **Capacity**: The total volume of the fuel tank in arbitrary fuel units (e.g., 100).
- **Start Level (%)**: The percentage of maximum fuel capacity in the tank when a heat starts (e.g., 100% for a full tank, or less for sprint/handicap heats).
- **Refuel Rate (%/s)**: The speed at which fuel is added during a pit stop, measured as a percentage of total tank capacity replenished per second.
- **Pit Stop Delay (s)**: The mandatory stationary wait time in seconds before refueling begins once a car enters the pit lane.
- **Reset Fuel at Heat Start**:
    - **Checked**: Each driver's fuel level is reset to the configured **Start Level** at the beginning of every heat.
    - **Unchecked**: Fuel levels carry over from one heat to the next across rotations, requiring strategic fuel management throughout the entire race.
- **Out of Fuel Action**: The penalty applied to a driver who runs out of fuel (fuel reaches 0):
    - **Do Not Count Laps**: The car continues running under power, but any laps completed while empty are not credited to the driver's total until they enter the pits and refuel.
    - **End Heat**: The car's heat is immediately terminated, power to the lane is cut, and the driver is marked finished.
    - **Power Stutter**: Simulates an engine sputtering out of fuel by rapidly pulsing power to the lane on and off.
        - *Requires Track Relays*: This option is only selectable if the track interface includes individual per-lane power control relays.
        - **Power On Time (s)**: The duration lane power remains on during each stutter pulse.
        - **Power Off Time (s)**: The duration lane power is turned off during each stutter pulse.

### Pit Stops and Racing Time in Analog Fuel

To prevent pit stop time from being misinterpreted as an unusually slow lap (which would incorrectly reduce fuel consumption), Race Coordinator AI tracks **accumulated refuel time**. Any time spent stationary in the pit lane is subtracted from the total lap duration before computing fuel consumption:

$$\text{Racing Time} = \text{Lap Time} - \text{Accumulated Refuel Time}$$

### Visual Graph Previews (Analog)

- **Simultaneous Multi-Model Comparison**: All 3 preset mathematical models (**Linear**, **Quadratic**, and **Cubic**) are plotted simultaneously on both graphs. The currently selected type is highlighted in bold with a vibrant glow, while the remaining models serve as muted reference baselines (~40% opacity).
- **Fuel Usage per Lap**: Displays the exact fuel units consumed across the lap time spectrum (from Fastest Time to Slowest Time). In Custom Curve mode, draggable control nodes and preset reset buttons allow instant reshaping while the 3 baseline models remain visible for benchmarking.
- **Time to Pit**: Displays estimated total race time (or laps) before running out of fuel as a function of consistent lap times across all models.
- **Interactive Legend & Visibility Toggle**: Left-click any curve in the legend to toggle its visibility on or off. Hiding a curve dynamically rescales the graph axes, allowing closer inspection of the remaining curves.
- **Comparative Multi-Curve Hovercards**: Hovering over either graph displays comparative telemetry at the cursor's scrubbed point across all visible curves, with color-coded swatches, values, and an `(Active)` indicator for the selected model.

---

## Digital Fuel Simulation {: #digital-fuel-simulation }

Digital fuel simulates fuel consumption **continuously in real time** based on throttle telemetry transmitted from digital controllers and decoders.

### Continuous Throttle-Driven Consumption

Unlike analog fuel (which deducts fuel only at the lap line), digital fuel recalculates fuel consumption on every telemetry packet received from the track interface:

$$\text{Fuel Consumed} = \text{Usage per Second} \times \Delta t$$

Drivers who drive smoothly or lift in corners consume significantly less fuel than drivers who stay full throttle down long straights.

### Configuration Options

- **Enable Digital Fuel**: Master toggle for digital fuel tracking.
- **Fuel Usage Type**: Mathematical model applied to throttle input ($0\%$ to $100\%$):
    - **Linear**: Consumption scales directly in proportion to throttle position.
    - **Quadratic**: Consumption rises moderately at mid-throttle and accelerates towards full throttle.
    - **Cubic**: High throttle inputs consume exponentially more fuel than partial throttle cruising.
    - **Custom Curve**: Allows drivers to customize throttle-to-fuel response across the 0% to 100% throttle range.
- **Usage Rate**: Maximum fuel units consumed per second at **100% full throttle**.
- **Capacity**: Total volume of the fuel tank in fuel units.
- **Start Level (%)**: Starting percentage of fuel capacity for each heat.
- **Refuel Rate (%/s)**: Percentage of tank capacity refilled per second during pit stops.
- **Pit Stop Delay (s)**: Stationary pause in the pit bay before fuel flow begins.
- **Reset Fuel at Heat Start**: Toggle between resetting fuel to Start Level for every heat or carrying over fuel across heats.
- **Out of Fuel Action**:
    - **Do Not Count Laps**: Car remains operational, but laps completed while empty are not recorded.
    - **End Heat**: Driver is retired from the heat upon fuel depletion.

### Visual Graph Previews (Digital)

- **Simultaneous Multi-Model Comparison**: Plots Linear, Quadratic, and Cubic response curves simultaneously with the selected model highlighted and non-selected models visible as background baselines.
- **Digital Fuel Usage**: Plots throttle percentage ($0\%$ to $100\%$) against fuel consumed per second across all models.
- **Time to Empty**: Plots throttle percentage against total continuous driving seconds until the fuel tank runs completely dry.
- **Interactive Legend & Dynamic Scaling**: Toggle individual curves on/off by clicking their legend entries, automatically rescaling graph axes.
- **Comparative Multi-Curve Hovercards**: Scrubbing across the graph displays real-time values for each visible curve at that throttle percentage.

---

### Interactive Custom Curve Editing

When **Custom Curve** is selected as the Fuel Usage Type (in either Analog or Digital Fuel), interactive control handles appear directly on the SVG usage curve:

- **Initial Curve Generation**: When first switching to Custom Curve, the initial 5 points are sampled directly from the active preset (Linear, Quadratic, or Cubic) with zero visual jump.
- **Interactive Drag and Drop**: Click and drag any point up, down, left, or right to reshape the curve.
- **Enforced Monotonicity**:
    - *Analog Fuel*: Faster lap times must always use greater than or equal fuel compared to slower lap times (monotonically non-increasing curve). Dragging is constrained so points cannot invert or consume less fuel than slower laps.
    - *Digital Fuel*: Higher throttle levels must always use greater than or equal fuel compared to lower throttle levels (monotonically non-decreasing curve).
- **Adding Points**: Click anywhere along the curve line to insert a new control point at the exact interpolated position.
- **Deleting Points**: Right-click on any intermediate control point to remove it (minimum 2 endpoints are preserved).
- **Preset Reset Buttons**: Quickly reset the custom curve to Linear, Quadratic, or Cubic baseline templates via the toolbar buttons above the graph.
- **Background Persistence**: If you switch from Custom Curve to a preset and later switch back, your custom curve points are preserved in the background.
- **Authoritative Server Calculations**: The server evaluates fuel consumption using the exact same piecewise linear interpolation algorithm during live heats, ensuring the UI graph preview is identical to race execution.

---

## Season Scoring {: #season-scoring }

The Season Scoring expander defines championship points distributions for series and season-long competitions:

- **Position Points Table**: Assign championship points for each finishing position (e.g., 25 for 1st, 18 for 2nd, 15 for 3rd, down through 10th or 20th place).
- **Heat Points**: Optionally award points for individual heat results in addition to overall finishing order.
- **Bonus Points**:
    - *Fastest Lap*: Extra points awarded to the driver recording the fastest single lap of the race.
    - *Pole Position*: Bonus points awarded for the top qualifying position.
    - *Most Laps Led*: Bonus points for leading the highest number of laps.
- **Championship Aggregation**: Season standings automatically aggregate scored points across races with support for dropped rounds.

---

## Crash and Learn {: #crash-and-learn }

The **Crash and Learn (CNL)** expander configures rules and penalties governing driver deslots (crashes) during a race:

- **Enable Crash and Learn**: Toggles crash and learn tracking. When disabled, all subordinate CNL settings are inactive.
- **Automated Crash Time (seconds)**: Defines the lap time threshold in seconds that triggers an automatic crash detection if a driver takes longer to complete a lap. Set to `0` to disable automatic deslot detection.
- **Maximum Crashes**: The maximum number of crashes a driver is permitted before disqualification (DQ). For example, if set to `3`, a driver is disqualified on their 4th crash.
- **Pause Heat on Crash**: When enabled, automatically triggers a track call (yellow flag pause) upon detecting an automatic deslot or when a driver presses a per-lane call button.
- **Allow Multiple Crashes Per Lap**: If enabled, permits multiple consecutive crashes to be credited to a driver on the same lap if the automated crash time elapses multiple times before completing a lap.
- **Reset Crashes Each Heat**: When enabled, resets each driver's accumulated crash count to `0` at the start of each heat.
- **Reset Disqualification Each Heat**: When enabled, clears a driver's disqualified state at the start of the next heat. Resetting a DQ state also resets the driver's crash count to `0` regardless of the heat crash reset setting.
- **Heat Crash Lap Penalty**: The number of laps deducted from a driver's heat score for each detected crash.
- **Heat Time Penalty (seconds)**: The amount of penalty time in seconds added to a driver's total heat time for each detected crash.
- **Disqualification Heat Score Percentage**: Specifies the percentage of accumulated heat score credited to a disqualified driver (defaults to `100%`). A value of `100%` counts all laps completed prior to disqualification, while `0%` invalidates the driver's entire heat score. Disqualified drivers are ranked below all non-disqualified drivers in heat standings.

---

## Tech Inspection Flags {: #tech-inspection-flags }

The **Tech Inspection Flags** expander marks racers on Race Results who may be worth a tech inspection, for clubs that check cars in restricted classes. A flagged racer gets a **tech flag** in the last column of Race Results: a black flag with an orange disc, like the motorsport "meatball" flag that calls a car in; hover over it to see which rule fired and by how much. It's off by default, because on a home track one driver is often a lap ahead.

- **Flag racers for a tech inspection on the results**: Turns the flags on. When off, the rules below are inactive.
- **Also show the flags after each heat**: Off by default: the flags only show once the race is over, so a racer can't see a flag coming and ease off in the last heat to stay under it. Turn it on to also show them after each heat, from the standings so far.
- **The leader far ahead of 2nd**: Flags the leader when their gap to 2nd is at least this share of the race (default `4`%). In a 60-lap race, 3 laps is 5%, so 40- and 60-lap races use the same setting. On the same lap, the time gap is divided by 2nd's average lap. Gaps further down the field are left to the big-gap rule.
- **Best lap far faster than the rest**: Flags the racer with the best lap when it beats the next-best lap by at least the margin. Pick a **Level**: **Soft** (2.0% faster), **Medium** (1.5%, the default) or **Hard** (0.75%). A lower percentage is stricter. A percentage works the same on short and long tracks. **Custom %** and **Custom seconds** let you enter your own margin. A best lap under 60% of the racer's own median lap is ignored: a missed or double detection cut that lap short.
- **Top group clear of the field**: Flags the top racers as a group (2 up to the **Largest group**, default `3`) when the last of them is at least this share of the race ahead of the next racer (default `4`%).
- **Big gap among the top places**: Flags a racer in the top places (up to the **Largest group**) who is at least this share of the race ahead of the next racer (default `6`%), measured in the average lap of the two racers. Further down the field, a fast car ahead of a slow one is no reason to inspect it.
- **Racers needed for top group and big gap**: The top group and big gap rules only apply with at least this many racers (default `6`). In a small field the gaps are mostly down to driver skill.
- **Much faster than their own earlier races**: Flags a driver whose median lap is at least this much faster than their usual pace (default `8`%). Their usual pace is the median over their last 10 earlier runs of this race, and the check starts once they have **Earlier races needed** (default `3`). This can tell a new car or motor apart from a driver who is simply quick. When the whole field is faster (a cleaned track, better grip), the others' usual improvement comes off first. Teams aren't checked.

The racer's own results page (click their name on Race Results) shows the tech flag too. When the best-lap rule fires, that lap itself gets the tech flag in the lap list, on the racer's results page and on Heat Results.

The race screen doesn't show the tech flag by default. To add it, place the **Tech Inspection Flag** item in a lane column with the UI Editor, for example in a corner of the lap count. It then appears once the race is over, so a marshal can pull the car for inspection. With **Also show the flags after each heat** on, it also appears once a heat is over and stays up until the next heat starts. During a heat it's never shown, because the gaps jump around while racers cross the line.

The flags only point at numbers worth a look; they don't change the results.

---

## Race Configuration Export & Import {: #race-config-export-import }

The Race Editor toolbar provides export and import capabilities for sharing and backing up race configurations:

- **Export Configuration**: Clicking **Export Configuration** exports the current race configuration template (scoring rules, rotation format, fuel simulations, start options, and season points schedules) to a `.rccfg.zip` (also supporting legacy `.rccfg.json` on import) file. This file contains no run history or driver records, making it ideal for distributing race formats or transferring templates from a laptop to a track PC.
- **Import Configuration**: Clicking **Import Configuration** prompts you to select a `.rccfg.zip` (also supporting legacy `.rccfg.json` on import) file. If a race with the same name already exists, a conflict dialog lets you **Overwrite** the existing template or import it with an auto-renamed suffix (`<name>_1`). Note that completed race packages (`.rcpack`) imported from the Season Editor or Race History dialog also automatically import and reconcile their underlying race configuration with the same conflict resolution options (**Auto-Rename**, **Overwrite**, or **Use Existing**).
---

## Images {: #media-images }

The **Images** section configures all race-level visual assets used by Race Day screens and any child windows launched from Race Day (such as Driver Station, Driver View, Results windows, and custom layouts):

- **Flag Images**: Green racing, yellow paused, racing yellow caution, heat/race checkered finishes, warmup, not started, starting, restarting, one lap to go, penalty, driver finished, and disqualified flags. Besides the standard flags you can pick flags that move: search the image list for **Waving** or **moving**. Choose one for each flag you want to change.
- **Start Lamps**: Red dim (off), red illuminated (on), and green GO countdown sequence lights. Three extra sets are built in: **Neon**, **Panel** and **Dial**. Choose the red, dim and green lamp of the same set.
- **Fuel Gauge Image**: Multi-frame fuel gauge image set for fuel races.
- **Copy / Paste Images & Audio**: Use **Copy Images & Audio** and **Paste Images & Audio** in this section's header to copy flag images, start lamps, fuel gauge, and all audio settings between races without affecting your race layout selection or scoring rules.

---

## Audio {: #media-audio }

The **Audio** section configures system-wide race sound effects, TTS callouts, and audio sets played during the race (start countdown, green lamp GO, yellow flag, auto-start/auto-advance, seconds left, halfway, laps left, heat/race over, and minimum lap time). Select **Set All to None** in Edit Mode to mute every race audio slot at once. Opened secondary windows inherit this race's audio automatically.

---

## Driver Audio Overrides {: #media-driver-audio }

The **Driver Audio Overrides** section configures the same driver-specific sound overrides (laps, records, leader changes, penalties, fuel, drift) available in the [Layout Editor](layout-editor.md#driver-audio), scoped to this race:

- **Default Inherit Behavior**: Unset slots inherit each driver's configured sound profile from the [Driver Editor](driver-editor.md).
- **Precedence (`Driver < Race < Layout`)**: Race-level overrides apply to the opened layout and secondary windows unless that layout explicitly configures the same slot, in which case the layout override takes precedence per slot.
- **Bulk Actions**: In Edit Mode, select **Set All to None** to override and mute all driver audio slots for the race, or **Reset Driver Overrides** to clear every override back to inheriting each driver's profile.
