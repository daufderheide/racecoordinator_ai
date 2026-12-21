# RC AI Walkthroughs

Step-by-step answers for common tasks. Menus are on the Race Day Setup page (File, Manage, Options, Help) unless a step says Race Day.

### How to run your first race (new install, first time setup)
1. Open RC AI. It starts on Race Day Setup. A new database already has a 4-lane track called The Heights, sample drivers and the races Time Based, Lap Based, Fuel Race and Practice.
2. Manage > Tracks. Click Edit (pencil). Set the Track Name and lanes in the Lane editor. Under Interfaces click + next to Arduino, DS, Phidget or Trackmate and pick the COM Port. Click Done Editing (check mark). Changes save by themselves.
3. Manage > Drivers. Click Add (+) for each driver, type the Name, then Done Editing.
4. Back on Race Day Setup, open the race selector and pick a race, for example Time Based.
5. If you made your own track: click the pencil next to the race, Edit, set General > TRACK to your track, Done Editing.
6. Move drivers from Available to Racing: double-click a name or drag it. Drag inside Racing to change the order.
7. Click Start Race. On the Race Day screen use Race Director > Start/Resume Heat.
8. No track hardware yet? Click Demo Race instead.
Pages: `raceday-setup`, `track-editor`, `driver-editor`, `raceday`

### How to try RC AI without a track (Demo Race, test mode)
1. On Race Day Setup pick any race in the race selector.
2. Add at least one driver to Racing (double-click a name in Available). Demo Race stays greyed out until Racing has a driver.
3. Click Demo Race. RC AI makes up the laps, so no track, sensors or Arduino are needed.
4. On Race Day use Race Director > Start/Resume Heat to run the heats.
5. To change how fast the fake cars are: Options > Demo Configuration (Min Lap Time, Max Lap Time, pit and reaction times). Reset Defaults puts them back.
Demo races are marked DEMO in Race History and do not count for ELO rankings.
Pages: `raceday-setup`, `raceday`

### How to set up a practice session (free practice)
A practice session is a race with the Practice switch on.
1. Quick way: on Race Day Setup pick the race called Practice and click Start Race. Adding drivers to Racing is optional: lanes without one are called Lane 1, Lane 2 and so on.
2. To make your own: Manage > Races. Pick Practice and click DUPLICATE (copy button), or click Add (+) for an empty race.
3. Click Edit (pencil) and type a NAME.
4. In General > Options turn on Practice. This also turns off Use for driver rankings.
5. In General > Track and look set TRACK, and set LAYOUT to RC AI (Practice).
6. In the Practice Format card choose One never-ending session, or Timed sessions. For timed sessions set Session time, the break, and Number of sessions or Keep going until I stop it.
7. Click Done Editing (check mark). Pick the new race on Race Day Setup.
If the Practice race was deleted, see How to restore deleted default races.
Pages: `race-editor`, `raceday-setup`

### How to create a timed race or a lap race (race for minutes or laps)
1. Manage > Races (or the pencil next to the selected race on Race Day Setup).
2. Click Add (+) for a new race, or pick a race and click Edit (pencil). Type a NAME.
3. General > Track and look: choose the TRACK.
4. Scoring > HEAT SCORING > Finish Method:
   - If you want a race for a set time: choose Timed and enter Time (seconds), e.g. 180 for 3 minutes per heat.
   - If you want a race to a number of laps: choose Lap and enter the Lap Count.
5. Heats > Heat Rotation Type: Round Robin gives everyone every lane. Heat Times Through repeats the rotation.
6. Scoring > Overall Ranking decides the winner (Lap Count, Fastest Lap, Total Time, Average Lap or Points).
7. Click Done Editing (check mark). Changes also save as you go.
8. On Race Day Setup pick the race, add drivers, click Start Race.
The default races Time Based (60 s heats) and Lap Based (15 laps) are ready-made examples.
Pages: `race-editor`, `raceday-setup`

### How to choose a race format (which race type do I need?)
Every format is a race made in Manage > Races (Race Editor).
- If drivers just want to run laps: Practice race. General > Practice on.
- If heats last a fixed time: Scoring > Finish Method = Timed.
- If heats end after a number of laps: Scoring > Finish Method = Lap.
- If the winner is decided by points per heat: Scoring > Overall Ranking = Points, then set Points Scoring.
- If points add up over many race nights: make a season (Manage > Seasons) and set Season Points in the race.
- If there are too many drivers for one heat set: Groups > Enable Groups (Max Groups, Min Advancing).
- If qualifying leads to a final: make each race, then chain them in Manage > Events.
- If drivers share a car as a team: make teams in Manage > Teams, set rules in the race's Teams section.
- If cars must pit for fuel: Enable Analog Fuel or Enable Digital Fuel.
- If too many crashes should be penalised: Enable Crash and Learn.
Pages: `race-editor`, `event-editor`, `season-editor`, `team-editor`

