# Track Editor

The **Track Editor** is the central configuration interface for modeling your physical slot car track, customizing lane dimensions and colors, and establishing communication with your timing hardware, relays, sensors, and visual lighting systems.

Race Coordinator AI features an advanced multi-interface architecture that allows multiple timing and control controllers (**Arduino**, **Trackmate**, **Phidget**, and **DS**) to run concurrently on a single track.

---

## Overview & Auto-Saving

The Track Editor provides a unified interface for selecting, viewing, configuring, and testing your slot car tracks:

- **Track Selector**: Located in the top header next to the page title, this dropdown lists all configured tracks and allows you to quickly switch between tracks.
- **Read-Only Mode**: By default, opening the editor displays track properties, lane layouts, and hardware interfaces in read-only mode. Form inputs, lane management, and interface editing controls are locked to prevent accidental modifications.
- **Edit Mode**: Clicking the **Edit** (pencil) icon on the toolbar unlocks all configuration controls, lane reordering, and hardware interface editing. While in Edit Mode, the track selector dropdown is locked to prevent accidental navigation away from unsaved edits.
- **Continuous Auto-Save**: As you make changes (renaming, adjusting lane dimensions, reordering lanes, modifying pin assignments), your edits are automatically saved to the server in the background without dropping out of Edit Mode.
- **Exiting Edit Mode**: Clicking the **Done Editing** (checkmark) icon validates your changes, ensures all edits are persisted, and returns the editor to Read-Only Mode.
- **Discarding Changes**: If you attempt to leave the editor with unsaved or invalid changes, the unsaved changes dialog prompts you to confirm. Discarding changes reverts all edits back to the last-saved version and restores Read-Only Mode.

### Finding your way {: #section-menu }

The Track Editor works like the [Race Editor](race-editor.md): the track name, the saved tracks and a section menu sit in the left column, and the settings are cards on the right, in two groups:

- **Track:** General (sections and scale) and Lanes.
- **Hardware:** Add interface, then one card for each interface on the track, such as **Arduino 1**. Here you map pins and channels to track behaviors, set up addressable RGB LED strips, and test sensors and relays in real time.

Each card shows a one-line summary in its header; click the header to fold the card open or closed. Click a section in the menu to open it and scroll to it; every interface has its own entry in the menu.

The **Saved Tracks** list under the track name shows all your tracks. Click a track to open it; if you have unsaved changes, you are asked first. With more than six tracks a filter box appears, and the list folds away to one line like the section menu.

Use the **«** button at the top of the left column to fold it into a slim rail and give the cards the full width; **»** brings it back. Every editor with a section menu remembers this choice.

All modifications made in the Track Editor are **automatically validated and saved in real time**. If an invalid configuration is detected (such as a blank track name, duplicate name, or an unassigned required pin), saving is temporarily halted and visual warning indicators highlight the fields requiring correction.

---

## General Track Configuration {: #track-settings }

The track name at the top of the left column and the **General** card define the foundational properties of your layout:

### Track Name
The unique identifier for your track across the Race Coordinator AI database. Each track must have a distinct name.

### Number of Track Sections
Defines the number of discrete segments into which your track is divided. This setting serves two distinct purposes:

1. **Partial Lap Scoring at Heat End**:
   - Setting this value to **100** (the factory default) represents a percentage-based breakdown, allowing race directors to award partial laps with two decimal places of precision (e.g., $14.65$ laps) based on where a car stops at the end of a timed heat.
   - If you place physical marker posts or tape lines along your track, set this number to match your physical marker count (e.g., 20 markers around a 60-foot circuit). When a heat ends, race marshals record the nearest marker number passed by each car to assign precise partial lap scores.
2. **Split / Sector Timing**:
   - When track interfaces are configured with sector/split timing sensors, this setting determines the expected sector division around the layout.

### Track Scale
Select the physical scale of your track from the dropdown menu:

- **1:1 (Full Scale)**
- **1:24 Scale** (Large commercial / hard-body slot cars)
- **1:32 Scale** (Standard club / ready-to-run slot cars, Carrera, Scalextric, Policar)
- **1:43 Scale** (Compact analog and digital layouts)
- **1:64 Scale (HO)** (HO scale slot cars, AFX, Auto World, Tyco)

