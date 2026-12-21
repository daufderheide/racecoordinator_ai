# RC AI FAQ

Short answers to the questions club racers ask most about Race Coordinator AI (RC AI).

### I deleted my default races (Time Based, Lap Based, Fuel Race, Practice). How do I get them back?

RC AI does not put deleted default races back by itself. You have three ways:

1. Keep your data and copy them over. Open Race Day Setup: Manage > Databases. Click Add (+) to create a new database. A new database always gets the factory races. Click Use Database to switch to it. Open Manage > Races, select the race and click Export on the toolbar. Switch back to your own database (Use Database), open Manage > Races and click Import.
2. Make it again by hand in the Race Editor. For example, the factory Practice race has Practice on, Finish Method Timed and Time (seconds) 0.
3. Reset to Factory in Manage > Databases. This erases ALL drivers, races and results in that database, so back up first with Export Database.

Page: `database-manager`

### How do I create a Practice race that runs forever and lets any driver come and go from the track?

The factory race called Practice is already set up this way: pick Practice on Race Day Setup and click Start Race. You don't have to add drivers first. Lanes without a driver are called Lane 1, Lane 2 and so on, and they count laps.

To make your own: open the Race Editor, click Add (+) or copy Practice, and under General turn on Practice. A Practice Format card appears. Choose One never-ending session. It has no time limit and runs until you end it.

Drivers coming and going: during practice, click the lane number or the driver name on a lane and pick any driver, or Empty Lane. Changing the driver clears that lane's laps. The Reset Lane Data button (or Ctrl+Alt+F1 to F4) clears one lane. Ctrl+Alt+F12 clears all lanes.

If you want breaks, choose Timed sessions and turn on Keep going until I stop it. See: How do I run unlimited practice sessions with breaks?

Page: `race-editor`

### What is a custom rotation set?

A custom rotation set is your own heat schedule, saved as an asset. You decide which driver is on which lane in every heat. Use it when the built-in rotations (Round Robin and so on) don't match your club's rules.

Drivers are numbered by seed: Driver 1, Driver 2 and so on, in the order of the Racing list on Race Day Setup.

Make one: Race Day Setup: Manage > Assets, click New Custom Rotation Set, then build the heats.

Use it: Race Day Setup: Manage > Races, open your race, go to Heats and set Heat Rotation Type to Custom Rotation Set. Then pick it under Select Custom Rotation Set Asset.

Page: `asset-manager`

### What's the difference between a custom rotation set and a custom rotation?

A custom rotation is one heat schedule for one number of drivers, for example "6 drivers". A custom rotation set is the container: one asset that holds several custom rotations, for example for 4, 5, 6 and 8 drivers.

When the race starts, RC AI picks the rotation in the set that fits the number of drivers. It uses an exact match first. If there is none, it uses the next bigger rotation and leaves the extra lanes empty. If the field is bigger than every rotation, it uses the biggest one, and drivers past its size get no heats. So add a rotation for every field size you expect.

Don't mix this up with Custom Round Robin. That is a different Heat Rotation Type in the Race Editor (Heats). You only type a Lane Sequence, for example 1, 2, 3, 4 (0 = sit out), and RC AI rotates everyone through it.

Page: `custom-rotation-editor`

### What is a widget?

A widget is one building block of a screen in RC AI. Examples are the lap and lane columns, the leaderboard, the heat list, the timer, labels, graphs and buttons. Every Race Day screen and results window is a layout made of widgets.

You place, move and size widgets in the Layout Editor: Race Day Setup: Manage > Layouts (also Manage > Layouts on Race Day). Click Edit (pencil) to unlock the layout. Drag widgets in from the Widget Library. Change a selected widget in the Widget Configuration panel.

Advanced users can also write their own custom widgets. Set the Custom Widgets Folder in Options > Customize UI. Update Sample Widgets puts three example widgets there.

Page: `layout-editor`

### Demo mode is adding a load of split times to the laptimes on my race screens. Why? How do I stop it?

Demo Race pretends to be a track. Besides laps, it also sends pretend sector (segment) times, as if your track had extra sensors part way round the lap. Those show as split times.