### How to set up a points race and a season championship
Points race (points decide one race):
1. Manage > Races, pick the race, click Edit (pencil).
2. Scoring > OVERALL SCORING > Overall Ranking = Points. The Points Scoring section stops showing Not a Points Race.
3. In Points Scoring set Heat Position Points and any Overall Bonuses or Heat Bonuses (Fastest Lap, Led most laps...).
Season championship (points over many race nights):
4. In the same race open Season Points: set OVERALL POSITION POINTS (+ Add Position for more places) and HEAT POSITION POINTS if wanted. Click Done Editing.
5. Manage > Seasons, click Add (+), type the Season Name. Races to Drop (per driver) drops each driver's worst results (0 counts all).
6. On race day: on Race Day Setup choose the season in the season selector before Start Race. None (No Season) means the race does not count.
7. Standings: Season Editor > Season Standings, or Race Day > Windows > Season Results. A race already run can be added with Add Finished Race.
Pages: `race-editor`, `season-editor`, `raceday-setup`

### How to run an event: qualifying races then a final
1. Make each stage as its own race in Manage > Races, for example a Qualifying race and a Final race.
2. Manage > Events, click Add (+), type the Event Name.
3. Under Race Sequence click Add Race and pick the first race. Repeat for each stage. They run top to bottom; drag to reorder.
4. Max Drivers on a stage limits how many go through: the best finishers of the stage before are kept (for example top 4 to the final). Leave it unlimited to keep everyone.
5. Auto Advance Time (seconds) lets the next race load by itself after a race ends.
6. Click Done Editing (check mark).
7. On Race Day Setup open the race selector: events are listed with the races. Pick the event, add all drivers to Racing, click Start Race.
The next race is seeded from the standings of the race before.
Pages: `event-editor`, `race-editor`, `raceday-setup`

### How to create a team and run a team or endurance race
1. Manage > Teams (or the Teams button above Available on Race Day Setup).
2. Click Add (+), type the TEAM NAME. Click a driver under Available Drivers to add them to TEAM MEMBERS. Drag to set the order. Click Done Editing.
3. Manage > Races, Add (+) or Edit an existing race.
4. Endurance: Scoring > Finish Method = Timed with a long Time (seconds), e.g. 3600 for one hour.
5. Teams section: Heat Lap Limit / Heat Time Limit (seconds) cap one driver's stint; Overall Lap Limit / Overall Time Limit cap the whole race. Turn on Require Pit Stop to Change Driver if swaps must happen in the pit lane.
6. For fuel and pit stops also Enable Analog Fuel or Enable Digital Fuel.
7. Click Done Editing. On Race Day Setup add the team (not its drivers) to Racing and click Start Race.
A driver can be in several teams but can race only once in the same race.
Pages: `team-editor`, `race-editor`, `raceday-setup`

### How to set up a fuel race (pit stops, refuel)
1. Quick way: pick the default race Fuel Race on Race Day Setup.
2. Own race: Manage > Races, pick a race, click Edit (pencil). Check General > TRACK is the track you race on.
3. Pick the fuel type:
   - If your track has no digital fuel hardware: turn on Enable Analog Fuel.
   - If the track has digital fuel hardware (voltage sensors set in the Track Editor): turn on Enable Digital Fuel. Analog Fuel is then locked.
4. Set Usage Type, Capacity, Start Level (%), Refuel Rate (%/s), Pit Stop Delay (s) and Out of Fuel Action.
5. Set General > LAYOUT to RC AI (Fuel) to see fuel gauges.
6. Refuelling needs pit sensors: in the Track Editor give pins Pit In / Pit Out, or set Lap Pin Pit Behavior so the lap sensor also counts as the pit.
7. Click Done Editing.
Pages: `race-editor`, `track-editor`

