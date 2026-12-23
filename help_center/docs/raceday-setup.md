# Race Day Setup

The **Race Day Setup** screen is the launchpad for all racing sessions in Race Coordinator AI. From this screen, you configure participating drivers, select race formats and seasons, review heat rotation settings, and launch official or demo races.

## Overview {: #overview }

The Race Day Setup screen is organized into two main workspaces:

- **Driver Pool (Left Panel)**: Split into **Available Drivers** (your full roster ready to race) and **Racing Drivers** (the active drivers participating in the event and their seeding order).
- **Race Configuration & Controls (Right Panel)**: Includes Quick Start cards for recently run races, format and season selectors, real-time configuration summaries, and buttons to start an official or demo race.
- **Top Menu Bar**: Five menus (Home, Race Setup, Customization, Settings and Help) give quick access to saved races, every editor, and application settings.

## Available Drivers {: #available-drivers }

The **Available Drivers** section lists all drivers and teams in your database who are eligible to join the race:

- **Adding Drivers**: Drag and drop any driver from the Available list to the Racing list, or simply double-click their name to add them to the bottom of the racing roster.
- **Search & Filtering**: Use the search input at the top of the list to filter drivers in real time by name or nickname. Press Up/Down arrow keys to navigate matching drivers and press Enter to add the highlighted driver.
- **Label Filters**: Filter available drivers by custom color-coded labels (e.g., "Pro", "Rookie") using the label dropdown. Toggle between matching **All** or **Any** selected labels.
- **Driver & Team Management**: Click the **Teams** pill button to open the Team Manager, or click the **Drivers** pill button to open the Driver Manager to create, edit, or configure drivers and teams. You can also **Cmd/Ctrl+Click** any driver or team—or press **Cmd/Ctrl+E** while one is selected—to jump straight into editing them.
- **Roster Validation**: Drivers currently in the racing list cannot be added twice. If a team is added to the racing list, its individual members are hidden from the available list, and vice versa.

## Racing Drivers {: #racing-drivers }

The **Racing Drivers** section displays the drivers selected to compete in the current race session:

- **Seeding Order**: The order of drivers in this list defines their starting seeding for heat rotations. Drag and drop drivers within the list to manually adjust the seeding order.
- **Removing Drivers**: Double-click any driver in the racing list or drag them out of the list to remove them from the race.
- **Action Toolbar**:
    - **View Full Roster**: Opens the complete database roster dialog.
    - **Add All (+)**: Adds all available drivers to the racing list with a single click.
    - **Remove All (-)**: Clears all drivers from the racing list.
    - **Randomize (Shuffle)**: Randomly shuffles the seeding order of all racing drivers.
    - **Sort by Ranking**: Orders the racing drivers by their ELO rating, highest first, so the best-rated driver gets the first seed. Drivers and teams without a rating yet go last, in their current order. Only real races count, never demo races. The button is off until there are ratings and at least two racers.
- **Search Racing Drivers**: Filter the active racing roster in real time to locate drivers, press **Enter** to remove them, or **Cmd/Ctrl+Click** (or press **Cmd/Ctrl+E** on a selected entry) to edit them directly.
- **Slot Cars**: When the [Slot Car database](car-editor.md) has cars, every racer shows a car icon: click it to pick the car they race with (a team can have one car, or one per driver). Picks are remembered for next time. With **Cars stay in their lanes** on, you pick one car per lane instead. See [Slot Cars in a Race](car-editor.md#car-in-race) and [Cars Stay in Their Lanes](car-editor.md#cars-in-lanes).

## Race and Season Selection {: #race-and-season-selection }

The **Race and Season Selection** area allows you to choose what type of competition you want to run:

- **Race Selector**: Choose from single-race formats or multi-race events configured in your database. Click to open the list and start typing immediately to filter races and events by name, use the Up/Down arrow keys and Enter to select, or press Escape to close. Each format defines heat rotation schemes, scoring methods (laps or timed), and finish conditions.
- **Season Selector**: Link the race to an active championship season to record points and update standings, or choose **None** for an exhibition or standalone race.
- **Configuration & Standings Summary**: Displays key configuration details for the selected race (ranking methods, fuel options, hands-free mode, track, and layout) or live championship standings for the selected season.
- **ELO Rankings**: With no season selected, the card shows the [ELO Rankings](elo-rankings.md) of all real races instead: position, rating, races and wins, with **PROV** next to a provisional rating. Demo races never count. The compass button opens ELO Explorer.
- **Projections**: In the Steps, Grid, and Cards layouts, switch to the **Projections** tab to preview Monte Carlo pre-race predictions (projected finishing rank, win probability, podium probability, and expected laps or time) for the currently selected race and line-up. Just like ELO rankings on Race Day Setup, projections use real race history only and exclude demo races.
- **Edit Selected Race**: Click the pencil icon next to the selected race title to quickly open the Race Editor and adjust parameters before starting.

## Quick Start Races {: #quick-start-races }

Above the race selector, two large **Quick Start** cards display your two most recently run race configurations. Click either card to immediately select that race without opening dropdown menus.

## Starting a Race {: #starting-a-race }

When your driver roster and race format are ready, use the action buttons at the bottom right:

- **Start Race**: Begins the official race session. Requires your track hardware interface (e.g., Arduino, Phidget, Trakmate) to be configured and active.
- **Demo Race**: Starts a simulated demo race that mimics race events without requiring physical track sensors. Perfect for testing race setups, video layouts, and audio announcements. The gear button next to it opens the Demo Mode Configuration: lap times, pit stops and the other settings the demo uses. They are saved, so you only set them once.
- **Join Race / End Race**: When a race is currently in progress, these buttons allow you to rejoin the live session or safely end the running race.

## Menu Bar {: #menu-bar }

The top menu bar groups everything by what you want to do. The race screen uses the same names, so what you learn here works there too.

- **Home**: Back to Race Day, resume a saved race, open Race History or the ELO Explorer, or quit the application.
- **Race Setup**: Tracks, Race, Events and Seasons. The demo settings are under the gear next to **Demo Race**.
- **Drivers & Cars**: Drivers, Teams and Slot Cars. Each opens on an overview of everyone; click a card to edit it.
- **Customization**: The Layout Editor and the Assets library.
- **Settings**: Language, Server, Databases, software updates, Export Settings and Import Settings (a backup of your settings as JSON), and client and server Log Levels.
- **Help**: Open the Help Center, the Keyboard Shortcuts list (also the **?** key), or the About dialog.
