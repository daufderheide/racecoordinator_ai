# Season Editor

The **Season Editor** allows you to create, manage, and review championship racing seasons. A season tracks standings across multiple completed races and events over time, accumulating championship points for drivers, applying dropped race rules, and calculating real-time rankings.

## Overview

The Season Editor provides a comprehensive interface for season management:

- **Season Selector**: Located in the top header next to the page title, this dropdown lists all saved championship seasons and allows you to switch between them, browse with previous/next controls, and view the total season count.
- **Read-Only Mode**: By default, opening the editor displays season settings, standings, and completed race cards in read-only mode to prevent accidental changes.
- **Edit Mode**: Clicking the **Edit** (pencil) icon on the toolbar unlocks the form inputs, allows adding finished races to the season, and enables removing races.
- **Continuous Auto-Save**: Changes to the season name, dropped race counts, and race additions or removals are saved automatically in the background.
- **Exiting Edit Mode**: Clicking the **Done Editing** (checkmark) icon validates the season, ensures all changes are saved, and returns the editor to Read-Only Mode.

### Finding your way {: #section-menu }

The Season Editor works like the [Race Editor](race-editor.md): the season name, the saved seasons and a section menu sit in the left column, and the season is shown as cards on the right, in the **Season** group: **Settings**, **Standings** and **Races**.

Each card shows a one-line summary in its header; click the header to fold the card open or closed. Click a section in the menu to open it and scroll to it.

The **Saved Seasons** list under the season name shows all your seasons. Click a season to open it; if you have unsaved changes, you are asked first. With more than six seasons a filter box appears, and the list folds away to one line like the section menu.

Use the **«** button at the top of the left column to fold it into a slim rail and give the cards the full width; **»** brings it back. Every editor with a section menu remembers this choice.

---

## Toolbar Actions

The top toolbar provides essential editing and management actions:

- **Back**: Returns to the previous screen or Race Day Setup.
- **Add Season (+)**: Creates a new season template with default settings and enters Edit Mode.
- **Duplicate Season**: Clones the current season under a new unique name so you can branch seasons or create alternate scoring scenarios.
- **Edit / Done Editing**: Toggles between Read-Only Mode and Edit Mode (keyboard shortcut: `Cmd/Ctrl+E`).
- **Delete Season**: Permanently deletes the selected championship season after confirmation.
- **Undo / Redo**: Reverts or reapplies recent changes made during the editing session.
- **Help (?)**: Launches the guided tour highlighting each section of the editor.

---

## Season Configuration {: #season-configuration }

The season name sits at the top of the left column; the **Settings** card holds the scoring rules:

- **Season Name**: A unique championship name displayed on leaderboards, reports, and Race Day Setup.
- **Dropped Races (Drops)**: The number of lowest-scoring races discarded from each driver's championship point total. Dropped races allow competitors to miss a round or discard their worst race results without falling out of championship contention.

---

## Season Information & Race Management {: #season-info-bar }

The top of the **Standings** card shows the season's status and the race entry control:

- **Races Run**: Displays the total count of completed races and events included in the championship season.
- **Demo Races Badge**: Indicates if any practice or demonstration races have been recorded in the season's event history.
- **Add Race**: In Edit Mode, click the **+ Add Race** button to open the race selection dialog. This modal lists all finished races from your race history, allowing you to select and append completed races to the season.

---

## Season Standings {: #season-standings }

The **Standings** card computes and displays real-time championship rankings:

- **Rank & Podium**: Drivers are sorted by total points, with gold, silver, and bronze medals highlighting the top three competitors.
- **Driver Name**: Full display name of each participating competitor.
- **Net Points**: The authoritative championship total used for rankings, calculated as gross points minus dropped race deductions.
- **Dropped Points**: The sum of points discarded according to the season's dropped races setting.
- **Gross Points**: The total raw points earned across all races entered.
- **Races Run**: The number of individual races each driver participated in.
- **ELO Rank**: The driver's skill rank based strictly on the ELO ratings computed from the races included in this season.
- **Season ELO**: The driver's ELO rating calculated exclusively from the ranked races run in this season (starting from `1500.0`).

---

## Race Breakdowns {: #race-breakdowns }

The **Races** card lists each race included in the season:

- **Expandable Race Cards**: Click any race card to expand or collapse its per-driver results table, showing finishing positions, individual points earned, and any bonus points awarded.
- **Removing Races**: In Edit Mode, click the trashcan icon (<span class="material-icons">delete</span>) in the title bar of a race card to remove that completed race from the championship season.

---

## Multi-Machine Race Package Ingestion (`.rcpack`) {: #race-package-ingestion }

To aggregate race results from other computers or tracks into your championship season:

- **Exporting Completed Races**: On the source track PC, open **Race History** (**Home → Race History** on Race Day Setup, or **File → Race History** on the race screen), pick the finished race and its run, and click **Export Package** (<span class="material-icons">file_download</span>) in the **Share** card. This packages the full race history, race configuration, heat lap records, calculated driver season points, and driver profiles into a `.rcpack` archive.
- **One-Step Season Ingestion**: On your destination computer, open the Season Editor, enter Edit Mode, and click **+ Add Race**. In the modal, click **Import Race Package...** (<span class="material-icons">file_upload</span>) and choose the `.rcpack` file.
- **Race Configuration & Driver Resolution**: An interactive dialog matches drivers and detects any race configuration collisions. If a race configuration with the same name already exists locally, you can choose to **Auto-Rename** (creates a unique copy), **Overwrite Existing**, or **Use Existing Configuration**. Drivers are matched by exact name or nickname with options to link or create new entries.
- **Automatic Ingestion**: The race configuration, results, and season points are saved to your local database and immediately appended to the season ledger, recalculating net standings, dropped points, and tiebreakers in real time.

