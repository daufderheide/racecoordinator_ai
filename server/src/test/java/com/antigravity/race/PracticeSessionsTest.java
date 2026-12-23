package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNotSame;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertSame;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomHeat;
import com.antigravity.models.CustomRotation;
import com.antigravity.models.Driver;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.Lane;
import com.antigravity.models.Track;
import com.antigravity.race.states.Common;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.NotStarted;
import com.antigravity.race.states.RaceOver;
import com.antigravity.service.ServerConfigService;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.Before;
import org.junit.Test;

/** Practice in sessions: https://github.com/daufderheide/racecoordinator_ai/issues/471 */
public class PracticeSessionsTest {

  @Before
  public void setUp() {
    ServerConfigService configService = mock(ServerConfigService.class);
    DatabaseContext mockDbCtx = mock(DatabaseContext.class);
    when(mockDbCtx.getConfigService()).thenReturn(configService);
    ClientSubscriptionManager.getInstance().setAutoShutdownAction(() -> {});
    ClientSubscriptionManager.getInstance().setAutoShutdownDelaySeconds(999999);
    ClientSubscriptionManager.getInstance().setDatabaseContext(mockDbCtx);
  }

  private Race buildRace(boolean practice, int timesThrough) {
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(new RaceParticipant(new Driver("Driver 1", "D1", "d1", "1"), "p1"));
    drivers.add(new RaceParticipant(new Driver("Driver 2", "D2", "d2", "2"), "p2"));
    return buildRace(practice, timesThrough, drivers);
  }

  private Race buildRace(boolean practice, int timesThrough, List<RaceParticipant> drivers) {
    return buildRace(practice, timesThrough, drivers, 2);
  }

  private Race buildRace(
      boolean practice, int timesThrough, List<RaceParticipant> drivers, int laneCount) {
    return buildRace(practice, timesThrough, drivers, laneCount, HeatRotationType.SingleHeat);
  }

  private Race buildRace(
      boolean practice,
      int timesThrough,
      List<RaceParticipant> drivers,
      int laneCount,
      HeatRotationType rotation) {
    List<Lane> lanes = new ArrayList<>();
    for (int i = 0; i < laneCount; i++) {
      lanes.add(new Lane("c" + i, "white", 100));
    }
    Track track =
        new Track.Builder().name("Practice Track").lanes(lanes).entityId("track1").build();
    com.antigravity.models.Race model = // fqn-collision
        new com.antigravity.models.Race.Builder() // fqn-collision
            .withName("Practice")
            .withTrackEntityId("track1")
            .withHeatRotationType(rotation)
            .withPractice(practice)
            .withHeatTimesThrough(timesThrough)
            .withEntityId("practice1")
            .build();
    return new Race.Builder().model(model).drivers(drivers).track(track).isDemoMode(true).build();
  }

  private void goToLastHeat(Race race) {
    List<Heat> heats = race.getHeats();
    race.setCurrentHeat(heats.get(heats.size() - 1));
  }

  @Test
  public void testPracticeWithZeroTimesThroughIsUnlimited() {
    Race race = buildRace(true, 0);

    assertTrue(race.isUnlimitedPractice());
    // Drivers sit on fixed lanes: one heat (session) at a time
    assertTrue(race.isLanePractice());
    assertEquals(1, race.getHeats().size());
    goToLastHeat(race);
    assertFalse(race.isLastHeat());
  }

  @Test
  public void testAdvancingPastTheLastHeatStartsAnotherSession() {
    Race race = buildRace(true, 0);
    Heat first = race.getCurrentHeat();

    Common.advanceToNextHeat(race);

    assertEquals(2, race.getHeats().size());
    assertTrue(race.getState() instanceof NotStarted);
    Heat second = race.getCurrentHeat();
    assertEquals(2, second.getHeatNumber());
    assertNotSame(first, second);
    // Two drivers on two lanes: nobody waits, so everyone keeps their lane
    for (int lane = 0; lane < 2; lane++) {
      assertEquals(laneDriverId(first, lane), laneDriverId(second, lane));
    }
    // The first session is kept, so its results stay available
    assertSame(first, race.getHeats().get(0));
  }

