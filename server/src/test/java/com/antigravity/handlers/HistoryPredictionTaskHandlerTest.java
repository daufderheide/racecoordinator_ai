package com.antigravity.handlers;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.models.RacePredictionRecord;
import com.antigravity.service.DriverRatingsLive;
import com.antigravity.service.RacePredictionService;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.util.ArrayList;
import java.util.List;
import org.junit.Before;
import org.junit.Test;

public class HistoryPredictionTaskHandlerTest {

  private DatabaseContext mockDbCtx;
  private Javalin mockJavalin;
  private HistoryPredictionTaskHandler handler;

  @Before
  public void setUp() throws Exception {
    String tmpDir = System.getProperty("java.io.tmpdir");
    java.io.File tempFile =
        new java.io.File(tmpDir, "history_pred_test_" + System.currentTimeMillis());
    tempFile.mkdirs();
    mockDbCtx =
        new DatabaseContext("testdb", null, tempFile.toPath().toString() + java.io.File.separator);
    mockJavalin = mock(Javalin.class);
    handler = new HistoryPredictionTaskHandler(mockDbCtx, mockJavalin);
    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(null);
  }

  @Test
  public void testRouteRegistration() {
    verify(mockJavalin).get(eq("/api/history/races"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/races/{id}"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/races/{id}/export"), any(), eq(Role.VIEWER));
    verify(mockJavalin).post(eq("/api/history/races/{id}/load"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).post(eq("/api/history/races/{id}/lap-sections"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin)
        .put(
            eq(
                "/api/history/races/{id}/heats/{heatNumber}/drivers/{lane}/laps/{lapIndex}/record-status"),
            any(),
            eq(Role.DIRECTOR));
    verify(mockJavalin).get(eq("/api/history/stats"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/drivers/{driverId}/stats"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/cars/stats"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/drivers/ratings"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/drivers/ratings/live"), any(), eq(Role.VIEWER));
    verify(mockJavalin).post(eq("/api/history/drivers/ratings/season"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/drivers/ratings/explorer"), any(), eq(Role.VIEWER));
    verify(mockJavalin)
        .post(eq("/api/history/drivers/ratings/explorer/season"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/drivers/ratings/settings"), any(), eq(Role.VIEWER));
    verify(mockJavalin).put(eq("/api/history/drivers/ratings/settings"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).post(eq("/api/history/drivers/ratings/reset"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).post(eq("/api/history/drivers/ratings/preview"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/history/drivers/ratings/sync/status"), any(), eq(Role.VIEWER));
    verify(mockJavalin)
        .put(eq("/api/history/drivers/ratings/sync/config"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).post(eq("/api/history/drivers/ratings/sync/now"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin)
        .post(eq("/api/history/drivers/ratings/sync/export"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin)
        .post(eq("/api/history/drivers/ratings/sync/import"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin)
        .post(eq("/api/history/drivers/ratings/sync/relay"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin)
        .post(eq("/api/history/races/{raceId}/ranking-exclusion"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).get(eq("/api/predictions/races/{id}"), any(), eq(Role.VIEWER));
    verify(mockJavalin).get(eq("/api/predictions/evaluations/{id}"), any(), eq(Role.VIEWER));
    verify(mockJavalin).post(eq("/api/predictions/preview"), any(), eq(Role.VIEWER));
  }

  @Test
  public void testIsStalePredictionRecord_NullRecordIsStale() {
    boolean stale = handler.isStalePredictionRecord(mockDbCtx, null, null, false);
    assertTrue("Null record should be stale", stale);
  }

  @Test
  public void testIsStalePredictionRecord_ValidStandingsNotStale() {
    RacePredictionRecord record = new RacePredictionRecord();
    RacePredictionRecord.PredictionSnapshot preRace = new RacePredictionRecord.PredictionSnapshot();
    List<RacePredictionRecord.DriverProjection> standings = new ArrayList<>();

    RacePredictionRecord.DriverProjection dp1 =
        new RacePredictionRecord.DriverProjection("d_1", "Driver 1", 1, 100.0, 0.0, 0.6, 0.9);
    dp1.setTotalSimulations(1000);
    RacePredictionRecord.DriverProjection dp2 =
        new RacePredictionRecord.DriverProjection("d_2", "Driver 2", 2, 98.0, 0.0, 0.4, 0.8);
    dp2.setTotalSimulations(1000);
    standings.add(dp1);
    standings.add(dp2);
    preRace.setProjectedStandings(standings);
    record.setPreRace(preRace);

    boolean stale = handler.isStalePredictionRecord(mockDbCtx, record, null, false);
    assertFalse("Valid standings should not be stale", stale);
  }

  @Test
  public void testGetPredictionEvaluationRecord_ActiveRaceNotOverReturns404() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("current");
    when(mockCtx.status(404)).thenReturn(mockCtx);

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    com.antigravity.models.Race mockRaceModel =
        new com.antigravity.models.Race.Builder().withEntityId("race_123").build();
    when(mockActiveRace.getRaceModel()).thenReturn(mockRaceModel);
    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.Racing());

    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(mockActiveRace);

    handler.getPredictionEvaluationRecord(mockCtx);

    verify(mockCtx).header("Cache-Control", "no-cache, no-store, must-revalidate");
    verify(mockCtx).status(404);
  }

  @Test
  public void testGetRaceHistoryList_Success() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("scope")).thenReturn("demo");
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);

    handler.getRaceHistoryList(mockCtx);
    verify(mockCtx).json(any());
  }

  @Test
  public void testGetRaceHistoryById_NotFound() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("non_existent_history_id");
    when(mockCtx.status(404)).thenReturn(mockCtx);

    handler.getRaceHistoryById(mockCtx);
    verify(mockCtx).status(404);
  }

  @Test
  public void testExportRaceHistoryCsv_NotFound() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("non_existent_history_id");
    when(mockCtx.status(404)).thenReturn(mockCtx);

    handler.exportRaceHistoryCsv(mockCtx);
    verify(mockCtx).status(404);
  }

  @Test
  public void testGetCarStatistics_EmptyHistoryGivesAnEmptyList() {
    // Car stats (#1210) come from the saved races; a fresh database has none.
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("groupBy")).thenReturn("class");
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);

    handler.getCarStatistics(mockCtx);
    verify(mockCtx).json(eq(new ArrayList<>()));
  }

  @Test
  public void testGetDriverRatings_EmptyHistoryGivesAnEmptyList() {
    // Driver ratings (#1252) come from the saved races; a fresh database has none.
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("kFactor")).thenReturn("24");
    when(mockCtx.queryParam("provisionalRaces")).thenReturn("3");
    when(mockCtx.queryParam("activeMonths")).thenReturn("12");
    when(mockCtx.queryParam("history")).thenReturn("true");

    handler.getDriverRatings(mockCtx);
    verify(mockCtx).json(eq(new ArrayList<>()));
  }

  @Test
  public void testGetDriverRatings_DemoSetWithFilters() {
    // The demo ranking set reads the demo races; a fresh database has none.
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("demo")).thenReturn("true");
    when(mockCtx.queryParam("kind")).thenReturn("team");
    when(mockCtx.queryParam("groups")).thenReturn("overall");
    when(mockCtx.queryParam("raceId")).thenReturn("sprint");
    when(mockCtx.queryParam("ids")).thenReturn("d1, d2");

    handler.getDriverRatings(mockCtx);
    verify(mockCtx).json(eq(new ArrayList<>()));
  }

  /** Saves race config "q" and one real run of it, Ann 1st and Bob 2nd. */
  private void saveRunOfQ(boolean excludedNow) {
    com.antigravity.models.Race q = // fqn-collision
        new com.antigravity.models.Race.Builder().withName("Q").withEntityId("q").build();
    com.antigravity.models.Race current = // fqn-collision
        new com.antigravity.models.Race.Builder()
            .from(q)
            .withExcludeFromRankings(excludedNow)
            .build();
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "races", com.antigravity.models.Race.class)
        .insert(current);
    com.antigravity.race.RaceParticipant ann =
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Ann", "", "d1", null));
    ann.setRank(1);
    com.antigravity.race.RaceParticipant bob =
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Bob", "", "d2", null));
    bob.setRank(2);
    com.antigravity.models.RaceHistoryRecord run = new com.antigravity.models.RaceHistoryRecord();
    run.setId("run1");
    run.setTimestamp(1L);
    run.setOriginalEntityId("q");
    run.setModel(q); // saved while it still counted
    run.setDrivers(new ArrayList<>(java.util.Arrays.asList(ann, bob)));
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "race_history", com.antigravity.models.RaceHistoryRecord.class)
        .save(run);
  }

  @SuppressWarnings("unchecked")
  private List<Object> ratingsJson() {
    Context mockCtx = mock(Context.class);
    handler.getDriverRatings(mockCtx);
    org.mockito.ArgumentCaptor<Object> json = org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(mockCtx).json(json.capture());
    return (List<Object>) json.getValue();
  }

  @Test
  public void testGetDriverRatings_RunsOfARaceStillCountedCount() {
    saveRunOfQ(false);
    assertTrue(ratingsJson().size() == 2);
  }

  @Test
  public void testGetDriverRatings_SwitchingTheRaceOffLaterDropsItsRuns() {
    // "Use for driver rankings" switched off after the race was run (#1252).
    saveRunOfQ(true);
    assertTrue(ratingsJson().isEmpty());
  }

  @Test
  public void testGetDriverRatings_BadNumberGives400() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("kFactor")).thenReturn("lots");
    when(mockCtx.status(400)).thenReturn(mockCtx);

    handler.getDriverRatings(mockCtx);
    verify(mockCtx).status(400);
  }

  @Test
  public void testGetLiveDriverRatings_NoActiveRaceReturnsHistoricalRankings() {
    saveRunOfQ(false);
    Context mockCtx = mock(Context.class);
    handler.getLiveDriverRatings(mockCtx);
    verify(mockCtx).header("Cache-Control", "no-cache, no-store, must-revalidate");
    org.mockito.ArgumentCaptor<Object> json = org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(mockCtx).json(json.capture());
    DriverRatingsLive.LiveRatingsResponse resp =
        (DriverRatingsLive.LiveRatingsResponse) json.getValue();
    assertFalse(resp.isActiveRace());
    assertTrue(resp.getRankings().size() == 2);
  }

  @Test
  public void testGetLiveDriverRatings_IsDemoFalseGivesTheRealRanking() {
    saveRunOfQ(false);
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("isDemo")).thenReturn("false");
    handler.getLiveDriverRatings(mockCtx);
    org.mockito.ArgumentCaptor<Object> json = org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(mockCtx).json(json.capture());
    DriverRatingsLive.LiveRatingsResponse resp =
        (DriverRatingsLive.LiveRatingsResponse) json.getValue();
    assertFalse(resp.isDemo());
    assertTrue(resp.getRankings().size() == 2);
  }