!!! info "Scale Speed Telemetry"
    Race Coordinator AI uses the **Track Scale** in combination with each individual **Lane Length** to calculate authentic scale speeds (in Miles Per Hour or Kilometers Per Hour) displayed on telemetry leaderboards, driver station screens, and XLS race exports.

---

## Lane Configuration {: #lane-configuration }

The **Lanes** card allows you to customize the geometry, starting grid order, and visual styling of every lane on your track. The lanes sit side by side; each lane shows its number and length on the lane's own colors, with the two color pickers below.

### Adding and Deleting Lanes
- **Add Lane (`+`)**: Click the **`+`** button in the **Lanes** card header to append a new lane. Race Coordinator AI dynamically provisions default background and foreground contrast colors for each added lane.
- **Delete Lane**: Click the red delete button (<span class="material-icons">delete</span>) on any lane to remove it. When a lane is deleted, all hardware interfaces automatically re-index and prune obsolete channel bindings.

### Drag-and-Drop Lane Reordering
In Edit Mode, grab the drag handle (<span class="material-icons">drag_indicator</span>) of any lane and drag it to a new place in the order. Reordering lanes immediately updates heat rotation grids, driver station lane indices, and scoreboard positions without losing length or color settings.

### Lane Length (Feet / Meters)
Enter the physical centerline length of each lane in **feet**. 

On road courses or tracks without equalized crossover bridges, inside lanes are physically shorter than outside lanes. Entering precise physical lengths for each individual lane ensures that:
- Scale speed calculations (MPH / KPH) are accurate for every lane.
- Lap distance and fuel burn metrics reflect true physical distance traveled.

!!! tip "Metric Conversion Reference"
    If your track was measured in meters, convert to feet using:
    
    $$\text{Length (feet)} = \text{Length (meters)} \times 3.28084$$
    
    $$(1\text{ foot} = 0.3048\text{ meters})$$

### Lane Colors (Background & Foreground)
Each lane features two dedicated color pickers:

- **Background Color**: The primary color identifier representing the lane (e.g., Red, White, Blue, Yellow, Orange, Green, Purple, Black). Used across all raceday UI displays, driver station tiles, and leaderboard headers.
- **Foreground Color**: The text and icon contrast color rendered on top of the background color (e.g., White text on Red background, Black text on Yellow background).

!!! note "Hardware Color Synchronization"
    Changing a lane's background color automatically synchronizes with all configured Arduino FastLED RGB strips, updating lane status lights and pit stop refueling indicators to match your physical track lanes.

---

## Hardware Interface Architecture {: #hardware-interfaces }

Race Coordinator AI supports connecting multiple hardware timing and control systems simultaneously.

### Multi-Interface Support
You can combine different hardware controllers on the same track. For example:
- Use a **Trackmate** board for ultra-precise optical lap timing and master track relay switching.
- Simultaneously attach an **Arduino** running the Race Coordinator AI sketch to drive addressable FastLED RGB start light gantries, pit lane refueling bar graphs, and yellow caution flag flashers.
- Connect a **Phidget** digital interface to handle driver call buttons, pit stop sensors, or sector split timing.

### Adding Interfaces & Quick Navigation
In Edit Mode, the **Add interface** card at the top of the **Hardware** group has a button for each interface type: **+ Arduino**, **+ DS**, **+ Phidget** and **+ Trackmate**. Each interface you add gets its own card below, such as **Arduino 1**, with a delete button in its header. Every interface also has its own entry in the section menu; click it to jump straight to that controller's card.

### Live Connection Status Indicators
Each interface card features a prominent real-time status badge:

| Status Badge | Meaning | Action Required |
| :--- | :--- | :--- |
| **Connected** (Solid Green) | Active communication established; data flowing bi-directionally. | Ready for racing and interactive testing. |
| **No Data** (Amber) | Device detected on port, but no telemetry or heartbeat received. | Check baud rate, USB connection, or sketch version. |
| **Disconnected** (Grey / Red) | Hardware not found, port closed, or power disconnected. | Verify COM port selection, USB cable, and board power. |

