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

## Timing Hardware Interfaces
- **Arduino Uno / Mega / Uno Q**: Connect via USB serial (`comm_port` or auto-detect). Configure digital pins (`digital_ids`) for lap sensors, pit sensors, call buttons, and relay power control, plus `debounce_us` (microseconds, e.g., `2000`–`5000` to suppress sensor bounce) and `normally_closed_lanes` / `normally_closed_relays`.
- **Phidgets (1012 / 0/16/16 etc.)**: USB interface board; assign `serial_number`, `digital_ids`, and `analog_ids` (voltage fuel).
- **TrakMate / Bart / DS**: Serial-port hardware lap counters; configure `comm_port` and protocol-specific lane mappings.
- **Keyboard Demo Mode**: Built-in simulation for testing without hardware (`Raceday Setup` demo options or keyboard shortcuts).

## Common Pitfalls
- **Missed laps or double-counting**: Check `min_lap_time` in Race Editor (set to ~1.5s–2.0s) and `debounce_us` on Arduino in Track Editor.
- **Analog Fuel disabled in Race Editor**: Track must have fuel/pit sensors or `has_digital_fuel` / analog voltage pins configured, or analog fuel enabled in Track hardware.
