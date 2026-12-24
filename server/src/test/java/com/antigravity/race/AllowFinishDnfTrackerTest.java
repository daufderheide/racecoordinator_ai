package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.Driver;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.AllowFinish;
import com.antigravity.models.HeatScoring.FinishMethod;
import com.antigravity.models.HeatScoring.HeatRanking;
import com.antigravity.models.HeatScoring.HeatRankingTiebreaker;
import com.antigravity.models.Race;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.StandingsUpdate;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import org.junit.Test;

public class AllowFinishDnfTrackerTest {

  private static com.antigravity.race.Race mockRaceWithScoring(
      AllowFinish allowFinish, double dnfTime) {
    HeatScoring scoring =
        new HeatScoring(
            FinishMethod.Lap,
            5L,
            HeatRanking.LAP_COUNT,
            HeatRankingTiebreaker.FASTEST_LAP_TIME,
            allowFinish,
            dnfTime);
    Race raceModel = mock(Race.class);
    when(raceModel.getHeatScoring()).thenReturn(scoring);
    com.antigravity.race.Race race = mock(com.antigravity.race.Race.class);
    when(race.getRaceModel()).thenReturn(raceModel);
    return race;
  }

  private static DriverHeatData createActiveDriver(String name) {
    Driver driverModel = new Driver(name, name);
    RaceParticipant participant = new RaceParticipant(driverModel);
    return new DriverHeatData(participant);
  }

  private static DriverHeatData createEmptyDriver() {
    DriverHeatData empty = mock(DriverHeatData.class);
    when(empty.isEmptyParticipant()).thenReturn(true);
    return empty;
  }

  @Test
  public void testIsAllowFinishAndDnfEnabled() {
    assertFalse(AllowFinishDnfTracker.isAllowFinishEnabled(null));
    com.antigravity.race.Race noModelRace = mock(com.antigravity.race.Race.class);
    assertFalse(AllowFinishDnfTracker.isAllowFinishEnabled(noModelRace));

    Race modelWithoutScoring = mock(Race.class);
    when(noModelRace.getRaceModel()).thenReturn(modelWithoutScoring);
    assertFalse(AllowFinishDnfTracker.isAllowFinishEnabled(noModelRace));

    assertFalse(
        AllowFinishDnfTracker.isAllowFinishEnabled(mockRaceWithScoring(AllowFinish.None, 5)));
    assertFalse(AllowFinishDnfTracker.isDnfEnabled(mockRaceWithScoring(AllowFinish.None, 5.0)));

    for (AllowFinish mode :
        Arrays.asList(
            AllowFinish.Allow, AllowFinish.SingleLap, AllowFinish.SingleLapAutoSegments)) {
      com.antigravity.race.Race zeroTimer = mockRaceWithScoring(mode, 0.0);
      assertTrue(AllowFinishDnfTracker.isAllowFinishEnabled(zeroTimer));
      assertFalse(AllowFinishDnfTracker.isDnfEnabled(zeroTimer));

      com.antigravity.race.Race activeTimer = mockRaceWithScoring(mode, 10.0);
      assertTrue(AllowFinishDnfTracker.isAllowFinishEnabled(activeTimer));
      assertTrue(AllowFinishDnfTracker.isDnfEnabled(activeTimer));
    }
  }

  @Test
  public void testFinishedAndUnfinishedActiveDriverQueries() {
    assertFalse(AllowFinishDnfTracker.hasAnyNonDqFinishedDriver(null, new HashSet<>()));
    assertFalse(AllowFinishDnfTracker.hasUnfinishedActiveDrivers(null, new HashSet<>()));

    DriverHeatData d0Finished = createActiveDriver("D0");
    DriverHeatData d1DqFinished = createActiveDriver("D1");
    d1DqFinished.setDisqualified(true);
    DriverHeatData d2Empty = createEmptyDriver();
    DriverHeatData d3ActiveUnfinished = createActiveDriver("D3");

    Heat heat = mock(Heat.class);
    when(heat.getDrivers())
        .thenReturn(Arrays.asList(d0Finished, d1DqFinished, d2Empty, d3ActiveUnfinished));
    com.antigravity.race.Race race = mockRaceWithScoring(AllowFinish.Allow, 8.0);
    when(race.getCurrentHeat()).thenReturn(heat);

    // Only DQ and Empty lanes marked finished -> no non-DQ finished drivers
    Set<Integer> onlyDqAndEmpty = new HashSet<>(Arrays.asList(1, 2));
    assertFalse(AllowFinishDnfTracker.hasAnyNonDqFinishedDriver(race, onlyDqAndEmpty));
    assertTrue(AllowFinishDnfTracker.hasUnfinishedActiveDrivers(race, onlyDqAndEmpty));

    // Mark d0 finished; d3 still unfinished
    Set<Integer> d0Done = new HashSet<>(Arrays.asList(0, 1, 2));
    assertTrue(AllowFinishDnfTracker.hasAnyNonDqFinishedDriver(race, d0Done));
    assertTrue(AllowFinishDnfTracker.hasUnfinishedActiveDrivers(race, d0Done));

    // Mark d3 finished too; no unfinished active drivers remain
    Set<Integer> allDone = new HashSet<>(Arrays.asList(0, 1, 2, 3));
    assertFalse(AllowFinishDnfTracker.hasUnfinishedActiveDrivers(race, allDone));
  }

