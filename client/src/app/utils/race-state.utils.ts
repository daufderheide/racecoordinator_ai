import { RaceState } from "@app/proto/antigravity";

/**
 * True while a heat is running: under green (RACING) or under a caution (RACING_YELLOW and its
 * countdown to green, RACING_YELLOW_RESTART, #1260). The heat clock and lap scoring keep running.
 */
export function isRacingState(state: RaceState | null | undefined): boolean {
  return state === RaceState.RACING || isRacingYellowState(state);
}

/** True during a Racing Yellow caution, including its countdown back to green (#1260). */
export function isRacingYellowState(
  state: RaceState | null | undefined,
): boolean {
  return (
    state === RaceState.RACING_YELLOW ||
    state === RaceState.RACING_YELLOW_RESTART
  );
}

/**
 * True when a finished race (RACE_OVER) is configured to run an end-of-race
 * auto-advance cooldown period (both auto-advance time and cooldown time > 0,
 * and not an intermediate event race that uses event-level auto-advance).
 */
export function supportsRaceOverCooldown(race: any): boolean {
  if (!race) return false;
  const isEventWithNextRace =
    Boolean(race.is_event) &&
    (race.current_event_race_index ?? 0) + 1 < (race.total_event_races ?? 0);
  if (isEventWithNextRace) return false;
  const autoAdvanceTime = race.auto_advance_time ?? race.autoAdvanceTime ?? 0;
  const cooldownTime =
    race.auto_advance_warmup_time ?? race.autoAdvanceWarmupTime ?? 0;
  return autoAdvanceTime > 0 && cooldownTime > 0;
}
