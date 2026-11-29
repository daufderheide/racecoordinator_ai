package com.antigravity.race.states;

import static org.junit.Assert.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.antigravity.proto.RaceState;
import org.junit.Test;

public class RaceStateMapperTest {

  @Test
  public void testMapsEachStateObject() {
    assertEquals(RaceState.NOT_STARTED, RaceStateMapper.toProto(new NotStarted()));
    assertEquals(RaceState.STARTING, RaceStateMapper.toProto(new Starting()));
    assertEquals(RaceState.RACING, RaceStateMapper.toProto(new Racing()));
    assertEquals(RaceState.PAUSED, RaceStateMapper.toProto(new Paused()));
    assertEquals(RaceState.HEAT_OVER, RaceStateMapper.toProto(new HeatOver()));
    assertEquals(RaceState.RACE_OVER, RaceStateMapper.toProto(new RaceOver()));
  }

  @Test
  public void testRacingDuringCautionMapsToRacingYellow() {
    Racing racing = mock(Racing.class);
    when(racing.isRacingYellow()).thenReturn(true);
    assertEquals(RaceState.RACING_YELLOW, RaceStateMapper.toProto(racing));
  }

  @Test
  public void testUnknownStateObjects() {
    assertEquals(RaceState.UNKNOWN_STATE, RaceStateMapper.toProto(null));
    assertEquals(RaceState.UNKNOWN_STATE, RaceStateMapper.toProto(mock(IRaceState.class)));
  }
}