  @Test
  public void testStartTickAndClearLifecycle() {
    DriverHeatData d0 = createActiveDriver("D0");
    DriverHeatData d1 = createActiveDriver("D1");
    d1.setAutoCalculatedLaps(0.5);

    DriverHeatData dqDriver = createActiveDriver("DQ");
    dqDriver.setDisqualified(true);

    HeatStandings standings = mock(HeatStandings.class);
    when(standings.updateStandings()).thenReturn(StandingsUpdate.getDefaultInstance());

    Heat heat = mock(Heat.class);
    when(heat.getHeatNumber()).thenReturn(2);
    when(heat.getDrivers()).thenReturn(Arrays.asList(d0, d1, dqDriver));
    when(heat.getHeatStandings()).thenReturn(standings);

    com.antigravity.race.Race race = mockRaceWithScoring(AllowFinish.SingleLapAutoSegments, 5.0);
    when(race.getCurrentHeat()).thenReturn(heat);

    AllowFinishDnfTracker tracker = new AllowFinishDnfTracker();
    Set<Integer> finishedLanes = new HashSet<>(Collections.singletonList(0));

    // Ticking before start returns false
    assertFalse(tracker.tick(race, 1.0f, finishedLanes, new double[] {0.0, 2.0, 0.0}));

    // Start activates countdown and ignores subsequent start calls while active
    tracker.startIfNeeded(race, finishedLanes);
    assertTrue(tracker.isActive());
    assertEquals(5.0, tracker.getRemaining(), 0.001);

    assertFalse(tracker.tick(race, 2.0f, finishedLanes, new double[] {0.0, 4.0, 0.0}));
    assertTrue(tracker.isActive());
    assertEquals(3.0, tracker.getRemaining(), 0.001);
    tracker.startIfNeeded(race, finishedLanes);
    assertEquals(3.0, tracker.getRemaining(), 0.001);

    // Expire countdown on next tick (remaining drops to <= 0)
    assertTrue(tracker.tick(race, 3.0f, finishedLanes, new double[] {0.0, 7.5, 9.0}));
    assertFalse(tracker.isActive());
    assertEquals(0.0, tracker.getRemaining(), 0.001);

    // d1 is marked finished with 0.0 autoCalculatedLaps and dnfTime=7.5
    assertTrue(finishedLanes.contains(1));
    assertTrue(d1.isFinished());
    assertEquals(0.0, d1.getAutoCalculatedLaps(), 0.001);
    assertEquals(7.5, d1.getDnfTime(), 0.001);
    // Finished and DQ drivers must not receive DNF time or redundant power off
    assertEquals(0.0, d0.getDnfTime(), 0.001);
    assertEquals(0.0, dqDriver.getDnfTime(), 0.001);
    assertFalse(finishedLanes.contains(2));

    verify(race).setLanePower(eq(false), eq(1));
    verify(race, never()).setLanePower(eq(false), eq(0));
    verify(race, never()).setLanePower(eq(false), eq(2));
    verify(race).recalculateOverallStandings();
    verify(race).broadcast(any(RaceData.class));
  }

  @Test
  public void testTickCompletesWithoutDnfPenaltyWhenLastDriverFinishesEarly() {
    DriverHeatData d0 = createActiveDriver("D0");
    DriverHeatData d1 = createActiveDriver("D1");

    Heat heat = mock(Heat.class);
    when(heat.getDrivers()).thenReturn(Arrays.asList(d0, d1));
    com.antigravity.race.Race race = mockRaceWithScoring(AllowFinish.Allow, 10.0);
    when(race.getCurrentHeat()).thenReturn(heat);

    AllowFinishDnfTracker tracker = new AllowFinishDnfTracker();
    Set<Integer> finishedLanes = new HashSet<>(Collections.singletonList(0));
    tracker.startIfNeeded(race, finishedLanes);
    assertTrue(tracker.isActive());

    // Last driver finishes before countdown expires
    finishedLanes.add(1);
    assertTrue(tracker.tick(race, 1.0f, finishedLanes, new double[] {0.0, 2.0}));
    assertFalse(tracker.isActive());
    assertEquals(0.0, tracker.getRemaining(), 0.001);
    assertEquals(0.0, d1.getDnfTime(), 0.001);
    verify(race, never()).recalculateOverallStandings();
  }

  @Test
  public void testExpireHandlesMissingOrNegativeElapsedTimeGracefully() {
    DriverHeatData d0 = createActiveDriver("D0");
    Heat heat = mock(Heat.class);
    when(heat.getHeatNumber()).thenReturn(1);
    when(heat.getDrivers()).thenReturn(Collections.singletonList(d0));
    com.antigravity.race.Race race = mockRaceWithScoring(AllowFinish.Allow, 5.0);
    when(race.getCurrentHeat()).thenReturn(heat);

    AllowFinishDnfTracker tracker = new AllowFinishDnfTracker();
    Set<Integer> finished = new HashSet<>();
    tracker.expire(race, finished, new double[] {-3.0});

    assertTrue(d0.isFinished());
    assertEquals(0.0, d0.getDnfTime(), 0.001);
    verify(race).setLanePower(false, 0);
  }
}