The setting is Number of Segments. Open Race Day Setup: Options > Demo Configuration. Number of Segments is how many pieces each pretend lap is cut into. The default is 2, which gives one split per lap. Set Number of Segments to 0 to stop all split times, then click OK. Reset Defaults puts it back to 2.

This only changes Demo Race. A real race only shows split times if your track has segment sensors.

Page: `raceday-setup`

### What or who are ELO Rankings?

ELO is not a person. It is a skill rating system, named after Arpad Elo, who made it for chess. RC AI gives every driver and team a rating. Everyone starts at 1500. When you beat drivers in a race your rating goes up, and when they beat you it goes down. Beating a stronger driver earns more.

Where to see it: Race Day: Windows > ELO Rankings during a race. Race Day Setup: File > ELO Explorer for the full leaderboard and history. Sort by Ranking on Race Day Setup seeds the Racing list by rating.

Which races count: a race counts unless Use for driver rankings is off (Race Editor > General). Turning on Practice switches it off. Demo races have their own separate ranking, so they never change the real one.

Page: `elo-explorer`

### What is Customize UI?

Customize UI is the page for app-wide settings. Open it from Options > Customize UI, on Race Day Setup or on Race Day.

It has three parts:
- Custom UI Settings: the Asset / Custom UI Directory, the Custom Widgets Folder, the Custom Excel Template used for Excel exports, and Page Transition.
- UI Layouts: the Open Layout Editor button, where you design the race screens.
- Audio Settings: Master Volume, Pause Between Announcements, Text-to-Speech Voice, Speech Speed, Speech Pitch, Voice Volume and Test Voice.

It does not change race rules. Those are in the Race Editor.

Page: `ui-editor`

### I found a bug, how do I report it?

Use Report a Bug in the app. Open Help > Report a Bug... on Race Day Setup or Race Day, or click the bug icon (Report a Bug) on an editor toolbar.

Fill in a Subject and a Description: what you did, what you expected, and what happened. You can add up to 5 screenshots (PNG, JPG, WebP or GIF, 4 MB each); you can also paste or drag them in. Keep Attach scrubbed diagnostic logs ticked: it helps the developers a lot. User names, IP addresses, emails and tokens are removed first. You can enter your GitHub username if you want to be told about follow-up questions.

Click Create GitHub Issue. This makes a public issue on GitHub, so don't put private details in it. You get a link to follow the issue.

Page: `raceday-setup`

### How do I start a race and pick which drivers race?

Everything starts on Race Day Setup, the first screen of the app.

1. Pick the race (or multi-race event) in the race selector, or click one of the two Quick Start cards at the top right for your most recently run races.
2. Pick a season in the season selector if the race counts for a season. Otherwise leave None (no season) to view live ELO rankings instead.
3. Move drivers or teams from Available to Racing: double-click or drag them, or type in the search box and press Enter (Shift+Enter adds all matches). You can also filter by labels (All / Any). Add All (+) and Remove All (-) move everyone.
4. The order of the Racing list is the starting seeding. Drag drivers to change it, or use Randomize or Sort by Ranking (ELO). Click the car icon next to a racer to pick their slotcar (or pick one per lane when Cars Stay in Their Lanes is enabled).
5. Click Start Race (requires active track hardware), or click Demo Race to simulate without sensors. If a race is already active on the server, use Join Race or End Race.

Page: `raceday-setup`

### How do I add, delete or rename a driver?

Open Race Day Setup: Manage > Drivers, or the Drivers button above the Available list.

- Add: click Add (+) on the toolbar and type the name.
- Rename or change details: select the driver and click Edit (pencil). You can change Name, Nickname, Driver Image and Labels. Each driver can also have personal sounds under AUDIO CONFIGURATION.
- Delete: select the driver and click Delete on the toolbar.

Adding a driver here does not put them in a race. Choose who races on Race Day Setup.

Page: `driver-editor`

### How do I run a demo race without a track?

Click Demo Race on Race Day Setup. RC AI pretends to be a track and drives pretend cars, so you can test a race format, your screens and sounds with no hardware.