### How to connect an Arduino lap counter
1. Plug the Arduino into the PC with USB. It needs the Race Coordinator sketch (RC AI v2.1 or the old Race Coordinator 1.0 sketch).
2. Manage > Tracks, pick your track, click Edit (pencil).
3. Under Interfaces click + next to Arduino (the default track already has one).
4. Main Configuration: Board Type (Arduino Uno or Arduino Mega), COM Port. The status badge turns Connected when it talks to the board.
5. Digital Pins: give each sensor pin its job, e.g. Lap L1, Lap L2. Relays: Relay (main power) or Relay L1. Also Call Button, Pit In L1 and more.
6. Test: pass a car over a sensor. The small badge next to that pin lights up.
7. If a sensor seems backwards, toggle Normally Closed Lane Sensors. Debounce Time filters electrical noise.
8. Click Done Editing (check mark).
If the badge says Disconnected: check the USB cable, choose another COM Port, and make sure no other program uses the port.
Pages: `track-editor`

### How to connect a Trackmate, Phidget or DS lap counter
1. Manage > Tracks, pick your track, click Edit (pencil).
2. Under Interfaces click + next to the interface you have, then follow its branch:
- If Trackmate: choose the COM Port and wait for Connected. Set Debounce (1-4). Open Read / Write Configuration to map sensor channels (Lap: L1, Lap: L2...). Use the Relay and Master Relay buttons there to test power. Turn on Has Per-Lane Relays only if you have a relay per lane.
- If Phidget: choose the Device (the Phidget22 drivers must be installed). Map Digital Inputs to lap sensors and Digital Outputs / Relays to power.
- If DS (DS-030, DS-200, DS-200B, DS-300, DS-300RC): choose the COM Port and the DS Type. Lane Sensors light up when a car passes. Race start, pause and heat reset are then done with the buttons on the DS unit.
3. If a sensor or relay works backwards: toggle Normally Closed Sensors or Normally Closed Relays.
4. Click Done Editing (check mark).
Pages: `track-editor`

### How to set up track power relays (power cut, lane power)
1. Wire the relay to your interface, then Manage > Tracks, pick the track, Edit (pencil).
2. Tell RC AI which output drives it:
   - If Arduino: in Digital Pins set the pin to Relay (main power) or Relay L1, Relay L2... (one per lane).
   - If Trackmate: turn on Has Per-Lane Relays if you have lane relays; test with Relay and Master Relay in Read / Write Configuration.
   - If Phidget: map Digital Outputs / Relays.
3. Test: on Arduino click the small badge next to the relay pin to switch it.
4. If power is on when it should be off (and off at green): toggle Normally Closed Relays.
5. Click Done Editing (check mark).
6. During a race: Race Day > Race Director > Track Power > Main Power On / Main Power Off or Lane N Power On / Off. Greyed out items mean the interface has no relay of that kind.
Pages: `track-editor`, `raceday`

### How to add, edit and delete drivers
1. Manage > Drivers (or the Drivers button above Available on Race Day Setup).
2. Add: click Add (+) on the toolbar, type the Name (and Nickname if wanted), click Done Editing (check mark).
3. Edit: pick the driver in the selector at the top, click Edit (pencil), change Name, Nickname, picture, Labels or AUDIO CONFIGURATION (their lap sounds and voice). Changes save as you go; click Done Editing.
4. Delete: pick the driver, click DELETE (bin) and confirm. The driver is gone from this database.
5. Many drivers at once: use the import and export buttons on the toolbar.
6. Shortcut: on Race Day Setup Ctrl+click (Cmd+click on Mac) a driver to edit them.
Choosing who races today is not done here: move drivers to Racing on Race Day Setup.
Pages: `driver-editor`, `raceday-setup`

### How to add a slotcar and give it to a racer
1. Manage > Slotcars (marked Preview).
2. Click Add (+). Fill in Name, Brand / maker, Class, Scale and Setup; add your own fields with Manage fields. Click Done Editing (check mark).
3. On Race Day Setup, once at least one car exists, each racer in Racing shows a car icon (Pick a slotcar).
4. Click the icon, choose the car and click Save. For a team pick One car for the team or A car per driver. No car clears it.
5. Picks are remembered for next time.
6. Results per car: Slotcar Editor > Car Stats button.
If the race has Heats > Cars stay in their lanes (IROC) on, you pick one car per lane instead.
Pages: `car-editor`, `raceday-setup`, `car-stats`

