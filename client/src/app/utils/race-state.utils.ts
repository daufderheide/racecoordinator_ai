import { RaceState } from "@app/proto/antigravity";

/**
 * True while a heat is running: under green (RACING) or under a caution (RACING_YELLOW, #1260).
 * During Racing Yellow the heat clock and lap scoring keep running.
 */
export function isRacingState(state: RaceState | null | undefined): boolean {
  return state === RaceState.RACING || state === RaceState.RACING_YELLOW;
}