  @Test
  public void testUnlimitedPracticeKeepsGoingForManyPasses() {
    Race race = buildRace(true, 0);
    int heatsPerPass = race.getHeats().size();

    for (int i = 0; i < 10 * heatsPerPass; i++) {
      Common.advanceToNextHeat(race);
      assertFalse(race.getState() instanceof RaceOver);
    }

    assertEquals(10 * heatsPerPass + 1, race.getCurrentHeat().getHeatNumber());
    for (int i = 0; i < race.getHeats().size(); i++) {
      assertEquals(i + 1, race.getHeats().get(i).getHeatNumber());
    }
  }

  @Test
  public void testPracticeWithALaneRotationKeepsIt() {
    Race race = buildRace(true, 2, drivers(2), 2, HeatRotationType.RoundRobin);

    assertFalse(race.isLanePractice());
    // Round robin on 2 lanes, 2 times through
    assertEquals(4, race.getHeats().size());
    assertNull(race.findLanePlaceholder("d1"));
  }

  @Test
  public void testUnlimitedPracticeWithALaneRotationRepeatsTheRotation() {
    Race race = buildRace(true, 0, drivers(2), 2, HeatRotationType.RoundRobin);
    assertFalse(race.isLanePractice());
    assertEquals(2, race.getHeats().size());

    for (int i = 0; i < 5; i++) {
      String before = laneDriverId(race.getCurrentHeat(), 0);
      Common.advanceToNextHeat(race);
      assertFalse(race.getState() instanceof RaceOver);
      assertNotEquals("drivers change lanes", before, laneDriverId(race.getCurrentHeat(), 0));
    }
    assertEquals(6, race.getCurrentHeat().getHeatNumber());
  }

  @Test
  public void testACustomRotationOfOneHeatKeepsDriversOnTheirLane() {
    com.antigravity.models.Race model = // fqn-collision
        new com.antigravity.models.Race.Builder() // fqn-collision
            .withHeatRotationType(HeatRotationType.Custom)
            .withPractice(true)
            .build();
    CustomHeat heat = new CustomHeat();
    CustomRotation one = new CustomRotation(1, Collections.singletonList(heat));
    CustomRotation two = new CustomRotation(2, Arrays.asList(heat, heat));

    // Like the built-in Practice race: one heat, however many drivers
    assertTrue(PracticeSessions.staysOnLane(model, Collections.singletonList(one)));
    assertFalse(PracticeSessions.staysOnLane(model, Arrays.asList(one, two)));
    assertFalse(PracticeSessions.staysOnLane(model, new ArrayList<>()));
  }

  @Test
  public void testOnceThroughOnLapsWorksLikeAnyOtherRace() {
    HeatScoring laps =
        new HeatScoring(
            HeatScoring.FinishMethod.Lap,
            10,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.AVERAGE_LAP_TIME);
    assertFalse(buildScoredPractice(laps, drivers(6)).isLanePractice());
  }

  @Test
  public void testFreePracticeIsOneSessionAlsoWithMoreDriversThanLanes() {
    for (int seconds : new int[] {0, 300}) {
      HeatScoring timed =
          new HeatScoring(
              HeatScoring.FinishMethod.Timed,
              seconds,
              HeatScoring.HeatRanking.LAP_COUNT,
              HeatScoring.HeatRankingTiebreaker.AVERAGE_LAP_TIME);
      for (int driverCount : new int[] {0, 2, 6}) {
        Race race = buildScoredPractice(timed, drivers(driverCount));
        assertEquals(1, race.getHeats().size());
        assertTrue(race.isLastHeat());
        assertTrue(race.isLanePractice());
        List<DriverHeatData> lanes = race.getCurrentHeat().getDrivers();
        assertEquals(4, lanes.size());
        for (int lane = 0; lane < 4; lane++) {
          Driver actual = lanes.get(lane).getActualDriver();
          assertTrue(PracticeSessions.isLanePlaceholder(actual));
          assertEquals("Lane " + (lane + 1), actual.getName());
          assertEquals("Lane " + (lane + 1), actual.getNickname());
        }
      }
    }
  }

