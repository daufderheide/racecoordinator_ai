# Race Formats

!!! note "Content Coming Soon"
    This article is under development. Check back soon for detailed documentation.

## Overview

*Content coming soon.*

## Round Robin

*Content coming soon.*

## Solo Racing

*Content coming soon.*

## Single Lane Heats

*Content coming soon.*

## Step Up Races

*Content coming soon.*

## Qualifying and Finals

*Content coming soon.*

## Custom Heat Rotations

*Content coming soon.*

## Scoring Systems

Race Coordinator AI supports flexible scoring rules to accommodate sprint races, timed heats, and commercial segment racing:

- **Heat Ranking Methods**: Rank drivers in each heat by **Most Laps**, **Fastest Lap**, or **Fastest Total Time**, with customizable tiebreakers (Average Lap Time, Median Lap Time, Second Best Lap, First to Set Time).
- **Finish Methods**: Determine heat endings by target **Lap Count** (fixed-distance racing) or countdown **Time** (fixed-duration racing).
- **Allow Finish Modes & Auto Segments**: Determine how cars complete their heats when the winning condition triggers. Supports instant power cut (`None`), allowing all cars to finish the scheduled distance (`Allow`), single finishing lap (`SingleLap`), and advanced **Automatic Segment Calculation** (`NoneAutoSegments` and `SingleLapAutoSegments`) which calculates fractional lap credit from telemetry without manual track-walking. For full configuration details and formulas, see [Race Editor: Allow Finish Modes & Automatic Segment Calculations](race-editor.md#allow-finish-options).
- **Overall Race Standings**: Combine driver performance across all scheduled heats using total laps, cumulative time, points schemes, or average lap ranking.

## Group Racing

*Content coming soon.*

## Team Racing

*Content coming soon.*

## Season and Championship Mode

*Content coming soon.*

---

## Crash and Learn (CnL) {: #crash-and-learn }

**Crash and Learn (CNL)** is an event format modifier that penalizes deslots (crashes) and encourages disciplined driving. It can be layered on top of any standard race format (such as Round Robin, Step Up, Timed, or Lap-based racing).

When enabled:
- **Crash Limits & Disqualification**: Drivers are given a maximum number of allowable crashes before being disqualified (DQ'd) from the heat. Disqualified drivers have lane power cut, show the black flag, and are ranked below non-disqualified competitors.
- **Automated Deslot Detection**: The system can automatically detect crashes based on a lap time threshold or through trackside per-lane call buttons.
- **Configurable Penalties**: Race organizers can apply lap penalties, time penalties, or score scaling upon disqualification.
- **Heat Reset Flexibility**: Organizers can configure whether crash counts and disqualification statuses reset at the start of each heat or persist across the entire race.

For complete configuration options, see [Race Editor: Crash and Learn](race-editor.md#crash-and-learn). For live race operation details, see [Race Day Operation: Crash and Learn Operations](raceday-operation.md#crash-and-learn-operations).