---

## Supported Hardware Interfaces

In **Track Editor → Interfaces**, Race Coordinator AI supports four primary track hardware interfaces—either standalone or combined together on the same track:

- **Arduino** (DIY Arduino Uno/Mega boards and commercial interfaces such as [Viasue](https://viasue.com/))
- **Trackmate** (Trackmate USB and RS-232 serial timing boards)
- **Phidget** (Phidgets USB/VINT digital and analog I/O and relay boards)
- **DS** (`DS-030`, `DS-200`, `DS-200B`, `DS-300`, and `DS-300RC` timing consoles)

Supported track peripherals and sensors across these interfaces include IR/optical sensors, reed switches, dead strips, track and lane call buttons, master and per-lane power relays, analog indicator LEDs, and addressable FastLED RGB LED strings.

### 1. Arduino Interface {: #arduino-interface }

The **Arduino** interface is the most versatile and extensible timing solution supported by Race Coordinator AI. Using an official Arduino Uno, Mega, or compatible clone, you can manage lap timing, track power relays, call buttons, segment split timing, analog throttle telemetry, and multi-string addressable FastLED RGB lighting.

- **Sketch Compatibility**:
    - **Race Coordinator AI Sketch (`v2.1.0.x`)**: Fully supports all modern capabilities, including multi-string addressable FastLED RGB lighting, voltage dividers, and dynamic status telemetry at `115200` baud.
    - **Legacy Race Coordinator 1.0 Sketch (`v1.0.0.x`)**: Backward-compatible for lap counting, track power relays, and call buttons. When connected to a legacy sketch, addressable RGB LED options are disabled with an informational tooltip.

### Arduino — Main Configuration {: #arduino-main-config }

The Arduino **Main Configuration** expander controls board selection, serial connection, signal filtering, pit behavior, and hardware polarity options:

- **Board Type**: Select **Uno** (14 digital pins 2–13, 6 analog inputs A0–A5; ideal for 2–4 lanes) or **Mega** (54 digital pins 2–53, 16 analog inputs A0–A15; recommended for 6–8 lanes or extensive RGB/split setups).
- **COM Port**: Select the USB serial COM port assigned to your Arduino. The live status badge next to the dropdown glows green when connected.
- **Debounce Time ($\mu\text{s}$)**: Sets pin debounce timing in microseconds ($1\text{ ms} = 1000\,\mu\text{s}$) to ignore electrical noise—typically **100–500 $\mu\text{s}$** for optical/IR sensors and **1000–5000 $\mu\text{s}$** for mechanical switches or dead strips.
- **Lap Pin Pit Behavior**: Lets lane lap sensors perform dual duty for pit refueling without extra pit sensors (`None`, `Pit In`, `Pit Out`, or `Pit In/Out`).
- **Normally Closed Sensors**: Check when optical/IR sensors hold logic HIGH idle and drop LOW when blocked by a car; uncheck for normally-open reed switches or dead strips.
- **Normally Closed Relays**: Check when relays energize to cut track power and de-energize to deliver power (fail-safe power ON when idle/disconnected).
- **Active Low Analog LEDs**: Check when common-anode analog LEDs (start lights, flags, heat leader) turn ON when driven LOW (`0V`) instead of HIGH (`5V`).

### Arduino — Digital & Analog Pin Assignments

Assign each physical digital or analog pin to a track behavior inside the **Digital Pins** and **Analog Pins** expanders:

| Behavior Group | Pin Roles | Description |
| :--- | :--- | :--- |
| **Lap Counting** | `Lap Sensor (Lane 1..N)` | Detects cars crossing the start/finish line. |
| **Power Control** | `Master Relay` | Controls global track power across all lanes. |
| | `Lane Relay (Lane 1..N)` | Controls individual lane power for false starts or out-of-fuel penalties. |
| **Race Control** | `Track Call Button` | Triggers a track-wide caution flag and cuts track power. |
| | `Lane Call Button (1..N)` | Triggers caution flag attributed to a specific driver station. |
| **Timing & Pits** | `Sector / Split (1..N)` | Intermediate timing sensors around the track layout. |
| | `Pit In / Pit Out (1..N)` | Dedicated optical sensors positioned at pit lane entry and exit. |
| **RGB Lighting** | `RGB LED String` | Designates a digital pin as a data line driving an addressable LED strip. |
| **System** | `Unused` / `Reserved` | Unconnected pins or pins handled by custom user sketch extensions. |

!!! tip "Interactive Hardware Testing"
    Beside every assigned pin selector is a **Live Status Badge**. Triggering a physical sensor flashes the badge green for 500ms, and clicking an output relay badge toggles that physical relay on/off to test wiring.

### Arduino — Voltage Dividers & FastLED RGB Lighting

- **Voltage Divider Configuration**: Monitor real-time controller throttle voltage ($0\text{--}5\text{V}$ / readings $0\text{--}1023$) on analog pins. Use **Max Voltage** to set 100% full throttle, **Set Max to Indicator** while holding full throttle, **Reset Max Seen** to recalibrate, and **Link Lanes** to apply calibration across all lanes together.
- **RGB LED String Configuration (FastLED)**: Assign a digital pin to `RGB LED String`, configure **Number of LEDs**, **Brightness** ($0\text{--}255$), **Flash Rate**, **LED Type** (`WS2812B`, `WS2811`, `SK6812`), and **Color Order** (`GRB`, `RGB`, `BGR`), then assign per-LED behaviors such as **Start Lights**, **Flag Status**, **Lane Status / Power**, **Refueling Level Gauges**, **Heat Leader Indicator**, and **Lap Flasher**.

---

### 2. Trackmate Interface {: #trackmate-interface }

The **Trackmate** interface integrates commercial Trackmate timing boards connected via USB or RS-232 serial COM ports.

### Trackmate — Main Configuration {: #trackmate-main-config }

The Trackmate **Main Configuration** expander controls serial connectivity, hardware filtering, and relay/sensor logic:

- **COM Port**: Select the USB or RS-232 serial COM port assigned to your Trackmate controller. The adjacent status badge turns green when connected.
- **Debounce (Levels 1–4)**: Hardware-enforced debounce filtering (`1` lowest to `4` highest) to prevent double lap triggers on fast cars (`2` or `3` is typical for 1:32 and 1:24 slot cars).
- **Lap Pin Pit Behavior**: Enables lap sensors to double as pit refueling triggers (`None`, `Pit In`, `Pit Out`, or `Pit In/Out`) when separate pit sensors are not wired.
- **Normally Closed Sensors**: Inverts lane sensor signal polarity to match optical infrared gantries (`checked`) vs dead strips (`unchecked`).
- **Normally Closed Relays**: Inverts relay polarity so relays energize to cut track power instead of holding power on.
- **Per-Lane Relays**: Enable when your Trackmate controller uses an external 4-channel or 8-channel per-lane relay board rather than a single master relay.

### Trackmate — Read / Write Configuration

The Trackmate **Read / Write** expander lets you map and test physical channels:

- **8 Sensor Channels**: Map hardware sensor channels to lane lap counting, pit stops, or sector splits.
- **Relay Control & Test**: Manually toggle the master relay and individual lane relays from the UI to verify track power wiring.
- **Call Button Input**: Assign a dedicated input channel for track call buttons with a live green activity badge.

---

### 3. Phidget Interface {: #phidget-interface }

The **Phidget** interface integrates industrial Phidgets USB and VINT I/O modules, including InterfaceKit 0/16/16, 8/8/8, and 1014 Relay modules.

!!! warning "Phidget22 Drivers Required"
    Phidget hardware requires the native **Phidget22** libraries on Windows, macOS, or Linux.

### Phidget — Main Configuration {: #phidget-main-config }

The Phidget **Main Configuration** expander selects your discovered board and sets global I/O behavior:

- **Device**: Choose the auto-discovered Phidget board listed by **Device Name**, **Serial Number**, and **VINT Hub Port** (if attached via a Hub). The live status badge turns green when connected.
- **Lap Pin Pit Behavior** (shown when digital inputs are available): Allows lap sensors to trigger pit refueling (`None`, `Pit In`, `Pit Out`, or `Pit In/Out`).
- **Normally Closed Sensors**: Inverts digital input logic so optical/IR sensors trigger when a beam is broken.
- **Normally Closed Relays**: Inverts digital output/relay logic so relays energize to cut track power.
- **Active Low Analog LEDs**: Drives analog indicator and start light outputs LOW (`0V`) to illuminate common-anode LED wiring.

### Phidget — Digital Inputs, Outputs & Analog Sensors

- **Digital Inputs**: Map optically isolated digital inputs to lap sensors, track/lane call buttons, pit sensors, or splits, with live activity indicators.
- **Digital Outputs / Relays**: Map digital outputs or mechanical relays to master track power, individual lane power, start/flag indicators, or physical sirens.
- **Analog Inputs**: Connect analog voltage or current sensors for throttle position telemetry and fuel consumption.

---

### 4. BART Interface (Policar Bluetooth Automated Race Timer) {: #bart-interface }

The **BART** interface connects wirelessly to Policar BART Bluetooth Low Energy (BLE) timing sensors and transponder gantries.

### BART — Main Configuration {: #bart-main-config }

The BART **Main Configuration** expander handles wireless pairing and global lap filtering:

- **Device Name**: Select your Policar BART unit from continuously discovered nearby Bluetooth Low Energy (BLE) devices without COM ports or USB cables. The live status badge shows connection state.
- **Min Lap Time (ms)**: Displays the hardware-layer minimum lap threshold in milliseconds reported by the unit to suppress false or trailing sensor pulses.
- **Lap Pin Pit Behavior**: Configures whether BART lap triggers double as pit refueling events (`None`, `Pit In`, `Pit Out`, or `Pit In/Out`) during fuel races.

### BART — Sensor Channel Configuration

- **Read / Write Sensor Channels (Up to 32)**: Automatically detects available channels from the BART gantry so you can map each channel to lap counting, pit sensors, or lane assignments with live green flash indicators on trigger.

---

### 5. DS Interface {: #ds-interface }

The **DS** interface integrates commercial DS timing boxes (`DS-030`, `DS-200`, `DS-200B`, `DS-300`, and `DS-300RC`) via a serial or USB-to-serial COM port.

### DS — Main Configuration {: #ds-main-config }

The DS **Main Configuration** expander sets the serial connection and DS hardware model:

- **COM Port**: Select the serial/USB COM port connected to your DS timing unit. The live status badge illuminates green when communicating.
- **DS Model Type**: Choose `DS-030` (`4800` baud, single-byte events), `DS-200` (`4800` baud, 21-byte telemetry), `DS-200B` (`57600` baud), `DS-300` (default, `57600` baud with burst deduplication), or `DS-300RC` (`57600` baud). Changing models automatically reconnects at the required baud rate.
- **Hardware-Controlled Operation Notice**: Unlike software-timed interfaces, DS boxes control race start, stop/pause, reset, and heat end directly from their physical console buttons, locking manual start/pause/restart controls in the UI while active.

### DS — Lane Status & Recommended Race Configuration

- **Lane Status Grid**: Displays an 8-lane sensor grid that illuminates solid green for 1 second whenever a car passes a detector on that lane.
- **Infinite Heat Duration**: In Race Editor, configure **Finish Method** as **Timed** with **Infinite Time** (`0`) so the DS box timer authoritatively emits `END_HEAT`. Press **START** on the DS box after heat over to advance to the next heat, **STOP** to pause, and **RESET** to abort or reset the heat.

---

### 6. Demo / Simulation Interface

When testing race formats, custom themes, rotation schedules, or Text-to-Speech audio callouts without physical track hardware attached, you can run races in **Demo Mode**.

- **Realistic Simulated Racing**: The server generates realistic lap times, lap variances, sector split times, and simulated pit stops based on your track's configured lanes and scale.
- **Zero Configuration Required**: Demo mode works immediately on any track layout without assigning hardware pins or serial ports.

---

## Editor Operations & Toolbar

The top toolbar of the Track Editor provides essential management tools:

- **Back**: Returns to the previous view or Race Day Setup.
- **Add Track (+)**: Creates a new track template and enters Edit Mode.
- **Duplicate Track**: Creates an exact copy of the currently selected track under a new unique name. Ideal for creating alternate configurations (e.g., standard racing vs. digital fuel layout) without rebuilding lane dimensions and pin assignments from scratch.
- **Edit / Done Editing (`Cmd/Ctrl+E`)**: Toggles between Read-Only Mode and Edit Mode. When exiting Edit Mode, changes are validated and persisted.
- **Expand / Collapse All**: Opens or closes all cards, including the hardware interface cards, at once.
- **Delete Track**: Deletes the selected track after confirmation.
- **Undo (`Ctrl+Z`) / Redo (`Ctrl+Y`)**: Seamlessly revert or restore changes across lane dimensions, color adjustments, pin reassignments, and interface additions.
- **Help (`?`)**: Opens the interactive guided tour highlighting every control, field, and button directly on the screen.

---

## Common Hardware Issues & Troubleshooting

### Inverted Track Power (Relay Backwards)
- **Symptom**: Track has power during a yellow caution flag or when the race is paused, but power cuts off when the green flag waves.
- **Solution**: Toggle the **Normally Closed Relays** checkbox in your interface configuration (Arduino, Trackmate, or Phidget).

### Continuous Refueling in Fuel Races
- **Symptom**: Cars enter the pit lane or cross the lap line and remain in a continuous refueling state without releasing.
- **Solution**: Toggle the **Normally Closed Lane Sensors** checkbox. When set incorrectly, the software interprets an unbroken optical beam as an active car parked over the pit sensor.

### Inverted Analog LEDs (Lights On When Should Be Off)
- **Symptom**: Start countdown lights, green/yellow flag LEDs, or lane heat leader indicators are lit when idle and turn off during active sequences (reversed ON/OFF states).
- **Solution**: Enable the **Active Low Analog LEDs** checkbox in your interface configuration (Arduino or Phidget). This inverts the output voltage logic to support common-anode wiring (where pulling a pin LOW turns the LED on).

### False Double Laps or Missed Triggers
- **Symptom**: Cars trigger two laps on a single pass, or fast cars fail to register.
- **Solution**:
    - For double triggers: Increase the **Debounce** time (e.g. increase from $200\,\mu\text{s}$ to $500\,\mu\text{s}$ on Arduino, or increase debounce level from 2 to 3 on Trackmate).
    - For missed laps: Decrease the debounce time, verify optical gantry alignment, and ensure phototransistor infrared emitters have adequate power.

### FastLED RGB LEDs Not Illuminating
- **Symptom**: LED strips remain dark or display incorrect colors during start sequences.
- **Solution**:
    1. Ensure the Arduino is running the official **Race Coordinator AI sketch (`v2.1.0.x`)**; legacy `v1.0.0.x` sketches do not support FastLED control.
    2. Check that the **LED Type** (e.g., `WS2812B`) and **Color Order** (e.g., `GRB`) match your physical strip specifications.
    3. Verify that the 5V power supply ground is bonded to the Arduino ground (common ground). Powering long LED strips directly from the Arduino's 5V pin will cause voltage drops and brownouts.

### Interface Disconnects Between Heats (USB Sleep / Selective Suspend)
- **Symptom**: Your interface (Arduino, Phidget, or Trackmate) disconnects during pauses between heats or after sitting idle, then reconnects when racing resumes with a message saying *"Connection to the interface has been restored."*
- **Solution**: Windows, Linux, and macOS aggressively power down idle USB and HID devices even when the PC is awake. Refer to the [USB Interface Sleep & Power Saving](troubleshooting.md#usb-sleep-prevention) guide in Troubleshooting to disable USB power saving on your USB Root Hubs and Human Interface Devices in Device Manager.

