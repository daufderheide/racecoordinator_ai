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
