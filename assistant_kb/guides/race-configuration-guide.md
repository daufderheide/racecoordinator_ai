# Race Configuration Guide (Assistant Reference)

Use this guide when helping users understand or configure races on **Race Editor** (`race-editor`).

## Core Mental Model
- A **Race** defines the rules, heat schedule, scoring, fuel simulation, and UI/audio presentation, and links to a **Track** (`track_id`).
- If a user wants to change physical lane count, lane colors, or sensor hardware (Arduino, Trackmate, Phidget, DS), guide them to **Track Editor** (`track-editor`).
- If a user wants to choose which drivers are racing right now and launch a race, guide them to **Race Day Setup** (`raceday-setup`).

## Key Race Editor Fields & Valid Values
- `name`: Display name of the race.
- `practice`: Boolean (`true` = Practice mode; automatically disables ELO ranking updates by default).
- `exclude_from_rankings`: Boolean (`true` leaves results out of driver ELO rankings).
- `heat_rotation_type`: Heat rotation strategy:
  - `RoundRobin` (every driver races on every lane fairly)
  - `Bracket` / `Tournament` / `Ladder` / `Swiss` / `Custom`
  - `Solo` (single driver)
- `heat_times_through`: Integer >= 1 (how many full cycles through the rotation). `0` is allowed ONLY when `practice` is `true`: the rotation repeats until the director stops it.
- Practice formats (the Practice Format card), with `practice: true`:
  - One never-ending session: `heat_scoring.finish_method: "Timed"`, `heat_scoring.finish_value: 0`, `heat_times_through: 1`, `heat_rotation_type: "SingleHeat"`.
  - Timed sessions until stopped (unlimited practice with breaks): `finish_method: "Timed"`, `finish_value: <session seconds>`, `heat_times_through: 0`, `auto_advance_time: 20`, `auto_start_time: 10`.
  - A set number of timed sessions: the same, with `heat_times_through: <number of sessions>` and `heat_rotation_type: "SingleHeat"`.
  - Drivers stay on their lane: `heat_rotation_type: "SingleHeat"`. Drivers change lanes: `"FriendlyRoundRobin"`.
- `reverse_heats`: Boolean (reverses heat order).
- `min_lap_time`: Number in seconds (filters out false double-triggers; typical 1.0–2.5s).
- `drift_time`: Number in seconds (coasting window after power cut; typical 0.5s).
- `auto_yellow_on_min_lap_time`: Boolean (triggers track call / yellow when a crossing is faster than min lap time).
- `cars_stay_in_lanes`: Boolean (IROC mode—cars stay on their assigned lane while drivers rotate).
- `racing_yellow_enabled`: Boolean (enables caution/yellow flag laps rather than hard pause).
- `racing_yellow_restart_time`: Seconds countdown when resuming from Racing Yellow (`0` = instant green).
- `start_time` / `restart_time`: Countdown seconds before green light.
- `start_randomizer` / `restart_randomizer`: Random extra delay (seconds) added to countdown.
- `auto_start_time` / `auto_advance_time`: Automatic countdown (seconds) to start or advance heats (`0` = manual).

## Heat Scoring (`heat_scoring`)
- `heat_scoring.finish_method`: `"Lap"` (fixed lap count) or `"Timed"` (fixed duration in seconds).
- `heat_scoring.finish_value`: Integer (number of laps if `Lap`, or duration in seconds if `Timed`, e.g. `180` = 3 minutes).
- `heat_scoring.heat_ranking`: `"LAP_COUNT"`, `"FASTEST_LAP"`, or `"TOTAL_TIME"`.
- `heat_scoring.heat_ranking_tiebreaker`: `"FIRST_TO_SET_TIME"`, `"SECOND_BEST_LAP_TIME"`, `"AVERAGE_LAP_TIME"`, `"MEDIAN_LAP_TIME"`, or `"FASTEST_LAP_TIME"`.
- `heat_scoring.allow_finish`: `"None"`, `"Allow"`, `"SingleLap"`, `"NoneAutoSegments"`, or `"SingleLapAutoSegments"`.

## Overall Scoring (`overall_scoring`)
- `overall_scoring.ranking_method`: `"LAP_COUNT"`, `"FASTEST_LAP"`, `"TOTAL_TIME"`, `"AVERAGE_LAP"`, or `"POINTS"`.
- `overall_scoring.tiebreaker`: `"FASTEST_LAP_TIME"`, `"MEDIAN_LAP_TIME"`, `"AVERAGE_LAP_TIME"`, `"TOTAL_TIME"`, or `"LAP_COUNT"`.
- `overall_scoring.dropped_heats`: Integer >= 0 (number of lowest heats dropped per driver).

## Analog & Digital Fuel (`fuel_options` / `digital_fuel_options`)
- Fuel simulation requires the selected Track to support analog or digital fuel hardware.
- `fuel_options.enabled`: Boolean.
- `fuel_options.capacity`: Max fuel tank size (default `100`).
- `fuel_options.start_level`: Starting fuel at heat start (default `100`).
- `fuel_options.usage_type`: `"LINEAR"`, `"QUADRATIC"`, `"CUBIC"`, or `"CUSTOM_CURVE"`.
- `fuel_options.out_of_fuel_action`: `"DO_NOT_COUNT_LAPS"`, `"END_HEAT"`, or `"POWER_STUTTER"`.
- `fuel_options.refuel_rate`: Units refueled per second in pit.
- `fuel_options.pit_stop_delay`: Seconds before refueling begins after entering pit.
- `fuel_options.reset_fuel_at_heat_start`: Boolean.