Pick the race and add drivers to Racing first, like a real race.

Change how the pretend cars drive in Options > Demo Configuration: Min Lap Time and Max Lap Time, refuel times, laps between pits, reaction times and Number of Segments (split times).

Demo races are kept apart from real races. They have their own ELO ranking and don't change your real rankings.

Page: `raceday-setup`

### How do I run unlimited practice sessions with breaks (endless practice, rotating practice)?

Use the Practice Format card in the Race Editor. It shows when Practice is on (General).

1. Choose Timed sessions.
2. Set Session time, for example 3 min.
3. Turn on Keep going until I stop it. Or leave it off and fill in Number of sessions.
4. Break between sessions: Auto-Advance Time is the pause before the next session is shown, Auto-Start Time is the countdown before it starts. With 0 it waits for your click.
5. Drivers change lanes: on means everyone drives every lane in turn. Off means drivers stay on their lane; with more drivers than lanes, the waiting drivers take turns, so everyone drives about the same number of sessions.

The clock counts up in a practice. To stop, end the race from the Race Control menu.

You can start without any drivers. Click a lane number to put a driver on it. During a break, the change is for the next session.

Page: `race-editor`

### What does the Practice Format card do?

It appears in the Race Editor, under General, when Practice is on. You choose how the practice runs:

- One never-ending session: one session without a time limit.
- Timed sessions: sessions of a set length with a break in between, a set number of times or until you stop them.

It uses the same settings as the Heats and Scoring cards (Heat Times Through, Finish Method, Time, Auto-Start and Auto-Advance), so a change in one shows in the other. If the race ends on laps, neither choice is picked: pick one to switch to time.

Page: `race-editor`

### What does Practice mode change?

Practice is a switch in Race Editor > General. A race with Practice on:

- Does not change driver ELO rankings. Turning on Practice also turns off Use for driver rankings. You can turn that back on if you want.
- Lets you swap drivers during a heat. Click the driver name on a lane to pick another driver from the Racing list, or Empty Lane.
- Lets you clear one lane with the Reset Lane Data button, or Ctrl+Alt+F1 to F4. Ctrl+Alt+F12 clears all lanes.
- Skips the "new leader" callouts.

Practice does not switch the screen layout by itself. The layout comes from Race Editor > General > Layout. The factory Practice race uses the Practice layout.

Page: `race-editor`

### Laps are not counting, or I get double laps. What do I check?

Double or extra laps:
- Raise Minimum Lap Time in Race Editor > General (Lap filters). Any lap faster than this is ignored. The factory races use 3 seconds. Set it a bit under your fastest real lap.
- Auto Yellow on Min Lap Time can call a yellow when a too-fast lap happens.
- Arduino: Track Editor > Interfaces > Debounce Time (microseconds) filters sensor noise. Under 1000 is normal. Trackmate has Debounce 1 to 4.

Laps not counting:
- Check the interface is connected and the right COM Port is picked in Track Editor > Interfaces.
- Check each lane's lap pin (Lap L1, Lap L2 and so on) on the Arduino.
- If your sensors work the other way round, tick Normally Closed Lane Sensors (Arduino) or Normally Closed Sensors (Trackmate).
- Make sure Minimum Lap Time is not longer than a real lap.

Page: `track-editor`

### How do I fix a wrong lap count during a race?

On the Race Day screen, use Race Director > Adjust Lap Sections/Time.

You can also click the lap count on a lane. Left click edits the sections. Shift + left click adds 0.25 laps. Alt + left click removes 0.25 laps.

To stop it happening again, see the Minimum Lap Time and sensor debounce settings.

Page: `raceday`

### How do I connect an Arduino lap counter?

1. Load the RC AI sketch on the Arduino. Boards set up for the old Race Coordinator 1.0 sketch also work, without RGB LED features.
2. Plug the Arduino into the computer with USB.
3. Open Race Day Setup: Manage > Tracks, select your track and click Edit (pencil).
4. Under Interfaces, click + next to Arduino.
5. Set Board Type (Arduino Uno or Arduino Mega) and pick the COM Port.
6. Under Digital Pins, give each used pin its job: Lap L1, Lap L2 and so on, Relay (main track power), Relay L1 and so on, Call Button, Pit In or Pit Out.
7. Set Debounce Time, and tick Normally Closed Lane Sensors or Normally Closed Relays if your hardware needs it.

