package com.antigravity.race.states;

import com.antigravity.proto.RaceState;

/** Maps the server's race state objects to the RaceState sent to clients and hardware. */
public final class RaceStateMapper {

  private RaceStateMapper() {}

  public static RaceState toProto(IRaceState state) {
    if (state instanceof NotStarted) return RaceState.NOT_STARTED;
    if (state instanceof Starting) return RaceState.STARTING;
    if (state instanceof Racing) {
      // Racing Yellow shares the Racing state object, so the heat clock and scoring carry on.
      return ((Racing) state).isRacingYellow() ? RaceState.RACING_YELLOW : RaceState.RACING;
    }
    if (state instanceof Paused) return RaceState.PAUSED;
    if (state instanceof HeatOver) return RaceState.HEAT_OVER;
    if (state instanceof RaceOver) return RaceState.RACE_OVER;
    return RaceState.UNKNOWN_STATE;
  }
}