  @Test
  public void testGetLiveDriverRatings_IsDemoTrueGivesTheDemoRanking() {
    saveRunOfQ(false);
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("isDemo")).thenReturn("true");
    handler.getLiveDriverRatings(mockCtx);
    org.mockito.ArgumentCaptor<Object> json = org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(mockCtx).json(json.capture());
    DriverRatingsLive.LiveRatingsResponse resp =
        (DriverRatingsLive.LiveRatingsResponse) json.getValue();
    // The real run of Q is not in the demo ranking (#1252).
    assertTrue(resp.isDemo());
    assertTrue(resp.getRankings().isEmpty());
  }

  @Test
  public void testGetLiveDriverRatings_FiltersByRaceIdQueryParam() {
    saveRunOfQ(false);
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("raceId")).thenReturn("race_other");
    handler.getLiveDriverRatings(mockCtx);
    org.mockito.ArgumentCaptor<Object> json = org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(mockCtx).json(json.capture());
    DriverRatingsLive.LiveRatingsResponse resp =
        (DriverRatingsLive.LiveRatingsResponse) json.getValue();
    org.junit.Assert.assertEquals("race_other", resp.getScopeRaceId());
    assertTrue(resp.getRankings().isEmpty());
  }

  @Test
  public void testGetLiveDriverRatings_BadNumberGives400() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("kFactor")).thenReturn("invalid");
    when(mockCtx.status(400)).thenReturn(mockCtx);

    handler.getLiveDriverRatings(mockCtx);
    verify(mockCtx).status(400);
  }

  @Test
  public void testGetSeasonDriverRatings_EmptyBodyGives400() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.body()).thenReturn("");
    when(mockCtx.status(400)).thenReturn(mockCtx);

    handler.getSeasonDriverRatings(mockCtx);
    verify(mockCtx).status(400);
  }

  @Test
  public void testGetSeasonDriverRatings_EmptySeasonRacesGivesEmptyList() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.body()).thenReturn("{\"name\":\"Empty\",\"drops\":0,\"races\":[]}");

    handler.getSeasonDriverRatings(mockCtx);
    verify(mockCtx).json(eq(java.util.Collections.emptyList()));
  }

  @Test
  @SuppressWarnings("unchecked")
  public void testGetSeasonDriverRatings_ComputesOnlySeasonRaces() {
    saveRunOfQ(false); // Ann 1st, Bob 2nd at ts=1L
    // Add a second race where Bob beats Ann, and only put that race in the season payload.
    com.antigravity.race.RaceParticipant bob =
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Bob", "", "d2", null));
    bob.setRank(1);
    com.antigravity.race.RaceParticipant ann =
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Ann", "", "d1", null));
    ann.setRank(2);
    com.antigravity.models.RaceHistoryRecord seasonRun =
        new com.antigravity.models.RaceHistoryRecord();
    seasonRun.setId("run_season");
    seasonRun.setTimestamp(2000L);
    seasonRun.setOriginalEntityId("q");
    seasonRun.setDrivers(new ArrayList<>(java.util.Arrays.asList(bob, ann)));
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "race_history", com.antigravity.models.RaceHistoryRecord.class)
        .save(seasonRun);

    Context mockCtx = mock(Context.class);
    when(mockCtx.body())
        .thenReturn(
            "{\"entity_id\":\"s1\",\"name\":\"Season\",\"drops\":0,\"races\":[{\"race_id\":\"1\",\"race_name\":\"Q\",\"timestamp\":2000,\"history_record_id\":\"run_season\",\"driver_results\":[]}]}");

    handler.getSeasonDriverRatings(mockCtx);
    org.mockito.ArgumentCaptor<Object> json = org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(mockCtx).json(json.capture());
    List<com.antigravity.service.DriverRatings.Rating> ratings =
        (List<com.antigravity.service.DriverRatings.Rating>) json.getValue();
    org.junit.Assert.assertEquals(2, ratings.size());
    org.junit.Assert.assertEquals("d2", ratings.get(0).getId());
    org.junit.Assert.assertEquals(1, ratings.get(0).getPosition());
    org.junit.Assert.assertEquals(1, ratings.get(0).getRaces());
    org.junit.Assert.assertEquals(1532.0, ratings.get(0).getRating(), 0.001);
  }

  @Test
  public void testGetGlobalStatistics_Success() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.queryParam("raceId")).thenReturn("race_abc");
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);

    handler.getGlobalStatistics(mockCtx);
    verify(mockCtx).json(any());
  }

  @Test
  public void testGetDriverStatistics_NotFound() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("driverId")).thenReturn("unknown_driver");
    when(mockCtx.queryParam("raceId")).thenReturn("race_xyz");
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);

    handler.getDriverStatistics(mockCtx);
    verify(mockCtx).json(any());
  }

  @Test
  public void testGetRacePredictionRecord_NotFound() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("missing_race_prediction");
    when(mockCtx.status(404)).thenReturn(mockCtx);

    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(null);

    handler.getRacePredictionRecord(mockCtx);
    verify(mockCtx).status(404);
  }

  @Test
  public void testIsStalePredictionRecord_VariousConditions() {
    // Missing simulations in projection
    RacePredictionRecord record = new RacePredictionRecord();
    RacePredictionRecord.PredictionSnapshot preRace = new RacePredictionRecord.PredictionSnapshot();
    List<RacePredictionRecord.DriverProjection> standings = new ArrayList<>();
    RacePredictionRecord.DriverProjection dp1 =
        new RacePredictionRecord.DriverProjection("d_1", "Driver 1", 1, 100.0, 0.0, 0.6, 0.9);
    dp1.setTotalSimulations(0); // 0 simulations -> stale
    standings.add(dp1);
    preRace.setProjectedStandings(standings);
    record.setPreRace(preRace);

    assertTrue(handler.isStalePredictionRecord(mockDbCtx, record, null, false));

    // Empty lane driver in standings -> stale
    standings.clear();
    RacePredictionRecord.DriverProjection dpEmpty =
        new RacePredictionRecord.DriverProjection(
            "EMPTY_LANE", "Empty Lane", 1, 100.0, 0.0, 0.6, 0.9);
    dpEmpty.setTotalSimulations(1000);
    standings.add(dpEmpty);
    preRace.setProjectedStandings(standings);
    record.setPreRace(preRace);

    assertTrue(handler.isStalePredictionRecord(mockDbCtx, record, null, false));

    // Fallback rank -1 -> stale
    standings.clear();
    RacePredictionRecord.DriverProjection dpFallback =
        new RacePredictionRecord.DriverProjection("d_1", "Driver 1", -1, 100.0, 0.0, 0.6, 0.9);
    dpFallback.setTotalSimulations(1000);
    standings.add(dpFallback);
    preRace.setProjectedStandings(standings);
    record.setPreRace(preRace);

    assertTrue(handler.isStalePredictionRecord(mockDbCtx, record, null, false));
  }

  @Test
  public void testIsDriverTrackStatsUpdated_NullConditions() {
    assertFalse(handler.isDriverTrackStatsUpdated(null, null, null, false));
    assertFalse(handler.isDriverTrackStatsUpdated(mockDbCtx, null, null, false));

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    when(mockActiveRace.getRaceModel()).thenReturn(null);
    assertFalse(handler.isDriverTrackStatsUpdated(mockDbCtx, null, mockActiveRace, false));
  }

  @Test
  public void testUpdateHistoryLapRecordStatus_NotFound() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("missing_hist_id");
    when(mockCtx.pathParam("heatNumber")).thenReturn("1");
    when(mockCtx.pathParam("lane")).thenReturn("0");
    when(mockCtx.pathParam("lapIndex")).thenReturn("0");
    java.util.HashMap<String, Object> body = new java.util.HashMap<>();
    body.put("countTowardsRecords", false);
    when(mockCtx.bodyAsClass(java.util.HashMap.class)).thenReturn(body);
    when(mockCtx.status(404)).thenReturn(mockCtx);

    handler.updateHistoryLapRecordStatus(mockCtx);
    verify(mockCtx).status(404);
  }

  @Test
  public void testUpdateHistoryLapRecordStatus_ValidationAndSuccess() {
    com.antigravity.models.RaceHistoryRecord history =
        new com.antigravity.models.RaceHistoryRecord();
    history.setId("hist_123");
    history.setOriginalEntityId("race_123");
    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId("race_123")
            .withName("Past Race")
            .build();
    history.setModel(raceModel);

    com.antigravity.race.DriverHeatData dhd = new com.antigravity.race.DriverHeatData();
    dhd.setLane(0);
    dhd.addLap(2.5, false, true);
    dhd.addLap(6.0, false, true);

    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Collections.singletonList(dhd), false);
    history.setHeats(new java.util.ArrayList<>(java.util.Collections.singletonList(heat)));

    com.antigravity.service.DatabaseService.getInstance()
        .saveRawRaceHistoryRecord(mockDbCtx, history);

    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_123");
    when(mockCtx.pathParam("heatNumber")).thenReturn("99"); // Heat not found
    when(mockCtx.pathParam("lane")).thenReturn("0");
    when(mockCtx.pathParam("lapIndex")).thenReturn("0");
    java.util.HashMap<String, Object> body = new java.util.HashMap<>();
    body.put("countTowardsRecords", false);
    when(mockCtx.bodyAsClass(java.util.HashMap.class)).thenReturn(body);
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);

    handler.updateHistoryLapRecordStatus(mockCtx);
    verify(mockCtx).status(400);

    // Invalid lap index
    when(mockCtx.pathParam("heatNumber")).thenReturn("1");
    when(mockCtx.pathParam("lapIndex")).thenReturn("99");
    handler.updateHistoryLapRecordStatus(mockCtx);
    verify(mockCtx, org.mockito.Mockito.atLeastOnce()).status(400);

    // Valid lap index 0 (disallow fastest lap)
    when(mockCtx.pathParam("lapIndex")).thenReturn("0");
    handler.updateHistoryLapRecordStatus(mockCtx);
    verify(mockCtx).status(200);

    com.antigravity.models.RaceHistoryRecord updated =
        com.antigravity.service.DatabaseService.getInstance()
            .getRaceHistoryById(mockDbCtx, "hist_123", false);
    org.junit.Assert.assertNotNull(updated);
    org.junit.Assert.assertFalse(
        updated.getHeats().get(0).getDrivers().get(0).getLaps().get(0).isCountTowardsRecords());
    org.junit.Assert.assertEquals(
        6.0, updated.getHeats().get(0).getDrivers().get(0).getBestLapTime(), 0.001);
  }

  @Test
  public void testUpdateHistoryLapRecordStatus_FallbackDemoScope() {
    com.antigravity.models.RaceHistoryRecord demoHistory =
        new com.antigravity.models.RaceHistoryRecord();
    demoHistory.setId("hist_demo_404");
    demoHistory.setDemo(true);
    demoHistory.setOriginalEntityId("race_demo_1");
    demoHistory.setModel(
        new com.antigravity.models.Race.Builder()
            .withEntityId("race_demo_1")
            .withName("Demo")
            .build());
    demoHistory.setTrack(
        new com.antigravity.models.Track.Builder()
            .name("Demo Track")
            .lanes(new java.util.ArrayList<>())
            .build());
    demoHistory.setDrivers(new java.util.ArrayList<>());
    demoHistory.setStatistics(new com.antigravity.race.RaceStatistics());

    com.antigravity.race.DriverHeatData dhd = new com.antigravity.race.DriverHeatData();
    dhd.setLane(0);
    dhd.addLap(3.5, false, true);

    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Collections.singletonList(dhd), false);
    demoHistory.setHeats(new java.util.ArrayList<>(java.util.Collections.singletonList(heat)));

    com.antigravity.service.DatabaseService.getInstance()
        .saveRawRaceHistoryRecord(mockDbCtx, demoHistory);

    // Request does not have demo param (defaults to PRODUCTION)
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_demo_404");
    when(mockCtx.pathParam("heatNumber")).thenReturn("1");
    when(mockCtx.pathParam("lane")).thenReturn("0");
    when(mockCtx.pathParam("lapIndex")).thenReturn("0");
    java.util.HashMap<String, Object> body = new java.util.HashMap<>();
    body.put("countTowardsRecords", false);
    when(mockCtx.bodyAsClass(java.util.HashMap.class)).thenReturn(body);
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);

    handler.updateHistoryLapRecordStatus(mockCtx);
    verify(mockCtx).status(200);

    com.antigravity.models.RaceHistoryRecord updated =
        com.antigravity.service.DatabaseService.getInstance()
            .getRaceHistoryById(mockDbCtx, "hist_demo_404", true);
    org.junit.Assert.assertNotNull(updated);
    org.junit.Assert.assertFalse(
        updated.getHeats().get(0).getDrivers().get(0).getLaps().get(0).isCountTowardsRecords());

    // Also test getRaceHistoryById fallback
    Context mockGetCtx = mock(Context.class);
    when(mockGetCtx.pathParam("id")).thenReturn("hist_demo_404");
    handler.getRaceHistoryById(mockGetCtx);
    verify(mockGetCtx).json(any(com.antigravity.models.RaceHistoryRecord.class));
  }

  @Test
  public void testUpdateHistoryLapRecordStatus_MultipleDriversWithZeroLane() {
    com.antigravity.models.RaceHistoryRecord history =
        new com.antigravity.models.RaceHistoryRecord();
    history.setId("hist_multilane");
    history.setOriginalEntityId("race_multilane");
    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId("race_multilane")
            .withName("Multi Lane Race")
            .build();
    history.setModel(raceModel);

    // Driver 0 has 0 laps (sitout / empty lane)
    com.antigravity.race.DriverHeatData dhd0 = new com.antigravity.race.DriverHeatData();
    dhd0.setLane(0);

    // Driver 1 has 2 laps, but lane is also uninitialized (0)
    com.antigravity.race.DriverHeatData dhd1 = new com.antigravity.race.DriverHeatData();
    dhd1.setLane(0);
    dhd1.addLap(3.2, false, true);
    dhd1.addLap(3.8, false, true);

    // Driver 2 has 1 lap, lane uninitialized (0)
    com.antigravity.race.DriverHeatData dhd2 = new com.antigravity.race.DriverHeatData();
    dhd2.setLane(0);
    dhd2.addLap(4.0, false, true);

    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Arrays.asList(dhd0, dhd1, dhd2), false);
    history.setHeats(new java.util.ArrayList<>(java.util.Collections.singletonList(heat)));

    com.antigravity.service.DatabaseService.getInstance()
        .saveRawRaceHistoryRecord(mockDbCtx, history);

    // Request to disallow lap 0 on lane 1 (Driver 1)
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_multilane");
    when(mockCtx.pathParam("heatNumber")).thenReturn("1");
    when(mockCtx.pathParam("lane")).thenReturn("1");
    when(mockCtx.pathParam("lapIndex")).thenReturn("0");
    java.util.HashMap<String, Object> body = new java.util.HashMap<>();
    body.put("countTowardsRecords", false);
    when(mockCtx.bodyAsClass(java.util.HashMap.class)).thenReturn(body);
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);

    handler.updateHistoryLapRecordStatus(mockCtx);
    verify(mockCtx).status(200);

    com.antigravity.models.RaceHistoryRecord updated =
        com.antigravity.service.DatabaseService.getInstance()
            .getRaceHistoryById(mockDbCtx, "hist_multilane", false);
    org.junit.Assert.assertNotNull(updated);
    // Driver 0 is untouched
    org.junit.Assert.assertTrue(updated.getHeats().get(0).getDrivers().get(0).getLaps().isEmpty());
    // Driver 1's lap 0 is now disallowed
    org.junit.Assert.assertFalse(
        updated.getHeats().get(0).getDrivers().get(1).getLaps().get(0).isCountTowardsRecords());
    // Driver 1's new best lap is 3.8
    org.junit.Assert.assertEquals(
        3.8, updated.getHeats().get(0).getDrivers().get(1).getBestLapTime(), 0.001);
  }

  @Test
  public void testLoadRaceHistory_ConflictWhenRaceRunning() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_123");
    when(mockCtx.status(409)).thenReturn(mockCtx);

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.Racing());
    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(mockActiveRace);

    handler.loadRaceHistory(mockCtx);
    verify(mockCtx).status(409);
  }

  @Test
  public void testLoadRaceHistory_NotFound() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("non_existent_history");
    when(mockCtx.status(404)).thenReturn(mockCtx);

    handler.loadRaceHistory(mockCtx);
    verify(mockCtx).status(404);
  }

  @Test
  public void testLoadRaceHistory_Success() {
    com.antigravity.models.RaceHistoryRecord history =
        new com.antigravity.models.RaceHistoryRecord();
    history.setId("hist_load_test");
    history.setOriginalEntityId("race_load_test");
    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId("race_load_test")
            .withName("Load Race")
            .build();
    history.setModel(raceModel);
    history.setTrack(com.antigravity.service.DatabaseService.getInstance().getFactoryTrack());
    com.antigravity.service.DatabaseService.getInstance()
        .saveRawRaceHistoryRecord(mockDbCtx, history);

    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_load_test");
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);
    when(mockCtx.result(any(String.class))).thenReturn(mockCtx);

    handler.loadRaceHistory(mockCtx);
    verify(mockCtx).status(200);

    com.antigravity.race.Race loaded =
        com.antigravity.race.ClientSubscriptionManager.getInstance().getRace();
    org.junit.Assert.assertNotNull(loaded);
    org.junit.Assert.assertEquals("hist_load_test", loaded.getHistoryRecordId());
  }

  @Test
  public void testExportRaceHistoryCsv_Success() {
    com.antigravity.models.RaceHistoryRecord history =
        new com.antigravity.models.RaceHistoryRecord();
    history.setId("hist_export_test");
    history.setOriginalEntityId("race_export_test");
    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId("race_export_test")
            .withName("Export Race")
            .build();
    history.setModel(raceModel);
    history.setTrack(com.antigravity.service.DatabaseService.getInstance().getFactoryTrack());
    com.antigravity.service.DatabaseService.getInstance()
        .saveRawRaceHistoryRecord(mockDbCtx, history);

    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_export_test");
    when(mockCtx.header(any(String.class), any(String.class))).thenReturn(mockCtx);
    when(mockCtx.contentType(any(String.class))).thenReturn(mockCtx);
    when(mockCtx.result(any(String.class))).thenReturn(mockCtx);
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);

    handler.exportRaceHistoryCsv(mockCtx);
    verify(mockCtx).contentType("text/csv");
  }

  @Test
  public void testUpdateHistoryLapSections_EmptyUpdatesReturns400() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_updates");
    when(mockCtx.bodyAsClass(List.class)).thenReturn(new ArrayList<>());
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);
    when(mockCtx.result(any(String.class))).thenReturn(mockCtx);

    handler.updateHistoryLapSections(mockCtx);
    verify(mockCtx).status(400);
  }

  @Test
  public void testUpdateHistoryLapSections_NotFoundReturns404() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_non_existent");
    List<java.util.Map<String, Object>> updates = new ArrayList<>();
    java.util.Map<String, Object> update = new java.util.HashMap<>();
    update.put("heatNumber", 1);
    updates.add(update);
    when(mockCtx.bodyAsClass(List.class)).thenReturn(updates);
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);
    when(mockCtx.result(any(String.class))).thenReturn(mockCtx);

    handler.updateHistoryLapSections(mockCtx);
    verify(mockCtx).status(404);
  }

  @Test
  public void testUpdateHistoryLapSections_Success() {
    com.antigravity.models.RaceHistoryRecord history =
        new com.antigravity.models.RaceHistoryRecord();
    history.setId("hist_sections_test");
    history.setOriginalEntityId("race_sections_test");
    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId("race_sections_test")
            .withName("Sections Race")
            .build();
    history.setModel(raceModel);
    history.setTrack(com.antigravity.service.DatabaseService.getInstance().getFactoryTrack());

    com.antigravity.race.RaceParticipant p =
        new com.antigravity.race.RaceParticipant(new com.antigravity.models.Driver("Dave", "D"));
    history.setDrivers(java.util.Collections.singletonList(p));

    com.antigravity.race.DriverHeatData dhd = new com.antigravity.race.DriverHeatData();
    dhd.setLane(0);
    dhd.setDriver(p);
    dhd.addLap(3.5, false, true);

    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Collections.singletonList(dhd), false);
    history.setHeats(new java.util.ArrayList<>(java.util.Collections.singletonList(heat)));

    com.antigravity.service.DatabaseService.getInstance()
        .saveRawRaceHistoryRecord(mockDbCtx, history);

    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("hist_sections_test");
    List<java.util.Map<String, Object>> updates = new ArrayList<>();
    java.util.Map<String, Object> update = new java.util.HashMap<>();
    update.put("heatNumber", 1);
    update.put("lane", 0);
    update.put("userLaps", 0.75);
    updates.add(update);
    when(mockCtx.bodyAsClass(List.class)).thenReturn(updates);
    when(mockCtx.status(any(Integer.class))).thenReturn(mockCtx);
    when(mockCtx.result(any(String.class))).thenReturn(mockCtx);

    handler.updateHistoryLapSections(mockCtx);
    verify(mockCtx).status(200);

    com.antigravity.models.RaceHistoryRecord updated =
        com.antigravity.service.DatabaseService.getInstance()
            .getRaceHistoryById(mockDbCtx, "hist_sections_test", false);
    org.junit.Assert.assertNotNull(updated);
    org.junit.Assert.assertEquals(
        0.75, updated.getHeats().get(0).getDrivers().get(0).getUserLaps(), 0.001);
  }

  @Test
  public void testConcurrentGetRacePredictionRecordDeduplication() throws Exception {
    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withName("DeduplicationTest")
            .withEntityId("dedup_race_id")
            .build();
    com.antigravity.models.Driver driver =
        new com.antigravity.models.Driver.Builder().withName("D1").withEntityId("d1").build();
    com.antigravity.race.RaceParticipant p1 = new com.antigravity.race.RaceParticipant(driver);
    com.antigravity.race.DriverHeatData dhd = new com.antigravity.race.DriverHeatData(p1);
    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Collections.singletonList(dhd), false);

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    when(mockActiveRace.getRaceModel()).thenReturn(raceModel);
    when(mockActiveRace.getDrivers()).thenReturn(java.util.Collections.singletonList(p1));
    when(mockActiveRace.getHeats()).thenReturn(java.util.Collections.singletonList(heat));
    when(mockActiveRace.getCurrentHeat()).thenReturn(heat);
    when(mockActiveRace.isDemoMode()).thenReturn(true);
    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.NotStarted());

    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(mockActiveRace);

    Context ctx1 = mock(Context.class);
    when(ctx1.pathParam("id")).thenReturn("dedup_race_id");
    when(ctx1.queryParam("isDemo")).thenReturn("true");

    Context ctx2 = mock(Context.class);
    when(ctx2.pathParam("id")).thenReturn("dedup_race_id");
    when(ctx2.queryParam("isDemo")).thenReturn("true");

    java.util.concurrent.ExecutorService pool =
        java.util.concurrent.Executors.newFixedThreadPool(2);
    java.util.concurrent.Future<?> f1 = pool.submit(() -> handler.getRacePredictionRecord(ctx1));
    java.util.concurrent.Future<?> f2 = pool.submit(() -> handler.getRacePredictionRecord(ctx2));

    f1.get(5, java.util.concurrent.TimeUnit.SECONDS);
    f2.get(5, java.util.concurrent.TimeUnit.SECONDS);
    pool.shutdown();

    verify(ctx1).json(any(RacePredictionRecord.class));
    verify(ctx2).json(any(RacePredictionRecord.class));
  }

  @Test
  public void testGetRacePredictionRecord_StaleReturnsCachedImmediatelyAndTriggersBackgroundRecalc()
      throws Exception {
    String raceId = "stale_pred_race";
    String trackId = "track_1";

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withName("StalePredRace")
            .withEntityId(raceId)
            .withTrackEntityId(trackId)
            .build();

    com.antigravity.models.Driver d1 =
        new com.antigravity.models.Driver.Builder().withName("D1").withEntityId("d1").build();
    com.antigravity.models.Driver d2 =
        new com.antigravity.models.Driver.Builder().withName("D2").withEntityId("d2").build();

    com.antigravity.race.RaceParticipant p1 = new com.antigravity.race.RaceParticipant(d1);
    com.antigravity.race.RaceParticipant p2 = new com.antigravity.race.RaceParticipant(d2);
    com.antigravity.race.DriverHeatData dhd1 = new com.antigravity.race.DriverHeatData(p1);
    dhd1.setLane(0);
    com.antigravity.race.DriverHeatData dhd2 = new com.antigravity.race.DriverHeatData(p2);
    dhd2.setLane(1);
    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Arrays.asList(dhd1, dhd2), false);

    RacePredictionRecord cachedRecord = new RacePredictionRecord();
    cachedRecord.setId(raceId);
    cachedRecord.setRaceId(raceId);
    cachedRecord.setTimestamp(1000L);

    RacePredictionRecord.PredictionSnapshot preRace = new RacePredictionRecord.PredictionSnapshot();
    List<RacePredictionRecord.DriverProjection> standings = new ArrayList<>();
    RacePredictionRecord.DriverProjection dp1 =
        new RacePredictionRecord.DriverProjection("d1", "D1", 1, 100.0, 0.0, 0.6, 0.9);
    dp1.setTotalSimulations(1000);
    RacePredictionRecord.DriverProjection dp2 =
        new RacePredictionRecord.DriverProjection("d2", "D2", 2, 98.0, 0.0, 0.4, 0.8);
    dp2.setTotalSimulations(1000);
    standings.add(dp1);
    standings.add(dp2);
    preRace.setProjectedStandings(standings);
    cachedRecord.setPreRace(preRace);

    com.antigravity.service.DatabaseService.getInstance()
        .saveRacePredictionRecord(mockDbCtx, cachedRecord, false);

    // Save driver track stats with timestamp > 1000L to trigger isStalePredictionRecord
    com.antigravity.models.DriverTrackStats dts = new com.antigravity.models.DriverTrackStats();
    dts.setId("d1_" + trackId);
    dts.setDriverId("d1");
    dts.setTrackId(trackId);
    dts.setLastUpdated(5000L);
    com.antigravity.service.DatabaseService.getInstance()
        .saveDriverTrackStats(mockDbCtx, dts, false);

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    when(mockActiveRace.getRaceModel()).thenReturn(raceModel);
    when(mockActiveRace.getDrivers()).thenReturn(java.util.Arrays.asList(p1, p2));
    when(mockActiveRace.getHeats()).thenReturn(java.util.Collections.singletonList(heat));
    when(mockActiveRace.getCurrentHeat()).thenReturn(heat);
    when(mockActiveRace.isDemoMode()).thenReturn(false);
    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.NotStarted());

    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(mockActiveRace);

    Context ctx = mock(Context.class);
    when(ctx.pathParam("id")).thenReturn(raceId);

    // Call getRacePredictionRecord
    handler.getRacePredictionRecord(ctx);

    // 1. Must return cached record immediately without blocking
    org.mockito.ArgumentCaptor<RacePredictionRecord> captor =
        org.mockito.ArgumentCaptor.forClass(RacePredictionRecord.class);
    verify(ctx).json(captor.capture());
    RacePredictionRecord returned = captor.getValue();
    org.junit.Assert.assertNotNull(returned);
    org.junit.Assert.assertEquals(1000L, returned.getTimestamp());

    // 2. Wait for background recalculation to finish
    HistoryPredictionTaskHandler.flushBackgroundPredictions();

    // 3. Database should now contain the refreshed record
    RacePredictionRecord updated =
        com.antigravity.service.DatabaseService.getInstance()
            .getRacePredictionRecord(mockDbCtx, raceId, false);
    org.junit.Assert.assertNotNull(updated);
    org.junit.Assert.assertTrue(
        "Updated timestamp should be > 1000L: " + updated.getTimestamp(),
        updated.getTimestamp() > 1000L);
  }

  @Test
  public void testGetRacePredictionRecord_ForceRecalculateBypassesCache() {
    String raceId = "force_recalc_race";
    String trackId = "track_1";

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withName("ForceRecalcRace")
            .withEntityId(raceId)
            .withTrackEntityId(trackId)
            .build();

    com.antigravity.models.Driver d1 =
        new com.antigravity.models.Driver.Builder().withName("D1").withEntityId("d1").build();

    com.antigravity.race.RaceParticipant p1 = new com.antigravity.race.RaceParticipant(d1);
    com.antigravity.race.DriverHeatData dhd1 = new com.antigravity.race.DriverHeatData(p1);
    dhd1.setLane(0);
    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Collections.singletonList(dhd1), false);

    RacePredictionRecord cachedRecord = new RacePredictionRecord();
    cachedRecord.setId(raceId);
    cachedRecord.setRaceId(raceId);
    cachedRecord.setTimestamp(1000L);
    com.antigravity.service.DatabaseService.getInstance()
        .saveRacePredictionRecord(mockDbCtx, cachedRecord, false);

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    when(mockActiveRace.getRaceModel()).thenReturn(raceModel);
    when(mockActiveRace.getDrivers()).thenReturn(java.util.Collections.singletonList(p1));
    when(mockActiveRace.getHeats()).thenReturn(java.util.Collections.singletonList(heat));
    when(mockActiveRace.getCurrentHeat()).thenReturn(heat);
    when(mockActiveRace.isDemoMode()).thenReturn(false);
    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.NotStarted());

    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(mockActiveRace);

    Context ctx = mock(Context.class);
    when(ctx.pathParam("id")).thenReturn(raceId);
    when(ctx.queryParam("force")).thenReturn("true");

    handler.getRacePredictionRecord(ctx);

    org.mockito.ArgumentCaptor<RacePredictionRecord> captor =
        org.mockito.ArgumentCaptor.forClass(RacePredictionRecord.class);
    verify(ctx).json(captor.capture());
    RacePredictionRecord returned = captor.getValue();
    org.junit.Assert.assertNotNull(returned);
    org.junit.Assert.assertTrue(
        "Forced recalc should return newly computed timestamp > 1000L",
        returned.getTimestamp() > 1000L);
  }

  private void seedRatingRaceHistory(
      String id, String raceId, String raceName, long when, boolean demo, int winnerIndex) {
    com.antigravity.models.Driver d1 =
        new com.antigravity.models.Driver.Builder().withName("Ann").withEntityId("d1").build();
    com.antigravity.models.Driver d2 =
        new com.antigravity.models.Driver.Builder().withName("Bob").withEntityId("d2").build();
    com.antigravity.race.RaceParticipant p1 = new com.antigravity.race.RaceParticipant(d1);
    p1.setRank(winnerIndex == 0 ? 1 : 2);
    com.antigravity.race.RaceParticipant p2 = new com.antigravity.race.RaceParticipant(d2);
    p2.setRank(winnerIndex == 1 ? 1 : 2);

    com.antigravity.models.RaceHistoryRecord rec = new com.antigravity.models.RaceHistoryRecord();
    rec.setId(id);
    rec.setOriginalEntityId(raceId);
    rec.setModel(
        new com.antigravity.models.Race.Builder().withEntityId(raceId).withName(raceName).build());
    rec.setTimestamp(when);
    rec.setDemo(demo);
    rec.setDrivers(java.util.Arrays.asList(p1, p2));

    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx,
            demo ? "demo_race_history" : "race_history",
            com.antigravity.models.RaceHistoryRecord.class)
        .save(rec);
  }

  @Test
  public void testEloSettingsAndResetLifecycle() {
    Context putCtx = mock(Context.class);
    when(putCtx.body())
        .thenReturn(
            "{\"k_factor\":40,\"start_rating\":1600,\"provisional_races\":3,\"provisional_multiplier\":1.5}");
    handler.updateEloSettings(putCtx);

    org.mockito.ArgumentCaptor<com.antigravity.models.EloSettings> settingsCaptor =
        org.mockito.ArgumentCaptor.forClass(com.antigravity.models.EloSettings.class);
    verify(putCtx).json(settingsCaptor.capture());
    org.junit.Assert.assertEquals(40.0, settingsCaptor.getValue().getKFactor(), 0.01);
    org.junit.Assert.assertEquals(1600.0, settingsCaptor.getValue().getStartRating(), 0.01);

    seedRatingRaceHistory("h1", "race-1", "Sprint", 1000L, false, 0);
    seedRatingRaceHistory("h2", "race-1", "Sprint", 3000L, false, 1);

    // Reset Overall with cutoff timestamp 2000 -> only h2 counts.
    Context resetCtx = mock(Context.class);
    when(resetCtx.body()).thenReturn("{\"scope\":\"overall\",\"timestamp\":2000}");
    handler.resetEloRatings(resetCtx);

    Context explorerCtx = mock(Context.class);
    when(explorerCtx.queryParam("scope")).thenReturn("overall");
    when(explorerCtx.queryParam("demo")).thenReturn("false");
    handler.getEloExplorer(explorerCtx);

    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.ExplorerResponse>
        expCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.ExplorerResponse.class);
    verify(explorerCtx).json(expCaptor.capture());
    com.antigravity.service.DriverRatingsAudit.ExplorerResponse exp = expCaptor.getValue();
    org.junit.Assert.assertEquals(1, exp.getCountedRacesCount());
    org.junit.Assert.assertEquals(2, exp.getTotalRacesCount());
    org.junit.Assert.assertEquals("Bob", exp.getRankings().get(0).getName());

    // Restore via action=clear -> both h1 and h2 count again.
    Context clearCtx = mock(Context.class);
    when(clearCtx.body()).thenReturn("{\"scope\":\"overall\",\"action\":\"clear\"}");
    handler.resetEloRatings(clearCtx);

    Context restoredCtx = mock(Context.class);
    when(restoredCtx.queryParam("scope")).thenReturn("overall");
    when(restoredCtx.queryParam("demo")).thenReturn("false");
    handler.getEloExplorer(restoredCtx);

    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.ExplorerResponse>
        restoredCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.ExplorerResponse.class);
    verify(restoredCtx).json(restoredCaptor.capture());
    org.junit.Assert.assertEquals(2, restoredCaptor.getValue().getCountedRacesCount());
  }

  @Test
  public void testGetEloExplorerPerRaceSeasonAndPreviewAndExclusion() {
    seedRatingRaceHistory("h1", "race-1", "Sprint", 1000L, false, 0);
    seedRatingRaceHistory("h2", "race-2", "Enduro", 2000L, false, 1);

    com.antigravity.models.Race savedRace =
        new com.antigravity.models.Race.Builder().withEntityId("race-1").withName("Sprint").build();
    com.antigravity.service.DatabaseService.getInstance().saveRace(mockDbCtx, savedRace);

    Context raceExpCtx = mock(Context.class);
    when(raceExpCtx.queryParam("scope")).thenReturn("race");
    when(raceExpCtx.queryParam("raceId")).thenReturn("race-1");
    when(raceExpCtx.queryParam("demo")).thenReturn("false");
    handler.getEloExplorer(raceExpCtx);

    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.ExplorerResponse>
        raceCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.ExplorerResponse.class);
    verify(raceExpCtx).json(raceCaptor.capture());
    org.junit.Assert.assertEquals("race", raceCaptor.getValue().getScope());
    org.junit.Assert.assertEquals("race-1", raceCaptor.getValue().getRaceId());
    org.junit.Assert.assertEquals(1, raceCaptor.getValue().getCountedRacesCount());

    // Toggle ranking exclusion on race-1
    Context exclCtx = mock(Context.class);
    when(exclCtx.pathParam("raceId")).thenReturn("race-1");
    when(exclCtx.body()).thenReturn("{\"exclude\":true}");
    handler.updateRaceRankingExclusion(exclCtx);
    org.junit.Assert.assertTrue(
        com.antigravity.service.DatabaseService.getInstance()
            .getRace(mockDbCtx, "race-1")
            .isExcludeFromRankings());

    // Preview matchup
    Context prevCtx = mock(Context.class);
    when(prevCtx.body())
        .thenReturn(
            "{\"scope\":\"overall\",\"entrants\":[{\"kind\":\"driver\",\"id\":\"d1\",\"name\":\"Ann\"},{\"kind\":\"driver\",\"id\":\"d2\",\"name\":\"Bob\"}]}");
    handler.previewEloMatchups(prevCtx);
    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.PreviewResponse>
        prevCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.PreviewResponse.class);
    verify(prevCtx).json(prevCaptor.capture());
    org.junit.Assert.assertEquals(2, prevCaptor.getValue().getEntrants().size());
  }

  @Test
  public void testGetEloExplorerDefaultsToLastRunRaceAndSeasonWhenNoneViewed() {
    seedRatingRaceHistory("h1", "race-1", "Sprint", 1000L, false, 0);
    seedRatingRaceHistory("h2", "race-2", "Enduro", 3000L, false, 1);
    seedRatingRaceHistory("h3", "race-1", "Sprint", 5000L, true, 0);

    // Without raceId, real per-race defaults to the last run real race (race-2),
    // even though race-1 has a newer demo run.
    Context defaultRealRaceCtx = mock(Context.class);
    when(defaultRealRaceCtx.queryParam("scope")).thenReturn("race");
    when(defaultRealRaceCtx.queryParam("demo")).thenReturn("false");
    handler.getEloExplorer(defaultRealRaceCtx);

    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.ExplorerResponse>
        realRaceCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.ExplorerResponse.class);
    verify(defaultRealRaceCtx).json(realRaceCaptor.capture());
    org.junit.Assert.assertEquals("race-2", realRaceCaptor.getValue().getRaceId());

    // Without raceId, demo per-race defaults to the last run demo race (race-1).
    Context defaultDemoRaceCtx = mock(Context.class);
    when(defaultDemoRaceCtx.queryParam("scope")).thenReturn("race");
    when(defaultDemoRaceCtx.queryParam("demo")).thenReturn("true");
    handler.getEloExplorer(defaultDemoRaceCtx);

    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.ExplorerResponse>
        demoRaceCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.ExplorerResponse.class);
    verify(defaultDemoRaceCtx).json(demoRaceCaptor.capture());
    org.junit.Assert.assertEquals("race-1", demoRaceCaptor.getValue().getRaceId());

    // Save seasons in order: s-old (older), s-empty (0 races), s-recent (newest).
    com.antigravity.repository.SqliteRepository<com.antigravity.models.Season> seasonRepo =
        new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "seasons", com.antigravity.models.Season.class);
    seasonRepo.insert(
        new com.antigravity.models.Season(
            "Old Season",
            0,
            java.util.Collections.singletonList(
                new com.antigravity.models.SeasonRaceRecord(
                    "1", "Sprint", 1000L, false, java.util.Collections.emptyList(), "h1")),
            "s-old",
            null));
    seasonRepo.insert(
        new com.antigravity.models.Season(
            "Empty Season", 0, java.util.Collections.emptyList(), "s-empty", null));
    seasonRepo.insert(
        new com.antigravity.models.Season(
            "Recent Season",
            1,
            java.util.Collections.singletonList(
                new com.antigravity.models.SeasonRaceRecord(
                    "1", "Enduro", 3000L, false, java.util.Collections.emptyList(), "h2")),
            "s-recent",
            null));

    // Without seasonId, defaults to the last run season (s-recent), not seasons.get(0).
    Context defaultSeasonCtx = mock(Context.class);
    when(defaultSeasonCtx.queryParam("scope")).thenReturn("season");
    handler.getEloExplorer(defaultSeasonCtx);

    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.ExplorerResponse>
        seasonCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.ExplorerResponse.class);
    verify(defaultSeasonCtx).json(seasonCaptor.capture());
    org.junit.Assert.assertEquals("s-recent", seasonCaptor.getValue().getSeasonId());
    org.junit.Assert.assertEquals(
        "s-recent", seasonCaptor.getValue().getSeasons().get(0).getSeasonId());

    // Explicit/last-viewed seasonId is honored.
    Context viewedSeasonCtx = mock(Context.class);
    when(viewedSeasonCtx.queryParam("scope")).thenReturn("season");
    when(viewedSeasonCtx.queryParam("seasonId")).thenReturn("s-old");
    handler.getEloExplorer(viewedSeasonCtx);

    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.ExplorerResponse>
        viewedSeasonCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.ExplorerResponse.class);
    verify(viewedSeasonCtx).json(viewedSeasonCaptor.capture());
    org.junit.Assert.assertEquals("s-old", viewedSeasonCaptor.getValue().getSeasonId());
  }

  @Test
  public void testEloSyncConfigExportImportAndExplorerMerge() throws Exception {
    seedRatingRaceHistory("h1", "race-1", "Sprint Local", 1000L, false, 0);

    Context cfgCtx = mock(Context.class);
    when(cfgCtx.body())
        .thenReturn(
            "{\"enabled\":true,\"cloud_enabled\":false,\"club_name\":\"Club Alpha\",\"location\":\"Track 1\"}");
    handler.updateEloSyncConfig(cfgCtx);
    org.mockito.ArgumentCaptor<com.antigravity.service.EloSyncService.SyncStatusView> statusCaptor =
        org.mockito.ArgumentCaptor.forClass(
            com.antigravity.service.EloSyncService.SyncStatusView.class);
    verify(cfgCtx).json(statusCaptor.capture());
    assertTrue(statusCaptor.getValue().isEnabled());
    org.junit.Assert.assertEquals("club-alpha", statusCaptor.getValue().getClubId());
    org.junit.Assert.assertEquals("Club Alpha", statusCaptor.getValue().getClubName());
    org.junit.Assert.assertEquals("Track 1", statusCaptor.getValue().getLocation());
    org.junit.Assert.assertEquals(1, statusCaptor.getValue().getPendingCount());

    Context badCfgCtx = mock(Context.class);
    when(badCfgCtx.status(any(Integer.class))).thenReturn(badCfgCtx);
    when(badCfgCtx.body())
        .thenReturn("{\"enabled\":true,\"cloud_enabled\":false,\"club_name\":\"\"}");
    handler.updateEloSyncConfig(badCfgCtx);
    verify(badCfgCtx).status(400);

    Context keyCtx = mock(Context.class);
    handler.getEloSyncKey(keyCtx);
    verify(keyCtx).json(java.util.Collections.singletonMap("track_key", ""));

    Context expCtx = mock(Context.class);
    when(expCtx.body()).thenReturn("{\"export_all\":true,\"mark_exported\":true}");
    handler.exportEloSyncBundle(expCtx);
    org.mockito.ArgumentCaptor<com.antigravity.models.EloSyncBundle> bundleCaptor =
        org.mockito.ArgumentCaptor.forClass(com.antigravity.models.EloSyncBundle.class);
    verify(expCtx).json(bundleCaptor.capture());
    org.junit.Assert.assertEquals(1, bundleCaptor.getValue().getRaces().size());

    // Import an external remote race from another PC in the club
    Context impCtx = mock(Context.class);
    when(impCtx.body())
        .thenReturn(
            "{\"club_id\":\"club-alpha\",\"source_track_id\":\"trk-remote\",\"source_track_name\":\"Track B\","
                + "\"races\":[{\"fingerprint\":\"fp-ext-1\",\"club_id\":\"club-alpha\",\"source_track_id\":\"trk-remote\","
                + "\"source_track_name\":\"Track B\",\"timestamp\":2000,\"race_id\":\"r-ext\",\"race_name\":\"Remote Enduro\","
                + "\"entries\":[{\"rank\":1,\"group\":0,\"kind\":\"driver\",\"name\":\"Bob\",\"nickname\":\"Bob\"},"
                + "{\"rank\":2,\"group\":0,\"kind\":\"driver\",\"name\":\"Ann\",\"nickname\":\"Ann\"}]}]}");
    handler.importEloSyncBundle(impCtx);
    org.mockito.ArgumentCaptor<com.antigravity.service.EloSyncService.SyncSummary> impCaptor =
        org.mockito.ArgumentCaptor.forClass(
            com.antigravity.service.EloSyncService.SyncSummary.class);
    verify(impCtx).json(impCaptor.capture());
    org.junit.Assert.assertEquals(1, impCaptor.getValue().getAddedRaces());

    Context explorerCtx = mock(Context.class);
    when(explorerCtx.queryParam("scope")).thenReturn("overall");
    when(explorerCtx.queryParam("demo")).thenReturn("false");
    handler.getEloExplorer(explorerCtx);
    org.mockito.ArgumentCaptor<com.antigravity.service.DriverRatingsAudit.ExplorerResponse>
        expRespCaptor =
            org.mockito.ArgumentCaptor.forClass(
                com.antigravity.service.DriverRatingsAudit.ExplorerResponse.class);
    verify(explorerCtx).json(expRespCaptor.capture());
    org.junit.Assert.assertEquals(2, expRespCaptor.getValue().getCountedRacesCount());
    org.junit.Assert.assertEquals(
        "Track B", expRespCaptor.getValue().getRaceLedgers().get(1).getSourceTrackName());
  }

  @Test
  public void testAnswerEloSyncPerson_SavesTheAnswerAndReturnsTheStatus() throws Exception {
    verify(mockJavalin)
        .post(eq("/api/history/drivers/ratings/sync/decisions"), any(), eq(Role.DIRECTOR));
    Context mockCtx = mock(Context.class);
    when(mockCtx.body())
        .thenReturn(
            "{\"uid_a\":\"11111111-1111-4111-8111-111111111111\","
                + "\"uid_b\":\"22222222-2222-4222-8222-222222222222\",\"same\":true}");

    handler.answerEloSyncPerson(mockCtx);

    verify(mockCtx).json(any(com.antigravity.service.EloSyncService.SyncStatusView.class));
    java.util.List<com.antigravity.models.EloSyncDecision> answers =
        com.antigravity.service.EloSyncService.getInstance().getAnswers(mockDbCtx);
    assertEquals(1, answers.size());
    assertTrue(answers.get(0).isSame());
  }

  @Test
  public void testAnswerEloSyncPerson_RefusesTheSameIdTwice() throws Exception {
    Context mockCtx = mock(Context.class);
    when(mockCtx.status(400)).thenReturn(mockCtx);
    when(mockCtx.body())
        .thenReturn(
            "{\"uid_a\":\"11111111-1111-4111-8111-111111111111\","
                + "\"uid_b\":\"11111111-1111-4111-8111-111111111111\",\"same\":true}");

    handler.answerEloSyncPerson(mockCtx);

    verify(mockCtx).status(400);
  }

  @Test
  public void testAnswerEloSyncPerson_BrokenBodyIsAServerError() throws Exception {
    Context mockCtx = mock(Context.class);
    when(mockCtx.status(500)).thenReturn(mockCtx);
    when(mockCtx.body()).thenReturn("{not json");

    handler.answerEloSyncPerson(mockCtx);

    verify(mockCtx).status(500);
  }

  @Test
  public void testUpdateEloSyncConfig_SwitchesLapTimesOn() throws Exception {
    Context mockCtx = mock(Context.class);
    when(mockCtx.body())
        .thenReturn(
            "{\"enabled\":true,\"cloud_enabled\":false,\"club_name\":\"Austin\","
                + "\"auto_sync\":true,\"send_lap_times\":true}");

    handler.updateEloSyncConfig(mockCtx);

    assertTrue(com.antigravity.service.EloSyncService.getInstance().isSendLapTimes(mockDbCtx));
  }

  // ------------------------------------------------- linking by Club Sync id (#1328)

  @Test
  public void testGetDriverClubId_ShowsTheIdOfASavedDriver() throws Exception {
    String driverId = com.antigravity.util.GlobalIds.newUid();
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "drivers", com.antigravity.models.Driver.class)
        .save(new com.antigravity.models.Driver("Alice Sprint", "Ally", driverId, null));
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("driverId")).thenReturn(driverId);

    handler.getDriverClubId(mockCtx);

    org.mockito.ArgumentCaptor<Object> json = org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(mockCtx).json(json.capture());
    com.antigravity.service.EloSyncService.DriverClubId view =
        (com.antigravity.service.EloSyncService.DriverClubId) json.getValue();
    assertEquals(driverId, view.getDriverId());
    assertEquals(driverId, view.getUid());
  }

  @Test
  public void testGetDriverClubId_UnknownDriverIsNotFound() throws Exception {
    Context mockCtx = mock(Context.class);
    when(mockCtx.status(404)).thenReturn(mockCtx);
    when(mockCtx.pathParam("driverId")).thenReturn("no-such-driver");

    handler.getDriverClubId(mockCtx);

    verify(mockCtx).status(404);
  }

  @Test
  public void testLookupClubPerson_UnknownIdIsNotFound() throws Exception {
    Context mockCtx = mock(Context.class);
    when(mockCtx.status(404)).thenReturn(mockCtx);
    when(mockCtx.pathParam("uid")).thenReturn("99999999-9999-4999-8999-999999999999");

    handler.lookupClubPerson(mockCtx);

    verify(mockCtx).status(404);
  }

  @Test
  public void testLinkDriverClubId_AnUnknownIdIsRefused() throws Exception {
    String driverId = com.antigravity.util.GlobalIds.newUid();
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "drivers", com.antigravity.models.Driver.class)
        .save(new com.antigravity.models.Driver("Alice Sprint", "Ally", driverId, null));
    Context mockCtx = mock(Context.class);
    when(mockCtx.status(400)).thenReturn(mockCtx);
    when(mockCtx.pathParam("driverId")).thenReturn(driverId);
    when(mockCtx.body()).thenReturn("{\"uid\":\"99999999-9999-4999-8999-999999999999\"}");

    handler.linkDriverClubId(mockCtx);

    verify(mockCtx).status(400);
    assertTrue(
        com.antigravity.service.EloSyncService.getInstance().getAnswers(mockDbCtx).isEmpty());
  }

  @Test
  public void testLinkDriverClubId_BrokenBodyIsAServerError() throws Exception {
    Context mockCtx = mock(Context.class);
    when(mockCtx.status(500)).thenReturn(mockCtx);
    when(mockCtx.pathParam("driverId")).thenReturn("d1");
    when(mockCtx.body()).thenReturn("{not json");

    handler.linkDriverClubId(mockCtx);

    verify(mockCtx).status(500);
  }

  @Test
  public void testGetRacePredictionRecord_FallbackRecordNotRepeatedlyRecalculatedWhenUnchanged() {
    String raceId = "fallback_no_loop_race";
    String trackId = "track_no_history";

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withName("FallbackLoopRace")
            .withEntityId(raceId)
            .withTrackEntityId(trackId)
            .build();

    com.antigravity.models.Driver d1 =
        new com.antigravity.models.Driver.Builder().withName("D1").withEntityId("d1").build();
    com.antigravity.race.RaceParticipant p1 = new com.antigravity.race.RaceParticipant(d1);
    com.antigravity.race.DriverHeatData dhd1 = new com.antigravity.race.DriverHeatData(p1);
    dhd1.setLane(0);
    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Collections.singletonList(dhd1), false);

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    when(mockActiveRace.getRaceModel()).thenReturn(raceModel);
    when(mockActiveRace.getDrivers()).thenReturn(java.util.Collections.singletonList(p1));
    when(mockActiveRace.getHeats()).thenReturn(java.util.Collections.singletonList(heat));
    when(mockActiveRace.getCurrentHeat()).thenReturn(heat);
    when(mockActiveRace.isDemoMode()).thenReturn(false);
    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.NotStarted());

    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(mockActiveRace);

    // 1. Initial call computes and saves fallback prediction (no driver track history -> 0 sims)
    Context ctx1 = mock(Context.class);
    when(ctx1.pathParam("id")).thenReturn(raceId);
    handler.getRacePredictionRecord(ctx1);

    RacePredictionRecord firstRecord =
        com.antigravity.service.DatabaseService.getInstance()
            .getRacePredictionRecord(mockDbCtx, raceId, false);
    org.junit.Assert.assertNotNull(firstRecord);
    long firstTimestamp = firstRecord.getTimestamp();

    // 2. Second call (e.g. browser refresh) with unchanged drivers/stats must NOT recalculate
    Context ctx2 = mock(Context.class);
    when(ctx2.pathParam("id")).thenReturn(raceId);
    handler.getRacePredictionRecord(ctx2);
    HistoryPredictionTaskHandler.flushBackgroundPredictions();

    RacePredictionRecord afterSecondCall =
        com.antigravity.service.DatabaseService.getInstance()
            .getRacePredictionRecord(mockDbCtx, raceId, false);
    org.junit.Assert.assertNotNull(afterSecondCall);
    assertEquals(
        "Unchanged fallback prediction must not trigger redundant background recalculation",
        firstTimestamp,
        afterSecondCall.getTimestamp());

    // 3. Once driver track stats are updated, the next call MUST recalculate in the background
    com.antigravity.models.DriverTrackStats dts = new com.antigravity.models.DriverTrackStats();
    dts.setId("d1_" + trackId);
    dts.setDriverId("d1");
    dts.setTrackId(trackId);
    dts.setOverallMedianLapTime(4.5);
    dts.setTotalLaps(10);
    dts.setLastUpdated(firstTimestamp + 5000L);
    com.antigravity.service.DatabaseService.getInstance()
        .saveDriverTrackStats(mockDbCtx, dts, false);

    Context ctx3 = mock(Context.class);
    when(ctx3.pathParam("id")).thenReturn(raceId);
    handler.getRacePredictionRecord(ctx3);
    HistoryPredictionTaskHandler.flushBackgroundPredictions();

    RacePredictionRecord afterStatsUpdate =
        com.antigravity.service.DatabaseService.getInstance()
            .getRacePredictionRecord(mockDbCtx, raceId, false);
    org.junit.Assert.assertNotNull(afterStatsUpdate);
    org.junit.Assert.assertTrue(
        "Updated driver track stats must invalidate fallback cache and recalculate",
        afterStatsUpdate.getTimestamp() > firstTimestamp);
  }

  @Test
  public void testGetRacePredictionRecord_RecomputesImmediatelyWhenTeamReplacesTeamDrivers() {
    String raceId = "team_replaces_drivers_race";
    String trackId = "track_team_1";

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withName("TeamPredictionRace")
            .withEntityId(raceId)
            .withTrackEntityId(trackId)
            .build();

    com.antigravity.models.Driver d1 =
        new com.antigravity.models.Driver.Builder()
            .withName("Austin")
            .withEntityId("d_austin")
            .build();
    com.antigravity.models.Driver d2 =
        new com.antigravity.models.Driver.Builder().withName("Dave").withEntityId("d_dave").build();
    com.antigravity.models.Team team =
        new com.antigravity.models.Team(
            "The Boys", null, java.util.Arrays.asList("d_austin", "d_dave"), "team_boys", null);

    com.antigravity.race.RaceParticipant teamParticipant =
        new com.antigravity.race.RaceParticipant(team);
    teamParticipant.setTeamDrivers(java.util.Arrays.asList(d1, d2));
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(teamParticipant);
    dhd.setLane(0);
    dhd.setActualDriver(d1);
    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Collections.singletonList(dhd), false);

    // Seed stale cached record from a previous run that used the individual team drivers
    RacePredictionRecord staleRecord = new RacePredictionRecord();
    staleRecord.setId(raceId);
    staleRecord.setRaceId(raceId);
    staleRecord.setTimestamp(1000L);
    RacePredictionRecord.PredictionSnapshot oldSnapshot =
        new RacePredictionRecord.PredictionSnapshot();
    RacePredictionRecord.DriverProjection oldDp1 =
        new RacePredictionRecord.DriverProjection("d_austin", "Austin", 1, 50.0, 200.0, 0.5, 1.0);
    oldDp1.setTotalSimulations(1000);
    RacePredictionRecord.DriverProjection oldDp2 =
        new RacePredictionRecord.DriverProjection("d_dave", "Dave", 2, 48.0, 205.0, 0.5, 1.0);
    oldDp2.setTotalSimulations(1000);
    oldSnapshot.setProjectedStandings(java.util.Arrays.asList(oldDp1, oldDp2));
    staleRecord.setPreRace(oldSnapshot);
    staleRecord.setRealtimeSnapshots(java.util.Collections.singletonList(oldSnapshot));
    com.antigravity.service.DatabaseService.getInstance()
        .saveRacePredictionRecord(mockDbCtx, staleRecord, false);

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    when(mockActiveRace.getRaceModel()).thenReturn(raceModel);
    when(mockActiveRace.getDrivers())
        .thenReturn(java.util.Collections.singletonList(teamParticipant));
    when(mockActiveRace.getHeats()).thenReturn(java.util.Collections.singletonList(heat));
    when(mockActiveRace.getCurrentHeat()).thenReturn(heat);
    when(mockActiveRace.isDemoMode()).thenReturn(false);
    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.Racing());

    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(mockActiveRace);

    assertTrue(
        "Stale record with team drivers must be treated as stale even during Racing state",
        handler.isStalePredictionRecord(mockDbCtx, staleRecord, mockActiveRace, false));

    Context ctx = mock(Context.class);
    when(ctx.pathParam("id")).thenReturn(raceId);
    handler.getRacePredictionRecord(ctx);

    org.mockito.ArgumentCaptor<RacePredictionRecord> captor =
        org.mockito.ArgumentCaptor.forClass(RacePredictionRecord.class);
    verify(ctx).json(captor.capture());
    RacePredictionRecord returned = captor.getValue();
    org.junit.Assert.assertNotNull(returned);
    assertEquals(1, returned.getPreRace().getProjectedStandings().size());
    assertEquals("team_boys", returned.getPreRace().getProjectedStandings().get(0).getDriverId());
    assertEquals("The Boys", returned.getPreRace().getProjectedStandings().get(0).getDriverName());
    assertEquals(1, returned.getRealtimeSnapshots().size());
    assertEquals(
        "team_boys",
        returned.getRealtimeSnapshots().get(0).getProjectedStandings().get(0).getDriverId());
  }

  @Test
  public void testPausedAndRacingPreserveExistingPreRacePredictionEvenWithForceRecalc() {
    String raceId = "race_paused_preserve";
    com.antigravity.models.Driver d1 =
        new com.antigravity.models.Driver("Alice", "A1", "d_a", null);
    com.antigravity.models.Driver d2 = new com.antigravity.models.Driver("Bob", "B1", "d_b", null);
    com.antigravity.race.RaceParticipant rp1 = new com.antigravity.race.RaceParticipant(d1);
    com.antigravity.race.RaceParticipant rp2 = new com.antigravity.race.RaceParticipant(d2);

    com.antigravity.race.DriverHeatData dhd1 = new com.antigravity.race.DriverHeatData(rp1);
    dhd1.setLane(0);
    com.antigravity.race.DriverHeatData dhd2 = new com.antigravity.race.DriverHeatData(rp2);
    dhd2.setLane(1);
    com.antigravity.race.Heat heat =
        new com.antigravity.race.Heat(1, java.util.Arrays.asList(dhd1, dhd2), false);

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId(raceId)
            .withTrackEntityId("track_1")
            .build();

    RacePredictionRecord existingRecord = new RacePredictionRecord();
    existingRecord.setRaceId(raceId);
    existingRecord.setTimestamp(1000L);
    RacePredictionRecord.PredictionSnapshot preRace = new RacePredictionRecord.PredictionSnapshot();
    RacePredictionRecord.DriverProjection dp1 =
        new RacePredictionRecord.DriverProjection("d_a", "Alice", 1, 55.0, 210.0, 0.77, 1.0);
    dp1.setTotalSimulations(1000);
    RacePredictionRecord.DriverProjection dp2 =
        new RacePredictionRecord.DriverProjection("d_b", "Bob", 2, 52.0, 220.0, 0.23, 1.0);
    dp2.setTotalSimulations(1000);
    preRace.setProjectedStandings(java.util.Arrays.asList(dp1, dp2));
    existingRecord.setPreRace(preRace);
    existingRecord.setRealtimeSnapshots(new ArrayList<>());
    com.antigravity.service.DatabaseService.getInstance()
        .saveRacePredictionRecord(mockDbCtx, existingRecord, false);

    com.antigravity.race.Race mockActiveRace = mock(com.antigravity.race.Race.class);
    when(mockActiveRace.getRaceModel()).thenReturn(raceModel);
    when(mockActiveRace.getDrivers()).thenReturn(java.util.Arrays.asList(rp1, rp2));
    when(mockActiveRace.getHeats()).thenReturn(java.util.Collections.singletonList(heat));
    when(mockActiveRace.getCurrentHeat()).thenReturn(heat);
    when(mockActiveRace.isDemoMode()).thenReturn(false);
    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.Paused());

    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(mockActiveRace);

    assertFalse(
        "Valid pre-race record must not be treated as stale while Paused",
        handler.isStalePredictionRecord(mockDbCtx, existingRecord, mockActiveRace, false));

    when(mockActiveRace.getState()).thenReturn(new com.antigravity.race.states.Racing());
    Context ctx = mock(Context.class);
    when(ctx.pathParam("id")).thenReturn(raceId);
    when(ctx.queryParam("force")).thenReturn("true");
    handler.getRacePredictionRecord(ctx);

    org.mockito.ArgumentCaptor<RacePredictionRecord> captor =
        org.mockito.ArgumentCaptor.forClass(RacePredictionRecord.class);
    verify(ctx).json(captor.capture());
    RacePredictionRecord returned = captor.getValue();
    assertEquals(
        0.77, returned.getPreRace().getProjectedStandings().get(0).getWinProbability(), 0.0001);
    assertEquals("A1", returned.getPreRace().getProjectedStandings().get(0).getDriverName());
    assertEquals("B1", returned.getPreRace().getProjectedStandings().get(1).getDriverName());
  }

  @Test
  public void testPreviewPreRacePredictions_ComputesWithoutPersisting() {
    String trackId = "track_preview";
    String raceId = "race_preview";

    com.antigravity.models.Lane lane1 =
        new com.antigravity.models.Lane("#ff0000", "#ffffff", 1, "lane1", null);
    com.antigravity.models.Lane lane2 =
        new com.antigravity.models.Lane("#0000ff", "#ffffff", 2, "lane2", null);
    com.antigravity.models.Track track =
        new com.antigravity.models.Track(
            "Preview Track",
            100,
            java.util.Arrays.asList(lane1, lane2),
            null,
            null,
            null,
            null,
            trackId,
            null);
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "tracks", com.antigravity.models.Track.class)
        .insert(track);

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId(raceId)
            .withName("Preview Sprint")
            .withTrackEntityId(trackId)
            .withHeatScoring(
                new com.antigravity.models.HeatScoring(
                    com.antigravity.models.HeatScoring.FinishMethod.Lap,
                    10,
                    com.antigravity.models.HeatScoring.HeatRanking.LAP_COUNT,
                    com.antigravity.models.HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    com.antigravity.models.HeatScoring.AllowFinish.None))
            .build();
    com.antigravity.service.DatabaseService.getInstance().saveRace(mockDbCtx, raceModel);

    com.antigravity.models.Driver d1 =
        new com.antigravity.models.Driver.Builder()
            .withEntityId("d1")
            .withName("Alice")
            .withNickname("Ace")
            .build();
    com.antigravity.models.Driver d2 =
        new com.antigravity.models.Driver.Builder()
            .withEntityId("d2")
            .withName("Bob")
            .withNickname("Brick")
            .build();
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "drivers", com.antigravity.models.Driver.class)
        .insert(d1);
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "drivers", com.antigravity.models.Driver.class)
        .insert(d2);

    com.antigravity.models.DriverTrackStats stats1 = new com.antigravity.models.DriverTrackStats();
    stats1.setId("d1_" + trackId);
    stats1.setDriverId("d1");
    stats1.setTrackId(trackId);
    stats1.setOverallMedianLapTime(3.6);
    stats1.setTotalLaps(50);
    com.antigravity.service.DatabaseService.getInstance()
        .saveDriverTrackStats(mockDbCtx, stats1, false);

    com.antigravity.models.DriverTrackStats stats2 = new com.antigravity.models.DriverTrackStats();
    stats2.setId("d2_" + trackId);
    stats2.setDriverId("d2");
    stats2.setTrackId(trackId);
    stats2.setOverallMedianLapTime(4.5);
    stats2.setTotalLaps(50);
    com.antigravity.service.DatabaseService.getInstance()
        .saveDriverTrackStats(mockDbCtx, stats2, false);

    Context ctx = mock(Context.class);
    when(ctx.body())
        .thenReturn(
            "{\"raceId\":\"" + raceId + "\",\"driverIds\":[\"d_d1\",\"d_d2\"],\"isDemo\":false}");
    handler.previewPreRacePredictions(ctx);

    org.mockito.ArgumentCaptor<RacePredictionService.PreviewPredictionResult> captor =
        org.mockito.ArgumentCaptor.forClass(RacePredictionService.PreviewPredictionResult.class);
    verify(ctx).json(captor.capture());
    RacePredictionService.PreviewPredictionResult res = captor.getValue();
    RacePredictionRecord.PredictionSnapshot snap = res.getSnapshot();
    org.junit.Assert.assertNotNull(snap);
    org.junit.Assert.assertFalse(res.isDemo());
    org.junit.Assert.assertTrue(res.isHasRealData());
    assertEquals(2, snap.getProjectedStandings().size());
    assertEquals("d1", snap.getProjectedStandings().get(0).getDriverId());
    assertEquals(1, snap.getProjectedStandings().get(0).getProjectedRank());
    assertTrue(snap.getProjectedStandings().get(0).getWinProbability() > 0.5);
    assertEquals(1000, snap.getProjectedStandings().get(0).getTotalSimulations());

    // Must not persist transient preview to race_predictions
    org.junit.Assert.assertNull(
        com.antigravity.service.DatabaseService.getInstance()
            .getRacePredictionRecord(mockDbCtx, raceId, false));
  }

  @Test
  public void testPreviewPreRacePredictions_AutoModeFallsBackToDemoStats() {
    String trackId = "track_demo_auto";
    String raceId = "race_demo_auto";

    com.antigravity.models.Lane lane1 =
        new com.antigravity.models.Lane("#ff0000", "#ffffff", 1, "lane1", null);
    com.antigravity.models.Lane lane2 =
        new com.antigravity.models.Lane("#0000ff", "#ffffff", 2, "lane2", null);
    com.antigravity.models.Track track =
        new com.antigravity.models.Track(
            "Demo Auto Track",
            100,
            java.util.Arrays.asList(lane1, lane2),
            null,
            null,
            null,
            null,
            trackId,
            null);
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "tracks", com.antigravity.models.Track.class)
        .insert(track);

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId(raceId)
            .withName("Single Heat")
            .withTrackEntityId(trackId)
            .build();
    com.antigravity.service.DatabaseService.getInstance().saveRace(mockDbCtx, raceModel);

    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "drivers", com.antigravity.models.Driver.class)
        .insert(
            new com.antigravity.models.Driver.Builder()
                .withEntityId("d1")
                .withName("Alice")
                .build());
    new com.antigravity.repository.SqliteRepository<>(
            mockDbCtx, "drivers", com.antigravity.models.Driver.class)
        .insert(
            new com.antigravity.models.Driver.Builder().withEntityId("d2").withName("Bob").build());

    com.antigravity.models.DriverTrackStats demo1 = new com.antigravity.models.DriverTrackStats();
    demo1.setId("d1_" + trackId);
    demo1.setDriverId("d1");
    demo1.setTrackId(trackId);
    demo1.setOverallMedianLapTime(3.4);
    demo1.setTotalLaps(40);
    com.antigravity.service.DatabaseService.getInstance()
        .saveDriverTrackStats(mockDbCtx, demo1, true);

    com.antigravity.models.DriverTrackStats demo2 = new com.antigravity.models.DriverTrackStats();
    demo2.setId("d2_" + trackId);
    demo2.setDriverId("d2");
    demo2.setTrackId(trackId);
    demo2.setOverallMedianLapTime(4.3);
    demo2.setTotalLaps(40);
    com.antigravity.service.DatabaseService.getInstance()
        .saveDriverTrackStats(mockDbCtx, demo2, true);

    Context ctx = mock(Context.class);
    when(ctx.body())
        .thenReturn(
            "{\"raceId\":\"" + raceId + "\",\"driverIds\":[\"d_d1\",\"d_d2\"],\"mode\":\"auto\"}");
    handler.previewPreRacePredictions(ctx);

    org.mockito.ArgumentCaptor<RacePredictionService.PreviewPredictionResult> captor =
        org.mockito.ArgumentCaptor.forClass(RacePredictionService.PreviewPredictionResult.class);
    verify(ctx).json(captor.capture());
    RacePredictionService.PreviewPredictionResult res = captor.getValue();
    org.junit.Assert.assertTrue(res.isDemo());
    org.junit.Assert.assertFalse(res.isHasRealData());
    org.junit.Assert.assertTrue(res.isHasDemoData());
    assertEquals(1000, res.getSnapshot().getProjectedStandings().get(0).getTotalSimulations());
  }

  @Test
  public void testPreviewPreRacePredictions_ValidationAndEmptyDrivers() {
    Context missingRaceCtx = mock(Context.class);
    when(missingRaceCtx.body()).thenReturn("{\"driverIds\":[\"d_d1\"]}");
    when(missingRaceCtx.status(400)).thenReturn(missingRaceCtx);
    handler.previewPreRacePredictions(missingRaceCtx);
    verify(missingRaceCtx).status(400);

    Context unknownRaceCtx = mock(Context.class);
    when(unknownRaceCtx.body())
        .thenReturn("{\"raceId\":\"does_not_exist\",\"driverIds\":[\"d1\"]}");
    when(unknownRaceCtx.status(404)).thenReturn(unknownRaceCtx);
    handler.previewPreRacePredictions(unknownRaceCtx);
    verify(unknownRaceCtx).status(404);

    Context emptyDriversCtx = mock(Context.class);
    when(emptyDriversCtx.body()).thenReturn("{\"raceId\":\"any_race\",\"driverIds\":[]}");
    handler.previewPreRacePredictions(emptyDriversCtx);
    org.mockito.ArgumentCaptor<RacePredictionService.PreviewPredictionResult> captor =
        org.mockito.ArgumentCaptor.forClass(RacePredictionService.PreviewPredictionResult.class);
    verify(emptyDriversCtx).json(captor.capture());
    assertTrue(captor.getValue().getSnapshot().getProjectedStandings().isEmpty());
  }
}