Page: `track-editor`

### Which lap counters can I use? How do I connect a Trackmate, DS or Phidget?

In Track Editor > Interfaces you can add Arduino, DS, Phidget and Trackmate. One track can use more than one interface.

Open Race Day Setup: Manage > Tracks, select the track and click Edit (pencil). Click + next to the interface, then set it up in the panel:
- Trackmate: pick the COM Port. Set Debounce, Normally Closed Sensors or Relays, and Has Per-Lane Relays if your board has them.
- DS: pick the COM Port and the DS Type. With a DS, race start, pause and heat reset are controlled from the DS box.
- Phidget: pick the Device, then set its Digital Inputs, relays and Normally Closed Sensors or Relays.

Lap rules (laps, time, minimum lap time) are race settings in the Race Editor, not here.

Page: `track-editor`

### How do I control track power with relays?

Set up the relays on the track's interface: Race Day Setup: Manage > Tracks, Edit (pencil), Interfaces.

- Arduino: give a digital pin the job Relay for main track power, or Relay L1, Relay L2 and so on for each lane.
- Trackmate: tick Has Per-Lane Relays if your board has one relay per lane.
- If power is on when it should be off, change Normally Closed Relays.

During a race: Race Director > Track Power > Main Power On / Main Power Off, or Lane N Power On / Off. These are greyed out if your interface has no such relay.

Page: `track-editor`

### How do I change lane colours or add a lane?

Open Race Day Setup: Manage > Tracks, select the track and click Edit (pencil).

In the Lane editor:
- Add a lane with the + button. Remove one with its delete (bin) button.
- Set each lane's colours with Background and Foreground.
- Set the lane length too.

Lanes are part of the track, so every race on that track uses them.

Page: `track-editor`

### How do I make a timed race or a race over a number of laps?

Open Race Day Setup: Manage > Races, select the race and click Edit (pencil). Go to Scoring.

- Timed race: set Finish Method to Timed and fill in Time (seconds). For example 180 is 3 minutes per heat. 0 means no time limit.
- Lap race: set Finish Method to Lap and fill in Lap Count.

Allow Finish decides what happens when time is up: stop at once, let cars finish, or allow one more lap.

Heat Ranking ranks each heat (Lap Count, Fastest Lap or Total Time). Overall Ranking ranks the whole race.

Page: `race-editor`

### What heat rotation types are there?

Set it in Race Editor > Heats > Heat Rotation Type:

- Round Robin: every driver races on every lane.
- Friendly Round Robin: like Round Robin, but the first driver to sit out and come back in is the lowest seed.
- European Round Robin: uses the European lane order (odd lanes up, then even lanes down).
- Custom Round Robin: you type the Lane Sequence yourself.
- Single Heat: drivers are spread over as few heats as possible, one run each.
- Single Heat (Solo): one driver per heat, on one lane.
- Single Heat (Solo All Lanes): one driver at a time, running on every lane.
- Single Heat (Solo All Lanes Accumulate): the same, but laps on all lanes are added together.
- Custom Rotation Set: your own schedule from the Asset Manager.

Heat Times Through repeats the rotation. Reverse Heats runs the heats in reverse order.

Page: `race-editor`

### What does Heat Times Through mean?

Heat Times Through is in Race Editor > Heats. It is how many times the whole heat rotation is run.

Only in a practice, 0 means unlimited: the rotation repeats until you stop. The easy way to set that is the Practice Format card: Keep going until I stop it.

With 1, every driver runs the rotation once, for example once on each lane in a Round Robin. With 2, the full set of heats is run twice, so each driver gets every lane twice.

It does not apply to Step-Up races.

Page: `race-editor`

### What does Cars stay in their lanes (IROC) mean?

