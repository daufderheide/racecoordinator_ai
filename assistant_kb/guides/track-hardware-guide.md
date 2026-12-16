# Track & Hardware Configuration Guide (Assistant Reference)

Use this guide when helping users configure tracks, lanes, and timing hardware on **Track Editor** (`track-editor`).

## Core Mental Model
- A **Track** defines the physical lanes (order, colors, length/sections, scale) and the hardware interfaces connected to the computer.
- Race rules (laps, duration, scoring, rotations) live in **Race Editor** (`race-editor`), not Track Editor.

## Key Track Fields
- `name`: Track name.
- `num_track_sections`: Integer >= 1 (number of track sections / length units used for calculations).
- `track_scale`: Scale ratio (`1.0` = 1:1, `0.03125` = 1:32, `0.04167` = 1:24, `0.015625` = 1:64 / HO, etc.).
- `lanes`: Ordered list of lanes. Each lane has:
  - `foreground_color` (hex color, e.g. `#ef4444`)
  - `background_color` (hex color)
  - `length` (numeric lane length in track units)

## Supported Track Interfaces

In **Track Editor → Interfaces**, Race Coordinator AI supports the following track interfaces (and lets you combine multiple interfaces on one track):

- **Arduino** (DIY Arduino Uno / Mega / compatible boards and commercial interfaces through **Viasue**)
- **Trackmate** (Trackmate serial/USB timing controllers)
- **Phidget** (Phidgets USB and VINT I/O and relay modules, e.g. `0/16/16`, `8/8/8`, `1014`)
- **DS** (`DS-030`, `DS-200`, `DS-200B`, `DS-300`, and `DS-300RC` timing boxes)

Supported sensors and track peripherals include **IR / optical sensors**, **reed switches**, **dead strips**, **track call buttons**, **per-lane call buttons**, **master and per-lane power relays**, **analog LEDs**, and **addressable RGB LEDs** (`FastLED` via Arduino).

Note: Operating systems (`Windows`, `macOS`, `Linux`) are computer platforms, NOT track interfaces. Never list operating systems when asked which track interfaces RC AI supports.

## Hardware Interface Configuration Details
- **Arduino Uno / Mega / Uno Q**: Connect via USB serial (`comm_port` or auto-detect). Configure digital pins (`digital_ids`) for lap sensors, pit sensors, call buttons, and relay power control, plus `debounce_us` (microseconds, e.g., `2000`–`5000` to suppress sensor bounce) and `normally_closed_lanes` / `normally_closed_relays`.
- **Phidgets (1012 / 0/16/16 etc.)**: USB interface board; assign `serial_number`, `digital_ids`, and `analog_ids` (voltage fuel).
- **Trackmate / DS**: Serial-port hardware lap counters; configure `comm_port` and protocol-specific lane mappings.
- **Keyboard Demo Mode**: Built-in simulation for testing without hardware (`Raceday Setup` demo options or keyboard shortcuts).

## Common Pitfalls
- **Missed laps or double-counting**: Check `min_lap_time` in Race Editor (set to ~1.5s–2.0s) and `debounce_us` on Arduino in Track Editor.
- **Analog Fuel disabled in Race Editor**: Track must have fuel/pit sensors or `has_digital_fuel` / analog voltage pins configured, or analog fuel enabled in Track hardware.
