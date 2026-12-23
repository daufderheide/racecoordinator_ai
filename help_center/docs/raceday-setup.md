# Race Day Setup

The **Race Day Setup** screen is the launchpad for all racing sessions in Race Coordinator AI. From this screen, you assemble the driver roster, pick single races or multi-race events, link championship seasons, load or recover saved races, switch software update channels or server connections, and launch official or demo races.

## Overview {: #overview }

Race Day Setup is organized into three areas:

- **Driver Pool (Left Panel)**: Split into **Available Drivers** (your full roster ready to race) and **Racing Drivers** (the active drivers participating in the event and their seeding order).
- **Race Configuration & Controls (Right Panel)**: Includes Quick Start cards for recently run races, format and season selectors, real-time configuration summaries, and buttons to start an official or demo race.
- **Top Menu Bar**: Five menus (Home, Race Setup, Customization, Settings and Help) give quick access to saved races, every editor, and application settings.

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
    - **View Full Roster**: Opens the complete database roster dialog.
    - **Add All (+)**: Adds all available drivers to the racing list with a single click.
    - **Remove All (-)**: Clears all drivers from the racing list.
    - **Randomize (Shuffle)**: Randomly shuffles the seeding order of all racing drivers.
    - **Sort by Ranking**: Orders the racing drivers by their ELO rating, highest first, so the best-rated driver gets the first seed. Drivers and teams without a rating yet go last, in their current order. Only real races count, never demo races. The button is off until there are ratings and at least two racers.
- **Search Racing Drivers**: Filter the active racing roster in real time to locate drivers, press **Enter** to remove them, or **Cmd/Ctrl+Click** (or press **Cmd/Ctrl+E** on a selected entry) to edit them directly.
- **Slot Cars**: When the [Slot Car database](car-editor.md) has cars, every racer shows a car icon: click it to pick the car they race with (a team can have one car, or one per driver). Picks are remembered for next time. With **Cars stay in their lanes** on, you pick one car per lane instead. See [Slot Cars in a Race](car-editor.md#car-in-race) and [Cars Stay in Their Lanes](car-editor.md#cars-in-lanes).

## Race and Season Selection {: #race-and-season-selection }

Choose the competition format and view live summaries on the right side:

- **Race Selector**: Choose from single-race formats or multi-race events configured in your database. Click to open the list and start typing immediately to filter races and events by name, use the Up/Down arrow keys and Enter to select, or press Escape to close. Each format defines heat rotation schemes, scoring methods (laps or timed), and finish conditions.
- **Season Selector**: Link the race to an active championship season to record points and update standings, or choose **None** for an exhibition or standalone race.
- **Configuration & Standings Summary**: Displays key configuration details for the selected race (ranking methods, fuel options, hands-free mode, track, and layout) or live championship standings for the selected season.
- **ELO Rankings**: With no season selected, the card shows the [ELO Rankings](elo-rankings.md) of all real races instead: position, rating, races and wins, with **PROV** next to a provisional rating. Demo races never count. The compass button opens ELO Explorer.
- **Projections**: In the Steps, Grid, and Cards layouts, switch to the **Projections** tab to preview Monte Carlo pre-race predictions (projected finishing rank, win probability, podium probability, and expected laps or time) for the currently selected race and line-up. Just like ELO rankings on Race Day Setup, projections use real race history only and exclude demo races.
- **Edit Selected Race**: Click the pencil icon next to the selected race title to quickly open the Race Editor and adjust parameters before starting.

## Quick Start Races {: #quick-start-races }

Above the Race Selector, two **Quick Start** cards display your two most recently run race formats. Click either card to select that race immediately.

## Starting a Race {: #starting-a-race }

When your lineup and format are ready, use the footer buttons at the bottom right:

- **Start Race**: Launches the official live race session using your active track hardware interface (Arduino, Trackmate, Phidget, or DS). Disabled if no drivers are selected or if the selected race is incompatible.
- **Demo Race**: Launches a simulated race without physical track sensors so you can test track layouts, rotation logic, fuel, and audio callouts. The gear button next to it opens the Demo Mode Configuration: lap times, pit stops, and the other settings the demo uses (they are saved, so you only set them once).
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

The top menu bar groups everything by what you want to do. The race screen uses the same names, so what you learn here works there too.

- **Home**: Back to Race Day, resume a saved race, open Race History or the ELO Explorer, or quit the application.
- **Race Setup**: Tracks, Race, Events and Seasons. The demo settings are under the gear next to **Demo Race**.
- **Drivers & Cars**: Drivers, Teams and Slot Cars. Each opens on an overview of everyone; click a card to edit it.
- **Customization**: The Layout Editor and the Assets library.
- **Settings**: Language, Server, Databases, software updates, Export Settings and Import Settings (a backup of your settings as JSON), and client and server Log Levels.
- **Help**: Open the Help Center, the Keyboard Shortcuts list (also the **?** key), or the About dialog.