Cars stay in their lanes (IROC) is a switch in Race Editor > Heats. The cars stay on their lane for the whole race, and the drivers rotate through the lanes. So every driver races every car. This is fair when the club supplies the cars.

When it is on, a Lane cars box appears on Race Day Setup. Click it to pick the car for each lane. The results show which driver raced which car. To change a car between heats on Race Day, use Race Director > Slotcars….

Page: `race-editor`

### How do I score a race with points?

Open the race in the Race Editor (Manage > Races, Edit). In Scoring, set Overall Ranking to Points.

Then open Points Scoring and fill in:
- Heat Position Points: points for each place in a heat.
- Overall Bonuses and Heat Bonuses: extra points.

Points Scoring shows Not a Points Race until Overall Ranking is Points.

Points for a season championship are a different section: Season Points.

Page: `race-editor`

### How do I run a season championship with points over many race nights?

1. Make the season: Race Day Setup: Manage > Seasons, click Add (+), type a Season Name. Races to Drop (per driver) drops each driver's worst races. 0 counts all races.
2. Set the points per place in each race you use: Race Editor > Season Points (Overall Position Points, Heat Position Points).
3. On race night, pick the season in the season selector on Race Day Setup before Start Race.

See the standings in the Season Editor (Season Standings, Race Points Breakdown) or Race Day: Windows > Season Results. Forgot to pick the season? In the Season Editor, click Edit, then Add Finished Race.

Page: `season-editor`

### How do I run qualifying and then a final?

Use an event. An event runs several races one after the other.

1. Make each race in the Race Editor, for example "Qualifying" and "Final".
2. Open Race Day Setup: Manage > Events, click Add (+) and type an Event Name.
3. Under Race Sequence, click Add Race for each race in order.
4. Set Max Drivers for each race. For example 4 on the Final keeps the top 4 from qualifying. ∞ means everyone goes through.
5. Auto Advance Time (seconds) starts the next race by itself. 0 means you start it yourself.

To run it, pick the event in the race selector on Race Day Setup. Each race is seeded by the results of the race before.

Page: `event-editor`

### How do I run a team or endurance race?

1. Make the teams: Race Day Setup: Manage > Teams, click Add (+), type the TEAM NAME and add drivers under TEAM MEMBERS.
2. Set the rules in Race Editor > Teams: Heat Lap Limit, Heat Time Limit (seconds), Overall Lap Limit, Overall Time Limit (seconds) and Require Pit Stop to Change Driver.
3. For a long race, use a Timed race (Scoring) and add fuel if you like (Analog Fuel or Digital Fuel).
4. On Race Day Setup, add the team (not its drivers) to the Racing list.

During the race, pick who is driving from the team name on the race screen. With Require Pit Stop to Change Driver on, the car must be in the pit lane to swap.

Page: `team-editor`

### How do I set up a fuel race?

Open the race in the Race Editor (Manage > Races, Edit). The factory Fuel Race is a ready example.

- Analog track: switch on Enable Analog Fuel. Set Usage Type (Linear, Quadratic, Cubic or Custom Curve), the fastest and slowest lap times, Capacity, Start Level (%), Refuel Rate (%/s), Pit Stop Delay (s) and Out of Fuel Action (Do not count laps, End heat or Power Stutter).
- Digital track: switch on Enable Digital Fuel. This only works if the track has digital fuel hardware (voltage sensors) set up in the Track Editor. Analog fuel is locked on such a track.

Cars refuel by stopping in the pit lane, so the track needs pit sensors (Pit In / Pit Out) on its interface.

Page: `race-editor`

### The power went off during a race. How do I carry on? (saved race, auto save)

RC AI saves the race by itself when a heat ends and when you pause it.

After a restart, go to Race Day Setup, pick the same race and click Start Race. RC AI asks: "An auto-save exists for this race. Do you want to load it?" Say yes to carry on from there.

You can also open any saved race with Race Day Setup: File > Load Race. On Race Day you can save by hand with File > Save.

When a race finishes, its auto-save is removed.

Page: `raceday-setup`

### How do I back up my data or move RC AI to a new PC?