### How to fix laps not counting or double laps
- If no laps count at all: Manage > Tracks, open the track. Is the interface status Connected? If Disconnected: check USB and COM Port. If Connected: pass a car over the sensor and watch its pin badge. No flash: check wiring and that the pin is set to Lap L1, L2... A flash but no lap: check the race uses this track (Race Editor > General > TRACK).
- If only the first crossing is missing: Start Behind Sensor (Start Method) is on, so the first pass is the start, not a lap.
- If fast laps are dropped: laps quicker than Minimum Lap Time (Race Editor > General > Lap filters, default 3 s) are ignored. Lower it below your fastest real lap.
- If one pass gives two laps: raise Minimum Lap Time, and raise Debounce Time (Arduino) or Debounce (Trackmate).
- If a sensor counts all the time or never: toggle Normally Closed Lane Sensors / Normally Closed Sensors.
- To fix the count now: Race Day > Race Director > Adjust Lap Sections/Time.
Pages: `track-editor`, `race-editor`, `raceday`

### How to restore deleted default races or start over (factory reset)
Deleted Practice, Fuel Race, Time Based or Lap Based races do not come back by themselves.
1. Manage > Databases.
2. Pick one way:
   - If you want to keep your current data: click Add (+) and give a name. A new database is made with all factory races, the default track and sample drivers, and it becomes the active one. Your old database stays in the list; select it and click Use Database to go back.
   - If you want to wipe everything: first back up (select the database, Export Database). Then select it, click Reset to Factory and confirm both warnings. All drivers, tracks, races and assets in it are replaced.
3. Only one race missing? Make it again in Manage > Races: Add (+), set it up, and for practice turn on Practice.
A deleted screen layout is made again in Manage > Layouts with Add (+) and its template.
Pages: `database-manager`, `race-editor`

### How to back up RC AI and move it to a new PC
On the old PC:
1. Manage > Databases. Select your database and click Export Database. Save the .zip (drivers, tracks, races, results and assets).
2. Optional: File > Export Settings saves app settings as a .json file.
3. Copy the files to a USB stick or cloud drive.
On the new PC:
4. Install RC AI and open it.
5. Manage > Databases, click Import Database, pick the .zip, type a name and click OK. The imported database becomes the active one.
6. Optional: File > Import Settings and pick the .json.
7. Manage > Tracks: check the COM Port of your interface, it is often different on a new PC.
To switch between databases later: select one and click Use Database.
Pages: `database-manager`, `raceday-setup`, `track-editor`

### How to export race results (CSV, Excel, PDF)
1. During or after a race, on the Race Day screen open File.
2. Choose Export to CSV, Export to Excel or Export to PDF.
For an older race:
3. On Race Day Setup: File > Race History.
4. Search or pick the race, click Open Race. It opens on the Race Day screen.
5. Use File > Export to CSV, Export to Excel or Export to PDF there.
Race History also has Export Package to share a whole race file.
The look of the Excel file can be changed with a template in Options > Customize UI.
Pages: `raceday`, `raceday-setup`

### How to change a race's screen layout
Pick a different screen for a race:
1. Manage > Races, pick the race, click Edit (pencil).
2. General > Track and look > LAYOUT: choose a layout, e.g. RC AI, RC AI (Practice), RC AI (Fuel) or one you made.
3. Click Done Editing. The next race uses that screen.
Make or change a layout (Layout Editor):
4. Manage > Layouts (also in Race Day > Manage > Layouts).
5. New layout: click Add (+), choose a template (RC AI, Practice, Fuel, Driver Station or Empty Layout) and create it.
6. Click Edit (pencil). Drag widgets from the Widget Library onto the canvas. Click a widget to move or resize it and change it in Widget Configuration.
7. Click Done Editing, then pick the layout in the race as in step 2.
Tip: copy a layout (DUPLICATE) before big changes so you keep the original.
Pages: `race-editor`, `layout-editor`

### How to use a phone or tablet as a driver station
A driver station is a screen for one lane.
1. Start the race on the PC (Start Race or Demo Race).
2. On the PC: Race Day > Windows > Drivers Station > Lane 1 (or another lane) opens that lane's screen.
3. On a phone or tablet on the same network: open the web browser and go to the PC's address with /driver-station/ and the lane number, e.g. http://192.168.1.20:7070/driver-station/2 (7070 is the default port; use the address and port the RC AI page uses).
4. If your race screen layout shows a lane QR code, scan it: it opens the same page.
5. Tap the screen once so the phone may play sounds. On an iPhone turn off the silent switch.
6. Change the look in Manage > Layouts with the Driver Station template.
Windows > Drivers View shows one driver instead of one lane.
Pages: `driver-station`, `raceday`, `layout-editor`
