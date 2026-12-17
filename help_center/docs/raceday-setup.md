# Race Day Setup

The **Race Day Setup** screen is the launchpad for all racing sessions in Race Coordinator AI. From this screen, you assemble the driver roster, pick single races or multi-race events, link championship seasons, load or recover saved races, switch software update channels or server connections, and launch official or demo races.

## Overview {: #overview }

Race Day Setup is organized into three areas:

- **Driver Pool (Left Panel)**: Split into **Available Drivers** (your database roster ready to race) and **Racing Drivers** (the active participants in starting seeding order).
- **Race Configuration & Controls (Right Panel)**: Shows two **Quick Start** cards for recently run races, searchable **Race/Event** and **Season** selectors, real-time race details / event schedule / season standings or ELO rankings, and launch buttons (**Start Race**, **Demo Race**, **Duplicate to Run**, or **Join/End Race**).
- **Top Menu Bar & Title Toolbar**: Provides centralized navigation (`File`, `Manage`, `Options`, `Help`) plus title-bar buttons for the **Guided Tour** (`help`), **RC AI Assistant** (`smart_toy`), **Help Center**, and **Report a Bug**.

## Available Drivers {: #available-drivers }

The **Available Drivers** section lists all drivers and teams in your database eligible to join the race:

- **Adding Drivers**: Drag and drop a driver or team onto the **Racing Drivers** list, or double-click their entry to append them to the bottom of the racing roster.
- **Search & Keyboard Shortcuts**: Type in the search box to filter in real time by name or nickname. Use **Up/Down** arrows to highlight a match, **Enter** to add the highlighted driver, **Shift+Enter** (or **Ctrl+Enter**) to add **all** filtered matches, or **Escape** to clear the search.
- **Label Filters**: Filter available drivers by color-coded labels using the multi-select dropdown. When more than one label is chosen, click the **All / Any** toggle button to require either all selected labels or any of them (use **Clear** to reset).
- **Driver & Team Management**: The **Teams** and **Drivers** pill buttons in the header show total database counts and open the Team Manager or Driver Manager. You can also **Cmd/Ctrl+Click** any driver or team—or press **Cmd/Ctrl+E** while one is selected—to jump straight into editing them.
- **Roster Validation**: Drivers already in the racing list cannot be added twice. Adding a **team** hides its individual members from Available Drivers, and adding individual drivers hides any team they belong to.

## Racing Drivers {: #racing-drivers }

The **Racing Drivers** section displays the competitors participating in this session and controls their seeding order:

- **Seeding Order**: Top-to-bottom order defines initial heat seeding. Drag and drop rows within the list to adjust seeds manually.
- **Removing Drivers**: Double-click any participant in **Racing Drivers**, or drag them back into **Available Drivers**, to remove them.
- **Action Toolbar**:
    - **View Full Roster (`visibility`)**: Opens a summary dialog of the entire selected lineup (and assigned cars/teams).
    - **Add All (`+`)**: Moves all currently eligible available drivers/teams into Racing Drivers.
    - **Remove All (`-`)**: Clears the entire racing lineup.
    - **Randomize (`shuffle`)**: Randomly shuffles the seeding order of the racing lineup.
    - **Sort by Ranking (`leaderboard`)**: Orders the lineup by live **ELO ranking** (highest rating seeded first; unrated drivers/teams placed at the end in their current order). Only real races count toward ELO; disabled until at least two starters have ratings.