Back up the database: Race Day Setup: Manage > Databases. Select the database and click Export Database. This saves one .zip file with drivers, tracks, races, seasons and results.

On the new PC: install RC AI, open Manage > Databases, click Import Database, pick the .zip and give it a name. Then select it and click Use Database.

App settings are separate: File > Export Settings saves them to a file, and File > Import Settings loads them.

Copy Database makes a spare copy on the same PC.

Page: `database-manager`

### How do I export or print race results?

On the Race Day screen, open the File menu:
- Export to CSV: a spreadsheet-friendly text file.
- Export to Excel: an .xlsx file. You can use your own Excel template in Options > Customize UI (Custom Excel Template).
- Export PDF: a PDF report to print or share.

Past races: File > Race History, on Race Day or on Race Day Setup.

Page: `raceday`

### How do I change the language?

On Race Day Setup, open Options > Language and pick your language.

RC AI is available in English, German, Spanish, French, Italian, Dutch and Portuguese.

Page: `raceday-setup`

### How do I change voice callouts and sounds?

Sounds are set in three places:
- Voice and volume for the whole app: Options > Customize UI > Audio Settings. Here you set Master Volume, Text-to-Speech Voice, Speech Speed, Speech Pitch, Voice Volume and Pause Between Announcements. Use Test Voice to hear it.
- Sounds of one race (start, flags, finish and so on): Race Editor > Audio.
- Personal sounds for a driver (lap sound, best lap and so on): Driver Editor > AUDIO CONFIGURATION.

Upload your own sound files in Manage > Assets first, then pick them in these editors.

Page: `ui-editor`

### Can drivers see their own lane on a phone or tablet? (driver station)

Yes. A Driver Station is a screen for one lane.

On the race computer, open it from Race Day: Windows > Drivers Station, then pick the lane.

On a phone or tablet on the same network, open the RC AI address of the race computer followed by /driver-station/ and the lane number, for example /driver-station/1. If your race screen has a lane QR code (DRIVER STATION), scan it to open that lane.

Change how the Driver Station looks in the Layout Editor. Use the Driver Station template.

Page: `driver-station`

### How do I change what the race screen looks like?

Each race picks its screen layout: Race Editor > General > Layout. The factory races use the RC AI layout, the Practice layout and the Fuel layout.

To change a layout, open the Layout Editor: Race Day Setup: Manage > Layouts. Click Edit (pencil), then move, resize or add widgets.

To make a new one, click Add (+) and choose a template (RC AI, Practice, Fuel, Driver Station) or Empty Layout. This is also how you get back a default layout you deleted.

Page: `layout-editor`

### What do the toolbar buttons do? (Edit, Add, Copy, Delete, Import, Export, Undo icons)

Every editor (Races, Tracks, Drivers, Teams, Slotcars, Layouts and more) has the same row of icon buttons at the top right, next to the page title. There is no three-dots menu. Point at an icon to see its name.
- Pencil: Edit (Cmd/Ctrl+E). Click it before changing anything. It turns into a check mark: Done Editing.
- Curved arrows: Undo (Cmd/Ctrl+Z) and Redo (Cmd/Ctrl+Shift+Z).
- Two sheets: Copy (duplicate the selected item).
- Plus (+): CREATE NEW.
- Arrow pointing down: Import (load a file).
- Arrow pointing up: Export (save to a file).
- Bin: DELETE.
- Layout Editor only: Reset Layout to Defaults (circular arrow) and Clear All Widgets (bin with lines).
- Bug: Report a Bug. Light bulb: Help Tutorial. Book: Help Center. The assistant's mascot picture: AI Assistant.

Not every editor shows every button.

### How do I export or import a layout?

Open the Layout Editor: Race Day Setup: Manage > Layouts. Pick the layout in the list at the top.
- Export: click the arrow pointing up (Export Layout) on the toolbar at the top right. RC AI saves the layout as a JSON file. There is no three-dots menu.
- Import: first click Edit (pencil), then click the arrow pointing down (Import Layout) and choose the JSON file. Import only works in edit mode.