  @Test
  public void testTimedDriverSessionsKeepPickedDriversOnLanes() {
    HeatScoring timed =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            600,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.AVERAGE_LAP_TIME);
    Race base = buildRace(true, 0, new ArrayList<>(), 4);
    com.antigravity.models.Race model = // fqn-collision
        new com.antigravity.models.Race.Builder() // fqn-collision
            .from(base.getRaceModel())
            .withHeatScoring(timed)
            .withHeatTimesThrough(0)
            .build();
    Race race =
        new Race.Builder()
            .model(model)
            .drivers(drivers(2))
            .track(base.getTrack())
            .isDemoMode(true)
            .build();

    assertTrue(race.isLanePractice());
    List<DriverHeatData> lanes = race.getCurrentHeat().getDrivers();
    assertEquals("d1", lanes.get(0).getActualDriver().getEntityId());
    assertEquals("d2", lanes.get(1).getActualDriver().getEntityId());
    assertTrue(PracticeSessions.isLanePlaceholder(lanes.get(2).getActualDriver()));
    assertTrue(PracticeSessions.isLanePlaceholder(lanes.get(3).getActualDriver()));
  }

  @Test
  public void testPlaceholdersHaveTheStandardDriverSounds() {
    Race race = buildRace(true, 1, new ArrayList<>(), 2);
    Driver lane1 = race.getCurrentHeat().getDrivers().get(0).getActualDriver();
    assertEquals("default_beep", lane1.getLapAudio().getUrl());
    assertEquals("default_best_heat_lap", lane1.getHeatBestLapAudio().getUrl());
  }

  private Race buildScoredPractice(HeatScoring scoring, List<RaceParticipant> drivers) {
    Race base = buildRace(true, 1, new ArrayList<>(), 4);
    com.antigravity.models.Race model = // fqn-collision
        new com.antigravity.models.Race.Builder() // fqn-collision
            .from(base.getRaceModel())
            .withHeatScoring(scoring)
            .build();
    return new Race.Builder()
        .model(model)
        .drivers(drivers)
        .track(base.getTrack())
        .isDemoMode(true)
        .build();
  }

  @Test
  public void testAFixedNumberOfSessionsIsThatManyHeatsAndWaitingDriversTakeTurns() {
    Race race = buildRace(true, 3, drivers(6), 4);

    assertEquals(3, race.getHeats().size());
    // 3 sessions x 4 lanes = 12 drives over 6 drivers = 2 each
    for (int count : sessionsPerDriver(race).values()) {
      assertEquals(2, count);
    }
    goToLastHeat(race);
    assertTrue(race.isLastHeat());
  }

  @Test
  public void testDriverPutOnALaneStaysThereForAFixedNumberOfSessions() {
    Race race = buildRace(true, 3, new ArrayList<>());
    Driver dave = new Driver("Dave", "DA", "d9", "9");
    Heat first = race.getCurrentHeat();
    first.getDrivers().get(1).setDriver(new RaceParticipant(dave));
    first.getDrivers().get(1).setActualDriver(dave);
    race.addPracticeDriver(first, first.getDrivers().get(1).getDriver());

    assertEquals(3, race.getHeats().size());
    assertSame(first, race.getHeats().get(0));
    for (Heat h : race.getHeats()) {
      assertEquals("d9", laneDriverId(h, 1));
    }
  }

  @Test
  public void testZeroTimesThroughOnARaceStillEndsAfterOnePass() {
    Race race = buildRace(false, 0);
    int heatsPerPass = race.getHeats().size();

    assertFalse(race.isUnlimitedPractice());
    assertEquals(0, race.appendUnlimitedPracticePass());
    goToLastHeat(race);
    assertTrue(race.isLastHeat());

    Common.advanceToNextHeat(race);

    assertTrue(race.getState() instanceof RaceOver);
    assertEquals(heatsPerPass, race.getHeats().size());
  }

  @Test
  public void testPracticeWithTimesThroughStillEnds() {
    Race race = buildRace(true, 2);
    int heats = race.getHeats().size();

    assertFalse(race.isUnlimitedPractice());
    goToLastHeat(race);
    assertTrue(race.isLastHeat());

    Common.advanceToNextHeat(race);

    assertTrue(race.getState() instanceof RaceOver);
    assertEquals(heats, race.getHeats().size());
  }

  // Practice without drivers: "Lane N" placeholders, no rotation

  private String laneDriverId(Heat heat, int lane) {
    return heat.getDrivers().get(lane).getActualDriver().getEntityId();
  }

  @Test
  public void testPracticeWithoutDriversFillsEveryLaneWithAPlaceholder() {
    Race race = buildRace(true, 0, new ArrayList<>());

    assertTrue(race.isLanePractice());
    assertEquals(2, race.getDrivers().size());
    assertEquals(1, race.getHeats().size());
    Heat heat = race.getCurrentHeat();
    assertEquals("Lane 1", heat.getDrivers().get(0).getActualDriver().getName());
    assertEquals("Lane 2", heat.getDrivers().get(1).getActualDriver().getName());
    // The lanes count as active, so the practice doesn't end straight away
    assertEquals(2, heat.getActiveDriverCount());
    assertFalse(race.getState() instanceof RaceOver);
  }

  @Test
  public void testLanePracticeKeepsLanesInEachNewSession() {
    Race race = buildRace(true, 0, new ArrayList<>());

    for (int i = 0; i < 3; i++) {
      Common.advanceToNextHeat(race);
    }

    assertEquals(4, race.getHeats().size());
    assertEquals(4, race.getCurrentHeat().getHeatNumber());
    assertEquals(
        PracticeSessions.LANE_PLACEHOLDER_ID_PREFIX + "1", laneDriverId(race.getCurrentHeat(), 0));
    assertEquals(
        PracticeSessions.LANE_PLACEHOLDER_ID_PREFIX + "2", laneDriverId(race.getCurrentHeat(), 1));
    assertFalse(race.getState() instanceof RaceOver);
  }

  @Test
  public void testDriverAssignedOnTheFlyStaysOnTheLane() {
    Race race = buildRace(true, 0, new ArrayList<>());
    Driver dave = new Driver("Dave", "DA", "d9", "9");
    DriverHeatData lane2 = race.getCurrentHeat().getDrivers().get(1);
    lane2.setDriver(new RaceParticipant(dave));
    lane2.setActualDriver(dave);

    Common.advanceToNextHeat(race);
    Common.advanceToNextHeat(race);

    assertEquals("d9", laneDriverId(race.getCurrentHeat(), 1));
    assertEquals(
        PracticeSessions.LANE_PLACEHOLDER_ID_PREFIX + "1", laneDriverId(race.getCurrentHeat(), 0));
  }

  @Test
  public void testLanePracticeWithTimesThroughHasOneHeatPerPassAndEnds() {
    Race race = buildRace(true, 3, new ArrayList<>());

    assertTrue(race.isLanePractice());
    assertFalse(race.isUnlimitedPractice());
    assertEquals(3, race.getHeats().size());
    race.setCurrentHeat(race.getHeats().get(2));
    Common.advanceToNextHeat(race);
    assertTrue(race.getState() instanceof RaceOver);
  }

  @Test
  public void testFindLanePlaceholder() {
    Race race = buildRace(true, 0, new ArrayList<>());

    RaceParticipant p = race.findLanePlaceholder(PracticeSessions.LANE_PLACEHOLDER_ID_PREFIX + "2");
    assertNotNull(p);
    assertEquals("Lane 2", p.getDriver().getName());
    assertNull(race.findLanePlaceholder(PracticeSessions.LANE_PLACEHOLDER_ID_PREFIX + "9"));
    assertNull(race.findLanePlaceholder(null));
  }

  // Practice with the drivers present that day: in their order, waiting drivers take turns

  private List<RaceParticipant> drivers(int n) {
    List<RaceParticipant> list = new ArrayList<>();
    for (int i = 1; i <= n; i++) {
      list.add(new RaceParticipant(new Driver("Driver " + i, "D" + i, "d" + i, "" + i), "p" + i));
    }
    return list;
  }

  private Map<String, Integer> sessionsPerDriver(Race race) {
    Map<String, Integer> counts = new HashMap<>();
    for (Heat h : race.getHeats()) {
      for (DriverHeatData dhd : h.getDrivers()) {
        counts.merge(dhd.getActualDriver().getEntityId(), 1, Integer::sum);
      }
    }
    return counts;
  }

  @Test
  public void testPickedDriversTakeTheLanesInTheirOrder() {
    Race race = buildRace(true, 0, drivers(4), 4);

    assertTrue(race.isLanePractice());
    for (int lane = 0; lane < 4; lane++) {
      assertEquals("d" + (lane + 1), laneDriverId(race.getCurrentHeat(), lane));
    }
  }

  @Test
  public void testFewerDriversThanLanesFillsTheRestWithPlaceholders() {
    Race race = buildRace(true, 0, drivers(3), 4);

    int placeholders = 0;
    for (int lane = 0; lane < 4; lane++) {
      if (laneDriverId(race.getCurrentHeat(), lane)
          .startsWith(PracticeSessions.LANE_PLACEHOLDER_ID_PREFIX)) {
        placeholders++;
      }
    }
    assertEquals(1, placeholders);
    assertEquals(
        PracticeSessions.LANE_PLACEHOLDER_ID_PREFIX + "4", laneDriverId(race.getCurrentHeat(), 3));
    // Nobody waits, so the lanes stay the same
    List<String> before = new ArrayList<>();
    for (int lane = 0; lane < 4; lane++) {
      before.add(laneDriverId(race.getCurrentHeat(), lane));
    }
    Common.advanceToNextHeat(race);
    for (int lane = 0; lane < 4; lane++) {
      assertEquals(before.get(lane), laneDriverId(race.getCurrentHeat(), lane));
    }
  }

  @Test
  public void testWaitingDriversRotateInSoEveryoneDrivesAboutTheSame() {
    Race race = buildRace(true, 0, drivers(6), 4);
    assertEquals(4, race.getCurrentHeat().getDrivers().size());

    for (int session = 2; session <= 9; session++) {
      Heat previous = race.getCurrentHeat();
      Common.advanceToNextHeat(race);
      Heat next = race.getCurrentHeat();

      // Everyone drives within one session of everyone else
      Map<String, Integer> counts = sessionsPerDriver(race);
      assertEquals(6, counts.size());
      int min = Collections.min(counts.values());
      int max = Collections.max(counts.values());
      assertTrue("session " + session + ": " + counts, max - min <= 1);

      // 4 different drivers on the lanes, 2 of them new, and those who stay keep their lane
      Set<String> nextIds = new HashSet<>();
      int stayed = 0;
      for (int lane = 0; lane < 4; lane++) {
        String id = laneDriverId(next, lane);
        nextIds.add(id);
        for (int l = 0; l < 4; l++) {
          if (id.equals(laneDriverId(previous, l))) {
            assertEquals("a driver who stays keeps the lane", l, lane);
            stayed++;
          }
        }
      }
      assertEquals(4, nextIds.size());
      assertEquals(2, stayed);
    }
    // 9 sessions x 4 lanes = 36 drives over 6 drivers = 6 each
    for (int count : sessionsPerDriver(race).values()) {
      assertEquals(6, count);
    }
  }

  @Test
  public void testDriverPutOnALaneDuringTheBreakDrivesTheNextSession() {
    Race race = buildRace(true, 0, drivers(6), 4);
    race.changeState(new HeatOver());
    Heat next = race.getOrCreateNextHeat();
    // The director puts Dave on lane 1 for the next session
    Driver dave = new Driver("Dave", "DA", "d9", "9");
    DriverHeatData lane1 = next.getDrivers().get(0);
    lane1.setDriver(new RaceParticipant(dave));
    lane1.setActualDriver(dave);
    race.addPracticeDriver(next, lane1.getDriver());

    Common.advanceToNextHeat(race);

    assertSame(next, race.getCurrentHeat());
    assertEquals("d9", laneDriverId(race.getCurrentHeat(), 0));
    // Dave now takes part in the rotation like everyone else
    for (int i = 0; i < 6; i++) {
      Common.advanceToNextHeat(race);
    }
    assertTrue(sessionsPerDriver(race).get("d9") >= 2);
  }
}