- **Search & Label Filtering**: Filter **Racing Drivers** in real time by name or label (**Any / All** toggle when multiple labels are selected). Press **Enter** to remove the highlighted match, **Shift+Enter** (or **Ctrl+Enter**) to remove all filtered matches, **Escape** to clear the search, or **Cmd/Ctrl+Click** / **Cmd/Ctrl+E** to edit the driver or team directly.
- **Slotcars & Per-Lane Cars**: When the [Slotcar database](car-editor.md) contains cars, each racer shows a car button (`directions_car`) to assign their car (or one per team member), remembered across sessions. When **Cars stay in their lanes** is enabled, a per-lane car bar appears below the list so you select one car per lane instead. See [Slotcars in a Race](car-editor.md#car-in-race) and [Cars Stay in Their Lanes](car-editor.md#cars-in-lanes).

## Race and Season Selection {: #race-and-season-selection }

Choose the competition format and view live summaries on the right side:

- **Race & Event Selector**: Open the searchable dropdown to choose a single **Race** format or a multi-race **Event**. Start typing immediately to filter by name, navigate with **Up/Down** + **Enter**, or press **Escape** to close.
- **Multi-Race Events Summary**: Selecting an **Event** displays its **Auto-Advance** countdown and a step-by-step schedule table (`#`, **Race Name**, **Finish Method**, **Finish Value**, and **Max Drivers** or **Unlimited**). If your current Racing lineup exceeds an event race's driver limit, a warning banner highlights the excess drivers before launch.
- **Single-Race Summary & Edit**: Selecting a race displays live details: **Heat Ranking**, **Overall Ranking**, **Finish Method**, **Finish Value**, **Heat Rotation**, **Fuel Race**, **Hands Free** (auto-start), **Warmup Time**, **Layout**, and **Track**. Click the **Edit (`edit`)** pencil icon in the card header to open that race in the Race Editor.
- **Compatibility Badges & Duplicate to Run**:
    - **Read-Only (`lock`)** or **Ignored Settings (`warning_amber`)** badges appear in the dropdown and summary card header when a race uses settings incompatible with the current database or track setup.
    - If a race cannot be run as configured (`can_run = false`), a **Duplicate (`content_copy`) / Duplicate to Run** button appears in the summary header and action footer so you can create an editable runnable copy.
- **Season & ELO Summary**: Choose an active championship **Season** (or **None** for a standalone race). With a season selected, the lower summary card shows live championship standings and an **Edit** button for Season Editor. With **None** selected, the card shows live **ELO Rankings** across real races (`PROV` indicates provisional ratings) plus a compass button to open the full [ELO Explorer](elo-rankings.md).

## Quick Start Races {: #quick-start-races }

Above the Race Selector, two **Quick Start** cards display your two most recently run race formats. Click either card to select that race immediately.

## Starting a Race {: #starting-a-race }

When your lineup and format are ready, use the footer buttons at the bottom right:

- **Start Race**: Launches the official live race session using your active track hardware interface (Arduino, Trackmate, Phidget, or DS). Disabled if no drivers are selected or if the selected race is incompatible.
- **Demo Race**: Launches a simulated race without physical track sensors so you can test track layouts, rotation logic, fuel, and audio callouts. Configure simulated car behavior under **Options → Demo Configuration**.
- **Join Race / End Race**: When a race is already running on the server, **Start Race** and **Demo Race** are replaced by **Join Race** (enter the live Race Day screen) and **End Race** (confirmation prompt to finish/stop the active race).

## Saved Races, Auto-Save & History {: #saved-races }

- **Auto-Save Recovery**: If the server or browser exits unexpectedly while a race is active, Race Day Setup automatically prompts at startup to resume the **auto-saved race**. Auto-saves are removed once a race completes normally.
- **Load Race (`File → Load Race`)**: Opens the Saved Races dialog showing manually saved and auto-saved race files, along with **Demo** and **Corrupt** badges. Hover/use the inline action icons on any file to **Rename** (`edit`) or **Delete** (`delete`) it, or select a file and click **Load**.
- **Race History (`File → Race History`)**: Opens past completed race results stored in the database.
- **Export / Import Settings (`File → Export Settings` / `Import Settings`)**: Saves or restores client preferences as a `racecoordinator_settings.json` file.

## Updates, Server Connection & Access Control {: #updates-and-connection }

- **Startup Splash & Connection Lost**: While connecting to the backend (or if connection drops), the splash screen displays client/server versions and address plus a **Server** button to change target settings.
- **Server Settings & Director Password (`Options → Server`)**: Configure Server IP/Port or enter the **Director Password** when server authentication is enabled to unlock Admin/Director editing and launch permissions.
- **Software Updates & Channels (`Options → Check for Updates`)**: Switch between **Alpha**, **Beta**, and **Official** release channels or manually check for updates. When an update is available, the top banner lets you **Install Now** (or download), **Install Later**, or **Skip Version**, showing download/install progress with **Retry**, **Cancel**, and **Downgrade Confirmation** prompts when switching channels.

## Menu Bar {: #menu-bar }

The top menu bar organizes navigation across the entire application:

- **File**: **Load Race**, **Race History**, **ELO Explorer**, **Export Settings**, **Import Settings**, and **Quit** (`Cmd+Q` / `Alt+F4`).
- **Manage**: Opens configuration managers for **Drivers**, **Teams**, **Slotcars** (Preview), **Races**, **Events**, **Seasons**, **Tracks** (prompts if a race is currently running), **Layouts**, **Assets**, and **Databases**.
- **Options**: Opens **Custom UI**, **Server** settings, **Language** (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`), **Updates / Release Channel**, and **Demo Configuration**.
- **Help**: Sets **Log Levels** (**Client**: `DEBUG`/`INFO`/`WARN`/`ERROR`; **Server**: `TRACE`/`DEBUG`/`INFO`/`WARN`/`ERROR`), opens the **RC AI Assistant**, **Help Center**, **Report a Bug**, or the **About** dialog.