To share a layout with another club, export it here and send them the file; they import it in their Layout Editor.

Page: `layout-editor`

### What is a layout? What happened to themes?

A layout is the design of a race screen: which widgets are shown (lane columns, leaderboard, timer, heat list, flags) and where. Every race uses one layout, chosen in the Race Editor under General > Track and look > LAYOUT, for example RC AI, RC AI (Practice), RC AI (Fuel) or one you made.

Themes are gone. What a theme used to do is now split: the screen design is the layout (Manage > Layouts), and the flag, start lamp and fuel images and the race sounds are set per race in the Race Editor under Images and Audio.

Page: `layout-editor`

### Can you make me a layout? I want a cool 4 lane layout

I can't build a layout for you yet, but it's quick to do yourself in the Layout Editor (Manage > Layouts):
1. Click Add (+) and pick a template: RC AI, Practice, Fuel, Driver Station or Empty Layout. The templates already fit your track's lanes.
2. Or copy a layout you like with Copy (two squares) and change the copy.
3. Click Edit (pencil), drag widgets from the Widget Library onto the canvas, and change a selected widget in Widget Configuration.
4. Click Done Editing, then choose the layout for your race in the Race Editor under General > Track and look > LAYOUT.

Got a layout file from someone else? Click Edit, then Import (arrow pointing down).

Page: `layout-editor`

### Does RC AI support a parallel port track interface?

No. RC AI doesn't support parallel port interfaces. It works with these lap counters, added in the Track Editor under Interfaces: Arduino (Uno or Mega boards, home-built or bought), Trackmate, Phidget and DS timing systems. If your old setup used a parallel port, an Arduino wired to your existing sensors is the usual replacement.

Page: `track-editor`

### What exactly does Drift Time do?

Drift Time (Race Editor > General, in seconds, 0.5 by default) is how long after the track power goes off (a pause, a yellow flag or the end of a heat) a car coasting over the start/finish sensor still gets its lap counted. Such a lap gets a DRIFT mark in the lap column and plays the drift sound. Make it longer if your cars often coast over the line just after the power is cut, shorter if laps are counted that shouldn't be.

Page: `race-editor`

### My timing hardware (lap counter) doesn't work. What do I check?

Open the Track Editor (Manage > Tracks) and check in this order:
1. Under Interfaces, is your lap counter there and does it show Connected? If not, check the USB cable and pick the right COM Port.
2. Drive a car over a sensor and watch that lane's pin light up. No flash: check the wiring and that the pin is set to the right lane (Lap L1, L2…).
3. It flashes but no lap counts? Check in the Race Editor under General that the race uses this track.
4. Laps count twice or not at all on one lane: try the Normally Closed sensor switch and the Debounce time.

On the Track Editor, the assistant's "Laps not counting? Fix it with me" and "Connect my lap counter with me" buttons walk you through this step by step.

Page: `track-editor`

### Why does a race show a lock or warning icon on Race Day Setup, and why is Start Race disabled? (read-only, ignored settings, duplicate to run)

A lock icon (`Read-Only`) means the race is locked against direct edits, and a warning icon (`Ignored Settings`) means some saved options aren't supported on the current track or database setup.

If a race cannot be launched directly as configured (`can_run = false`), **Start Race** and **Demo Race** are disabled and RC AI shows a **Duplicate to Run** button (`content_copy`) in the race summary header and bottom footer. Click **Duplicate to Run** to make an editable, runnable copy.

Page: `raceday-setup`

### How do I switch release channels (Alpha / Beta / Official), change the Server IP/Port, or enter the Director Password?

On **Race Day Setup**:
- **Server connection & Director login:** Open **Options > Server** (or click **Server** on the startup splash screen if disconnected) to change the server IP/port or enter the **Director Password** when server authentication is turned on.
- **Updates & channels:** Open **Options > Check for Updates** to switch between **Alpha**, **Beta**, and **Official** channels or check manually. When an update is found, the top banner lets you **Install Now**, **Install Later**, or **Skip Version** (or confirm a downgrade if moving from Alpha/Beta back to Official).

Page: `raceday-setup`
