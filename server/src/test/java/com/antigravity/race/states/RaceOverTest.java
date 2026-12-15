package com.antigravity.race.states;

import static org.junit.Assert.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.HeatScoring;
import com.antigravity.proto.RaceFlag;
import com.antigravity.race.Race;
import org.junit.Before;
import org.junit.Test;

public class RaceOverTest {

  private Race race;
  private com.antigravity.models.Race raceModel;
  private RaceOver raceOver;

  @Before
  public void setUp() {
    race = mock(Race.class);
    raceModel =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Timed,
                    60,
                    HeatScoring.HeatRanking.LAP_COUNT,
                    HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    HeatScoring.AllowFinish.None))
            .build();
    when(race.getRaceModel()).thenReturn(raceModel);
    when(race.getStatistics()).thenReturn(new com.antigravity.race.RaceStatistics());
    when(race.resolveFlag(anyString(), any())).thenAnswer(inv -> inv.getArgument(1));
    raceOver = new RaceOver();
  }

  @Test
  public void testGetFlagType_ReturnsCheckeredRaceOverFlag() {
    assertEquals(RaceFlag.CHECKERED, raceOver.getFlagType(race));
  }

  @Test
  public void testGetFlagType_ThemedFlagResolution() {
    java.util.Map<String, String> slots = new java.util.HashMap<>();
    slots.put("flag.race_over", "default_flag_yellow");
    slots.put("flag.heat_over", "default_flag_green");
    when(race.resolveFlag(anyString(), any()))
        .thenAnswer(
            inv ->
                com.antigravity.models.RaceMediaDefaults.resolveFlag(
                    slots, inv.getArgument(0), inv.getArgument(1), null, null));

    assertEquals(RaceFlag.YELLOW, raceOver.getFlagType(race));
  }

  @Test(expected = IllegalStateException.class)
  public void testPause_ThrowsWhenRaceOver() {
    raceOver.pause(race);
  }

  @Test(expected = IllegalStateException.class)
  public void testStart_ThrowsWhenRaceOver() {
    raceOver.start(race);
  }

  @Test(expected = IllegalStateException.class)
  public void testRestartHeat_ThrowsWhenRaceOver() {
    raceOver.restartHeat(race);
  }

  @Test
  public void testOnLap_DuringDriftWindow_CountsDriftLap() {
    com.antigravity.race.HeatExecutionManager hem =
        mock(com.antigravity.race.HeatExecutionManager.class);
    when(race.getHeatExecutionManager()).thenReturn(hem);
    when(hem.onLap(0, 5.0, 1, false, true, true)).thenReturn(true);
    when(race.createSnapshot()).thenReturn(com.antigravity.proto.RaceData.getDefaultInstance());

    raceOver.enter(race);
    boolean result = raceOver.onLap(0, 5.0, 1, false);

    org.junit.Assert.assertTrue(result);
    org.mockito.Mockito.verify(hem).onLap(0, 5.0, 1, false, true, true);
    org.mockito.Mockito.verify(race).updateAndBroadcastOverallStandings();
    org.mockito.Mockito.verify(race, org.mockito.Mockito.atLeastOnce()).updateScoreRecords();
    org.mockito.Mockito.verify(race, org.mockito.Mockito.atLeastOnce())
        .broadcast(org.mockito.ArgumentMatchers.any(com.antigravity.proto.RaceData.class));
  }

  @Test
  public void testOnLap_DriftTimeZero_ReturnsFalse() {
    com.antigravity.models.Race zeroDriftRaceModel =
        new com.antigravity.models.Race.Builder()
            .withDriftTime(0.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(zeroDriftRaceModel);

    raceOver.enter(race);
    boolean result = raceOver.onLap(0, 5.0, 1, false);

    org.junit.Assert.assertFalse(result);
  }

  @Test
  public void testOnLap_DriftTimeExpired_ReturnsFalse() throws Exception {
    com.antigravity.models.Race shortDriftRaceModel =
        new com.antigravity.models.Race.Builder()
            .withDriftTime(0.01)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(shortDriftRaceModel);

    raceOver.enter(race);
    Thread.sleep(30);
    boolean result = raceOver.onLap(0, 5.0, 1, false);

    org.junit.Assert.assertFalse(result);
  }

  @Test
  public void testEnter_SyncsDriverFlags() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    when(currentHeat.getStatistics()).thenReturn(new com.antigravity.race.RaceHeatStatistics());
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.isLastHeat()).thenReturn(true);

    raceOver.enter(race);
    assertEquals(RaceFlag.CHECKERED, dhd.getFlag());
  }

  @Test
  public void testEnter_AppliesEndHeatAutoSegments_WhenNoneAutoSegments() {
    com.antigravity.race.HeatExecutionManager em =
        mock(com.antigravity.race.HeatExecutionManager.class);
    when(race.getHeatExecutionManager()).thenReturn(em);
    when(race.getRaceModel())
        .thenReturn(
            new com.antigravity.models.Race.Builder()
                .withHeatScoring(
                    new HeatScoring(
                        HeatScoring.FinishMethod.Timed,
                        60L,
                        HeatScoring.HeatRanking.LAP_COUNT,
                        HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
                        HeatScoring.AllowFinish.NoneAutoSegments))
                .build());

    raceOver.enter(race);

    verify(em).applyEndHeatAutoSegments();
  }
}
