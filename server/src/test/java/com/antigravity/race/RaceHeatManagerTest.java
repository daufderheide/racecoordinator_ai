package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.converters.HeatConverter;
import com.antigravity.converters.RaceParticipantConverter;
import com.antigravity.models.CustomHeat;
import com.antigravity.models.CustomRotation;
import com.antigravity.models.Driver;
import com.antigravity.models.GroupOptions;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.FinishMethod;
import com.antigravity.models.Lane;
import com.antigravity.models.OverallScoring;
import com.antigravity.models.Team;
import com.antigravity.models.Track;
import com.antigravity.proto.ModifyHeatsRequest;
import com.antigravity.proto.ModifyHeatsResponse;
import com.antigravity.proto.RegenerateHeatsRequest;
import com.antigravity.proto.RegenerateHeatsResponse;
import com.antigravity.protocols.ProtocolDelegate;
import com.antigravity.protocols.arduino.ArduinoConfig;
import com.antigravity.race.states.Racing;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class RaceHeatManagerTest {

  private com.antigravity.race.Race testRace;
  private List<RaceParticipant> participants;
  private Track track;
  private com.antigravity.models.Race raceModel;

  @Before
  public void setUp() throws Exception {
    List<ArduinoConfig> mockConfig = Collections.singletonList(mock(ArduinoConfig.class));

    List<Lane> lanes = new ArrayList<>();
    lanes.add(new Lane("red", "black", 100));
    lanes.add(new Lane("blue", "white", 101));

    track =
        new Track.Builder()
            .name("Test Track")
            .lanes(lanes)
            .arduinoConfigs(mockConfig)
            .entityId("track1")
            .id("1")
            .build();

    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockHeatScoring.getHeatRankingTiebreaker())
        .thenReturn(HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME);
    when(mockHeatScoring.getFinishMethod()).thenReturn(HeatScoring.FinishMethod.Timed);
    when(mockHeatScoring.getFinishValue()).thenReturn(100L);

    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockOverallScoring.getTiebreaker())
        .thenReturn(OverallScoring.OverallRankingTiebreaker.FASTEST_LAP_TIME);

    raceModel =
        new com.antigravity.models.Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track1")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withHeatScoring(mockHeatScoring)
            .withOverallScoring(mockOverallScoring)
            .withEntityId("race1")
            .withId("1")
            .build();

    participants = new ArrayList<>();
    participants.add(new RaceParticipant(new Driver("Driver 1", "D1", "d1", "1"), "p1"));
    participants.add(new RaceParticipant(new Driver("Driver 2", "D2", "d2", "1"), "p2"));
    participants.add(new RaceParticipant(new Driver("Driver 3", "D3", "d3", "1"), "p3"));

    List<DriverHeatData> heat1Drivers = new ArrayList<>();
    heat1Drivers.add(new DriverHeatData(participants.get(0)));
    heat1Drivers.add(new DriverHeatData(participants.get(1)));
    Heat heat1 = new Heat(1, heat1Drivers, mockHeatScoring, false);
    heat1.setObjectId("heat1");

    List<DriverHeatData> heat2Drivers = new ArrayList<>();
    heat2Drivers.add(new DriverHeatData(participants.get(2)));
    heat2Drivers.add(new DriverHeatData(new RaceParticipant(Driver.EMPTY_DRIVER)));
    Heat heat2 = new Heat(2, heat2Drivers, mockHeatScoring, false);
    heat2.setObjectId("heat2");

    List<Heat> heats = new ArrayList<>(Arrays.asList(heat1, heat2));

    testRace =
        new com.antigravity.race.Race.Builder()
            .model(raceModel)
            .drivers(participants)
            .track(track)
            .heats(heats)
            .isDemoMode(true)
            .build();
  }

  @After
  public void tearDown() {
    if (testRace != null) {
      try {
        testRace.stop();
      } catch (Exception ignored) {
      }
    }
    ClientSubscriptionManager.setInstance(null);
  }

  // -------------------------------------------------------------
  // Heat Modification & Validation Tests
  // -------------------------------------------------------------

  @Test
  public void testModifyHeats_ValidChange() {
    Heat heat1 = testRace.getHeats().get(0);
    List<DriverHeatData> drivers = new ArrayList<>();
    drivers.add(new DriverHeatData(participants.get(1))); // p2
    drivers.add(new DriverHeatData(participants.get(0))); // p1

    Heat modifiedHeat1 = new Heat(1, drivers, raceModel.getHeatScoring(), false);
    modifiedHeat1.setObjectId(heat1.getObjectId());

    ModifyHeatsRequest request =
        createRequest(participants, Arrays.asList(modifiedHeat1, testRace.getHeats().get(1)));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertTrue("Modify heats should succeed: " + response.getErrorMessage(), response.getSuccess());
    assertEquals(
        "Heat 1 driver 0 should be p2",
        "p2",
        testRace.getHeats().get(0).getDrivers().get(0).getDriver().getObjectId());
    assertEquals(
        "Heat 1 driver 1 should be p1",
        "p1",
        testRace.getHeats().get(0).getDrivers().get(1).getDriver().getObjectId());
  }

  @Test
  public void testModifyHeats_DeleteStartedHeat_Fails() {
    testRace.getHeats().get(0).setStarted(true);

    ModifyHeatsRequest request =
        createRequest(participants, Collections.singletonList(testRace.getHeats().get(1)));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse("Should fail to delete started heat", response.getSuccess());
    assertTrue(
        response.getErrorMessage().contains("Cannot delete a heat that has already been started"));
  }

  @Test
  public void testModifyHeats_RemoveParticipantFromStartedHeat_Fails() {
    testRace.getHeats().get(0).setStarted(true);

    List<RaceParticipant> newParticipants = new ArrayList<>(participants);
    newParticipants.remove(0); // remove p1

    ModifyHeatsRequest request = createRequest(newParticipants, testRace.getHeats());
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse("Should fail to remove participant who has raced", response.getSuccess());
    assertTrue(
        response
            .getErrorMessage()
            .contains("cannot be removed because they have already participated"));
  }

  @Test
  public void testModifyHeats_ChangeDriverInStartedHeat_Fails() {
    testRace.getHeats().get(0).setStarted(true);

    Heat heat1 = testRace.getHeats().get(0);
    List<DriverHeatData> drivers = new ArrayList<>();
    drivers.add(new DriverHeatData(participants.get(1)));
    drivers.add(new DriverHeatData(participants.get(0)));

    Heat modifiedHeat1 = new Heat(1, drivers, raceModel.getHeatScoring(), false);
    modifiedHeat1.setObjectId(heat1.getObjectId());
    modifiedHeat1.setStarted(true);

    ModifyHeatsRequest request =
        createRequest(participants, Arrays.asList(modifiedHeat1, testRace.getHeats().get(1)));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse("Should fail to change participants in started heat", response.getSuccess());
    assertTrue(response.getErrorMessage().contains("Cannot change participants in a started heat"));
  }

  @Test
  public void testModifyHeats_ChangeLanesInStartedHeat_Fails() {
    testRace.getHeats().get(0).setStarted(true);

    Heat heat1 = testRace.getHeats().get(0);
    List<DriverHeatData> drivers = new ArrayList<>();
    drivers.add(new DriverHeatData(participants.get(0)));

    Heat modifiedHeat1 = new Heat(1, drivers, raceModel.getHeatScoring(), false);
    modifiedHeat1.setObjectId(heat1.getObjectId());
    modifiedHeat1.setStarted(true);

    ModifyHeatsRequest request =
        createRequest(participants, Arrays.asList(modifiedHeat1, testRace.getHeats().get(1)));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse("Should fail to change number of lanes in started heat", response.getSuccess());
    assertTrue(
        response.getErrorMessage().contains("Cannot change number of lanes in a started heat"));
  }

  @Test
  public void testModifyHeats_ChangeEmptyToDriverInStartedHeat_Fails() {
    testRace.getHeats().get(1).setStarted(true);

    Heat heat2 = testRace.getHeats().get(1);
    List<DriverHeatData> drivers = new ArrayList<>();
    drivers.add(new DriverHeatData(participants.get(2))); // p3
    drivers.add(new DriverHeatData(participants.get(0))); // p1

    Heat modifiedHeat2 = new Heat(2, drivers, raceModel.getHeatScoring(), false);
    modifiedHeat2.setObjectId(heat2.getObjectId());
    modifiedHeat2.setStarted(true);

    ModifyHeatsRequest request =
        createRequest(participants, Arrays.asList(testRace.getHeats().get(0), modifiedHeat2));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse(
        "Should fail to change empty lane to driver in started heat", response.getSuccess());
    assertTrue(response.getErrorMessage().contains("Cannot change participants in a started heat"));
  }

  @Test
  public void testModifyHeats_AddNewParticipant() {
    RaceParticipant p4 = new RaceParticipant(new Driver("Driver 4", "D4", "d4", "1"), "p4");
    List<RaceParticipant> newParticipants = new ArrayList<>(participants);
    newParticipants.add(p4);

    Heat heat2 = testRace.getHeats().get(1);
    List<DriverHeatData> drivers = new ArrayList<>();
    drivers.add(new DriverHeatData(participants.get(2))); // p3
    drivers.add(new DriverHeatData(p4)); // p4

    Heat modifiedHeat2 = new Heat(2, drivers, raceModel.getHeatScoring(), false);
    modifiedHeat2.setObjectId(heat2.getObjectId());

    ModifyHeatsRequest request =
        createRequest(newParticipants, Arrays.asList(testRace.getHeats().get(0), modifiedHeat2));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertTrue(
        "Adding new participant should succeed: " + response.getErrorMessage(),
        response.getSuccess());
    assertEquals("Total participants should be 4", 4, testRace.getDrivers().size());
    assertEquals(
        "Heat 2 driver 1 should be p4",
        "p4",
        testRace.getHeats().get(1).getDrivers().get(1).getDriver().getObjectId());
  }

  @Test
  public void testModifyHeats_ReorderHeats() {
    List<Heat> newHeats = new ArrayList<>();
    newHeats.add(testRace.getHeats().get(1));
    newHeats.add(testRace.getHeats().get(0));

    newHeats.get(0).setHeatNumber(1);
    newHeats.get(1).setHeatNumber(2);

    ModifyHeatsRequest request = createRequest(participants, newHeats);
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertTrue("Reordering heats should succeed", response.getSuccess());
    assertEquals(
        "Heat 1 should now be the old Heat 2", "heat2", testRace.getHeats().get(0).getObjectId());
    assertEquals(
        "Heat 2 should now be the old Heat 1", "heat1", testRace.getHeats().get(1).getObjectId());
  }

  @Test
  public void testRacingStateStartsHeat() {
    Heat heat = testRace.getHeats().get(0);
    testRace.setCurrentHeat(heat);
    assertFalse("Heat should not be started before Racing state", heat.isStarted());

    testRace.changeState(new Racing());
    assertTrue("Heat should be started after entering Racing state", heat.isStarted());
  }

  @Test
  public void testRegenerateHeats_StartedHeat_AllowsSame_FailsChanged() {
    testRace.getHeats().get(0).setStarted(true);

    RegenerateHeatsRequest.Builder requestBuilder = RegenerateHeatsRequest.newBuilder();
    for (RaceParticipant p : participants) {
      requestBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
    }
    RegenerateHeatsResponse response = testRace.regenerateHeats(requestBuilder.build());
    assertTrue(
        "Should succeed to regenerate if started heats are not modified", response.getSuccess());

    List<RaceParticipant> differentParticipants = new ArrayList<>(participants);
    differentParticipants.remove(0); // Remove p1

    RegenerateHeatsRequest.Builder failRequestBuilder = RegenerateHeatsRequest.newBuilder();
    for (RaceParticipant p : differentParticipants) {
      failRequestBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
    }
    RegenerateHeatsResponse failResponse = testRace.regenerateHeats(failRequestBuilder.build());
    assertFalse(
        "Should fail to regenerate if started heat would be modified", failResponse.getSuccess());
    assertTrue(failResponse.getErrorMessage().contains("RD_ERR_REGENERATE_STARTED_HEATS"));

    List<RaceParticipant> allowedParticipants = new ArrayList<>(participants);
    allowedParticipants.remove(2); // Remove p3 (Driver 3)

    RegenerateHeatsRequest.Builder allowedRequestBuilder = RegenerateHeatsRequest.newBuilder();
    for (RaceParticipant p : allowedParticipants) {
      allowedRequestBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
    }
    RegenerateHeatsResponse allowedResponse =
        testRace.regenerateHeats(allowedRequestBuilder.build());
    assertTrue(
        "Should succeed to regenerate if removed driver did not run in any started heats",
        allowedResponse.getSuccess());
  }

  @Test
  public void testModifyHeats_RaceOver_Fails() {
    testRace.changeState(new com.antigravity.race.states.RaceOver());

    ModifyHeatsRequest request = createRequest(participants, testRace.getHeats());
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse("Should fail to modify heats when race is over", response.getSuccess());
    assertTrue(response.getErrorMessage().contains("Cannot modify heats when the race is over"));
  }

  @Test
  public void testRegenerateHeats_RaceOver_Fails() {
    testRace.changeState(new com.antigravity.race.states.RaceOver());

    RegenerateHeatsRequest request = RegenerateHeatsRequest.newBuilder().build();
    RegenerateHeatsResponse response = testRace.regenerateHeats(request);

    assertFalse("Should fail to regenerate heats when race is over", response.getSuccess());
    assertTrue(
        response.getErrorMessage().contains("Cannot regenerate heats when the race is over"));
  }

  @Test
  public void testModifyHeats_DuplicateDriverInHeat_Succeeds() {
    Heat heat1 = testRace.getHeats().get(0);
    List<DriverHeatData> drivers = new ArrayList<>();
    drivers.add(new DriverHeatData(participants.get(0))); // p1
    drivers.add(new DriverHeatData(participants.get(0))); // p1 (multi-lane assignment!)

    Heat modifiedHeat1 = new Heat(1, drivers, raceModel.getHeatScoring(), false);
    modifiedHeat1.setObjectId(heat1.getObjectId());

    ModifyHeatsRequest request =
        createRequest(participants, Arrays.asList(modifiedHeat1, testRace.getHeats().get(1)));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertTrue(
        "Should succeed when same driver is assigned to multiple lanes", response.getSuccess());
  }

  @Test
  public void testModifyHeats_DuplicateParticipant_Fails() {
    List<RaceParticipant> dupeParticipants = new ArrayList<>(participants);
    dupeParticipants.add(participants.get(0)); // p1 again

    ModifyHeatsRequest request = createRequest(dupeParticipants, testRace.getHeats());
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse("Should fail if duplicate participant is added", response.getSuccess());
    assertTrue(response.getErrorMessage().contains("is added more than once"));
  }

  @Test
  public void testModifyHeats_OverlappingDriverInTeam_Fails() {
    Team team1 = new Team("Team 1", "url", Collections.singletonList("d1"), "t1", "1");
    RaceParticipant teamParticipant = new RaceParticipant(team1);
    teamParticipant.setObjectId("pt1");

    List<RaceParticipant> overlappingParticipants = new ArrayList<>(participants);
    overlappingParticipants.add(teamParticipant);

    ModifyHeatsRequest request = createRequest(overlappingParticipants, testRace.getHeats());
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse("Should fail if driver is also in a team", response.getSuccess());
    assertTrue(response.getErrorMessage().contains("Overlap detected"));
    assertTrue(
        response.getErrorMessage().contains("Driver in team Team 1 is already a participant"));
  }

  @Test
  public void testModifyHeats_OverlappingTeams_Fails() {
    Team team1 = new Team("Team 1", "url", Collections.singletonList("d1"), "t1", "1");
    RaceParticipant pt1 = new RaceParticipant(team1);
    pt1.setObjectId("pt1");

    Team team2 = new Team("Team 2", "url", Collections.singletonList("d1"), "t2", "1");
    RaceParticipant pt2 = new RaceParticipant(team2);
    pt2.setObjectId("pt2");

    List<RaceParticipant> overlappingParticipants = new ArrayList<>();
    overlappingParticipants.add(pt1);
    overlappingParticipants.add(pt2);

    ModifyHeatsRequest request = createRequest(overlappingParticipants, testRace.getHeats());
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertFalse("Should fail if two teams share a driver", response.getSuccess());
    assertTrue(response.getErrorMessage().contains("Overlap detected"));
  }

  @Test
  public void testModifyHeats_DriverInMultipleGroups_Fails() {
    GroupOptions groupOptions = new GroupOptions(true, 2, true, false, false, false, 0);
    com.antigravity.models.Race groupRaceModel =
        new com.antigravity.models.Race.Builder()
            .from(raceModel)
            .withGroupOptions(groupOptions)
            .build();

    com.antigravity.race.Race groupRace =
        new com.antigravity.race.Race.Builder()
            .model(groupRaceModel)
            .drivers(participants)
            .track(track)
            .heats(testRace.getHeats())
            .isDemoMode(true)
            .build();

    Heat heat1 = groupRace.getHeats().get(0);
    Heat heat2 = groupRace.getHeats().get(1);
    heat1.setGroup(0);
    heat2.setGroup(1);

    List<DriverHeatData> heat2Drivers = new ArrayList<>();
    heat2Drivers.add(new DriverHeatData(participants.get(0))); // p1
    heat2Drivers.add(new DriverHeatData(new RaceParticipant(Driver.EMPTY_DRIVER)));
    Heat modifiedHeat2 = new Heat(2, heat2Drivers, raceModel.getHeatScoring(), false);
    modifiedHeat2.setObjectId(heat2.getObjectId());
    modifiedHeat2.setGroup(1);

    ModifyHeatsRequest request = createRequest(participants, Arrays.asList(heat1, modifiedHeat2));
    ModifyHeatsResponse response = groupRace.modifyHeats(request);

    assertFalse("Should fail if driver is in multiple groups", response.getSuccess());
    assertTrue(response.getErrorMessage().contains("RD_ERR_PARTICIPANT_MULTIPLE_GROUPS"));
  }

  @Test
  public void testModifyHeats_NonSequentialGroup_Succeeds() {
    GroupOptions groupOptions = new GroupOptions(true, 2, true, false, false, false, 0);
    com.antigravity.models.Race groupRaceModel =
        new com.antigravity.models.Race.Builder()
            .from(raceModel)
            .withGroupOptions(groupOptions)
            .build();

    com.antigravity.race.Race groupRace =
        new com.antigravity.race.Race.Builder()
            .model(groupRaceModel)
            .drivers(participants)
            .track(track)
            .heats(testRace.getHeats())
            .isDemoMode(true)
            .build();

    Heat heat1 = groupRace.getHeats().get(0);
    Heat heat2 = groupRace.getHeats().get(1);
    heat1.setGroup(0);
    heat2.setGroup(2);

    ModifyHeatsRequest request = createRequest(participants, Arrays.asList(heat1, heat2));
    ModifyHeatsResponse response = groupRace.modifyHeats(request);

    assertTrue("Should succeed if group sequence has a gap", response.getSuccess());
  }

  @Test
  public void testModifyHeats_PreservesAndUpdatesSeeds() {
    List<RaceParticipant> updatedParticipants = new ArrayList<>();
    for (int i = 0; i < participants.size(); i++) {
      RaceParticipant p = participants.get(i);
      RaceParticipant pCopy = new RaceParticipant(p.getDriver(), p.getObjectId());
      pCopy.setSeed(i + 10);
      updatedParticipants.add(pCopy);
    }

    ModifyHeatsRequest request = createRequest(updatedParticipants, testRace.getHeats());
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertTrue("Modify heats should succeed", response.getSuccess());
    assertEquals(
        "Participant 1 seed should be updated to 10", 10, testRace.getDrivers().get(0).getSeed());
    assertEquals(
        "Participant 2 seed should be updated to 11", 11, testRace.getDrivers().get(1).getSeed());
    assertEquals(
        "Participant 3 seed should be updated to 12", 12, testRace.getDrivers().get(2).getSeed());
  }

  @Test
  public void testModifyHeats_DeleteAllUnstartedHeats_TransitionsToRaceOver() {
    testRace.getHeats().get(0).setStarted(true);

    ModifyHeatsRequest request =
        createRequest(participants, Collections.singletonList(testRace.getHeats().get(0)));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertTrue("Modify heats should succeed", response.getSuccess());
    assertFalse(
        "Race should NOT transition to RaceOver during modification",
        testRace.getState() instanceof com.antigravity.race.states.RaceOver);

    boolean allStarted = !testRace.getHeats().isEmpty();
    for (Heat h : testRace.getHeats()) {
      if (!h.isStarted()) {
        allStarted = false;
        break;
      }
    }
    assertTrue("All remaining heats are started", allStarted);
  }

  @Test
  public void testModifyHeats_DeleteAllUnstartedHeatsAndAddNew_DoesNotTransitionToRaceOver() {
    testRace.getHeats().get(0).setStarted(true);

    List<DriverHeatData> heat3Drivers = new ArrayList<>();
    heat3Drivers.add(new DriverHeatData(participants.get(0)));
    heat3Drivers.add(new DriverHeatData(participants.get(1)));
    Heat heat3 = new Heat(3, heat3Drivers, raceModel.getHeatScoring(), false);
    heat3.setObjectId("heat3");

    ModifyHeatsRequest request =
        createRequest(participants, Arrays.asList(testRace.getHeats().get(0), heat3));
    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertTrue("Modify heats should succeed", response.getSuccess());
    assertFalse(
        "Race should NOT transition to RaceOver",
        testRace.getState() instanceof com.antigravity.race.states.RaceOver);

    boolean allStarted = !testRace.getHeats().isEmpty();
    for (Heat h : testRace.getHeats()) {
      if (!h.isStarted()) {
        allStarted = false;
        break;
      }
    }
    assertFalse("Not all heats are started", allStarted);
  }

  // -------------------------------------------------------------
  // Group Validation & Sequence Tests
  // -------------------------------------------------------------

  @Test
  public void testValidateGroups_Sequential() {
    com.antigravity.race.Race mockR = mock(com.antigravity.race.Race.class);
    com.antigravity.models.Race mockM = mock(com.antigravity.models.Race.class);
    when(mockR.getRaceModel()).thenReturn(mockM);
    RaceHeatManager manager = new RaceHeatManager(mockR);
    GroupOptions options = new GroupOptions(true, 10, true, true, false, false, 0);
    when(mockM.getGroupOptions()).thenReturn(options);

    ModifyHeatsRequest request =
        ModifyHeatsRequest.newBuilder()
            .addHeats(com.antigravity.proto.Heat.newBuilder().setGroup(0).build())
            .addHeats(com.antigravity.proto.Heat.newBuilder().setGroup(1).build())
            .build();

    String error = manager.validateGroups(request);
    assertNull("Should be valid", error);
  }

  @Test
  public void testValidateGroups_Gap() {
    com.antigravity.race.Race mockR = mock(com.antigravity.race.Race.class);
    com.antigravity.models.Race mockM = mock(com.antigravity.models.Race.class);
    when(mockR.getRaceModel()).thenReturn(mockM);
    RaceHeatManager manager = new RaceHeatManager(mockR);
    GroupOptions options = new GroupOptions(true, 10, true, true, false, false, 0);
    when(mockM.getGroupOptions()).thenReturn(options);

    ModifyHeatsRequest request =
        ModifyHeatsRequest.newBuilder()
            .addHeats(com.antigravity.proto.Heat.newBuilder().setGroup(0).build())
            .addHeats(com.antigravity.proto.Heat.newBuilder().setGroup(2).build())
            .build();

    String error = manager.validateGroups(request);
    assertNull("Should be valid even with a gap", error);
  }

  @Test
  public void testValidateGroups_Negative() {
    com.antigravity.race.Race mockR = mock(com.antigravity.race.Race.class);
    com.antigravity.models.Race mockM = mock(com.antigravity.models.Race.class);
    when(mockR.getRaceModel()).thenReturn(mockM);
    RaceHeatManager manager = new RaceHeatManager(mockR);
    GroupOptions options = new GroupOptions(true, 10, true, true, false, false, 0);
    when(mockM.getGroupOptions()).thenReturn(options);

    ModifyHeatsRequest request =
        ModifyHeatsRequest.newBuilder()
            .addHeats(com.antigravity.proto.Heat.newBuilder().setGroup(-1).build())
            .build();

    String error = manager.validateGroups(request);
    assertEquals("RD_ERR_GROUP_MIN_VALUE", error);
  }

  @Test
  public void testValidateGroups_Disabled() {
    com.antigravity.race.Race mockR = mock(com.antigravity.race.Race.class);
    com.antigravity.models.Race mockM = mock(com.antigravity.models.Race.class);
    when(mockR.getRaceModel()).thenReturn(mockM);
    RaceHeatManager manager = new RaceHeatManager(mockR);
    GroupOptions options = new GroupOptions(false, 10, true, true, false, false, 0);
    when(mockM.getGroupOptions()).thenReturn(options);

    ModifyHeatsRequest request =
        ModifyHeatsRequest.newBuilder()
            .addHeats(com.antigravity.proto.Heat.newBuilder().setGroup(5).build())
            .build();

    String error = manager.validateGroups(request);
    assertNull("Should be valid when groups disabled", error);
  }

  // -------------------------------------------------------------
  // Group Isolation & Group Rotation Tests
  // -------------------------------------------------------------

  @Test
  public void testGrouping_Isolation() {
    GroupOptions groupOptions = new GroupOptions(true, 2, false, true, false, false, 0);
    com.antigravity.models.Race gModel =
        new com.antigravity.models.Race.Builder()
            .from(raceModel)
            .withGroupOptions(groupOptions)
            .build();

    List<Lane> lanes4 = new ArrayList<>();
    lanes4.add(new Lane("Blue", "blue", 1));
    lanes4.add(new Lane("Red", "red", 2));
    lanes4.add(new Lane("White", "white", 3));
    lanes4.add(new Lane("Yellow", "yellow", 4));
    Track track4 = new Track.Builder().name("T4").lanes(lanes4).build();

    List<RaceParticipant> p8 = createParticipantList(8);

    com.antigravity.race.Race gRace =
        new com.antigravity.race.Race.Builder()
            .model(gModel)
            .drivers(p8)
            .track(track4)
            .isDemoMode(true)
            .build();

    List<Heat> heats = HeatBuilder.buildHeats(gRace, p8, new ArrayList<>());
    assertEquals(8, heats.size());

    for (Heat heat : heats) {
      int group = -1;
      for (DriverHeatData dhd : heat.getDrivers()) {
        if (!dhd.getDriver().getDriver().isEmpty()) {
          int driverIdx = Integer.parseInt(dhd.getDriver().getDriver().getEntityId()) - 1;
          int expectedGroup = (driverIdx < 4) ? 0 : 1;
          if (group == -1) {
            group = expectedGroup;
          }
          assertEquals("Drivers from different groups in the same heat!", group, expectedGroup);
          assertEquals("Heat group label mismatch!", group, heat.getGroup());
        }
      }
    }
  }

  @Test
  public void testGrouping_RotateHeats() {
    GroupOptions groupOptions = new GroupOptions(true, 2, false, true, false, true, 0);
    com.antigravity.models.Race gModel =
        new com.antigravity.models.Race.Builder()
            .from(raceModel)
            .withGroupOptions(groupOptions)
            .build();

    List<Lane> lanes4 = new ArrayList<>();
    lanes4.add(new Lane("Blue", "blue", 1));
    lanes4.add(new Lane("Red", "red", 2));
    lanes4.add(new Lane("White", "white", 3));
    lanes4.add(new Lane("Yellow", "yellow", 4));
    Track track4 = new Track.Builder().name("T4").lanes(lanes4).build();

    List<RaceParticipant> p8 = createParticipantList(8);

    com.antigravity.race.Race gRace =
        new com.antigravity.race.Race.Builder()
            .model(gModel)
            .drivers(p8)
            .track(track4)
            .isDemoMode(true)
            .build();

    List<Heat> heats = HeatBuilder.buildHeats(gRace, p8, new ArrayList<>());
    assertEquals(8, heats.size());

    for (int i = 0; i < heats.size(); i++) {
      assertEquals(
          "Heat " + i + " should be from group " + (i % 2), i % 2, heats.get(i).getGroup());
    }
  }

  @Test
  public void testGrouping_BalanceSeeds() {
    GroupOptions groupOptions = new GroupOptions(true, 2, true, true, false, false, 0);
    com.antigravity.models.Race gModel =
        new com.antigravity.models.Race.Builder()
            .from(raceModel)
            .withGroupOptions(groupOptions)
            .build();

    List<Lane> lanes4 = new ArrayList<>();
    lanes4.add(new Lane("Blue", "blue", 1));
    lanes4.add(new Lane("Red", "red", 2));
    lanes4.add(new Lane("White", "white", 3));
    lanes4.add(new Lane("Yellow", "yellow", 4));
    Track track4 = new Track.Builder().name("T4").lanes(lanes4).build();

    List<RaceParticipant> p8 = createParticipantList(8);

    com.antigravity.race.Race gRace =
        new com.antigravity.race.Race.Builder()
            .model(gModel)
            .drivers(p8)
            .track(track4)
            .isDemoMode(true)
            .build();

    List<Heat> heats = HeatBuilder.buildHeats(gRace, p8, new ArrayList<>());

    for (Heat heat : heats) {
      if (heat.getGroup() == 0) {
        for (DriverHeatData dhd : heat.getDrivers()) {
          if (!dhd.getDriver().getDriver().isEmpty()) {
            int seed = Integer.parseInt(dhd.getDriver().getDriver().getEntityId());
            assertEquals("Balanced seed should be odd in group 0", 1, seed % 2);
          }
        }
      } else {
        for (DriverHeatData dhd : heat.getDrivers()) {
          if (!dhd.getDriver().getDriver().isEmpty()) {
            int seed = Integer.parseInt(dhd.getDriver().getDriver().getEntityId());
            assertEquals("Balanced seed should be even in group 1", 0, seed % 2);
          }
        }
      }
    }
  }

  // -------------------------------------------------------------
  // Heat Reset & Progression Tests
  // -------------------------------------------------------------

  @Test
  public void testHeatRecordResetOnHeatChange() {
    testRace.injectProtocols(mock(ProtocolDelegate.class));
    testRace.changeState(new Racing());
    testRace.getCurrentHeat().getDrivers().get(0).setReactionTime(0.5);
    testRace.onLap(0, 1.5, 0, 0);

    assertEquals(2.0, testRace.getRecordData().getCurrent().getHeatFastestLap().getValue(), 0.001);

    Heat nextHeat = new Heat(2, new ArrayList<>(), new HeatScoring(), false);
    testRace.setCurrentHeat(nextHeat);

    assertEquals(
        "Heat record should be reset to 0",
        0.0,
        testRace.getRecordData().getCurrent().getHeatFastestLap().getValue(),
        0.001);
    assertEquals(
        "Heat record holder should be empty",
        "",
        testRace.getRecordData().getCurrent().getHeatFastestLap().getHolderName());
    assertEquals(
        "Race record should be preserved",
        2.0,
        testRace.getRecordData().getCurrent().getFastestLap().getValue(),
        0.001);
  }

  @Test
  public void testTimedRaceProgress() throws InterruptedException {
    com.antigravity.race.Race mockRace = mock(com.antigravity.race.Race.class);
    Heat mockHeat = mock(Heat.class);
    HeatExecutionManager mockExecution = mock(HeatExecutionManager.class);
    when(mockRace.getCurrentHeat()).thenReturn(mockHeat);
    when(mockRace.getHeatExecutionManager()).thenReturn(mockExecution);
    when(mockRace.getStatistics()).thenReturn(new RaceStatistics());
    when(mockHeat.getStatistics()).thenReturn(new RaceHeatStatistics());

    HeatScoring timedScoring = new HeatScoring(FinishMethod.Timed, 60L, null, null, null);
    com.antigravity.models.Race m =
        new com.antigravity.models.Race.Builder().withHeatScoring(timedScoring).build();
    when(mockRace.getRaceModel()).thenReturn(m);

    final float[] raceTime = {60.0f};
    when(mockRace.getRaceTime()).thenAnswer(invocation -> raceTime[0]);

    Racing racing = new Racing();
    racing.enter(mockRace);

    Thread.sleep(150);
    verify(mockRace, atLeastOnce()).setHeatProgress(0.0);

    raceTime[0] = 30.0f;
    Thread.sleep(150);
    verify(mockRace, atLeastOnce()).setHeatProgress(0.5);

    raceTime[0] = 0.0f;
    Thread.sleep(150);
    verify(mockRace, atLeastOnce()).setHeatProgress(1.0);

    racing.exit(mockRace);
  }

  @Test
  public void testLapBasedRaceProgress() throws InterruptedException {
    com.antigravity.race.Race mockRace = mock(com.antigravity.race.Race.class);
    Heat mockHeat = mock(Heat.class);
    HeatExecutionManager mockExecution = mock(HeatExecutionManager.class);
    when(mockRace.getCurrentHeat()).thenReturn(mockHeat);
    when(mockRace.getHeatExecutionManager()).thenReturn(mockExecution);
    when(mockRace.getStatistics()).thenReturn(new RaceStatistics());
    when(mockHeat.getStatistics()).thenReturn(new RaceHeatStatistics());

    HeatScoring lapScoring = new HeatScoring(FinishMethod.Lap, 10L, null, null, null);
    com.antigravity.models.Race m =
        new com.antigravity.models.Race.Builder().withHeatScoring(lapScoring).build();
    when(mockRace.getRaceModel()).thenReturn(m);

    DriverHeatData d1 = mock(DriverHeatData.class);
    final int[] lapCount = {0};
    when(d1.getLapCount()).thenAnswer(invocation -> lapCount[0]);
    when(d1.getScoredLapCount()).thenAnswer(invocation -> (double) lapCount[0]);
    when(mockHeat.getDrivers()).thenReturn(Collections.singletonList(d1));

    Racing racing = new Racing();
    racing.enter(mockRace);

    Thread.sleep(150);
    verify(mockRace, atLeastOnce()).setHeatProgress(0.0);

    lapCount[0] = 5;
    Thread.sleep(150);
    verify(mockRace, atLeastOnce()).setHeatProgress(0.5);

    lapCount[0] = 10;
    Thread.sleep(150);
    verify(mockRace, atLeastOnce()).setHeatProgress(1.0);

    racing.exit(mockRace);
  }

  @Test
  public void testModifyHeatsWhenRaceIsOverReturnsError() {
    testRace.changeState(new com.antigravity.race.states.RaceOver());
    ModifyHeatsRequest request = createRequest(participants, testRace.getHeats());
    ModifyHeatsResponse response = new RaceHeatManager(testRace).modifyHeats(request);

    assertFalse("ModifyHeats should fail when race is over", response.getSuccess());
    assertEquals("Cannot modify heats when the race is over.", response.getErrorMessage());
  }

  @Test
  public void testRegenerateHeatsWhenRaceIsOverReturnsError() {
    testRace.changeState(new com.antigravity.race.states.RaceOver());
    RegenerateHeatsRequest request = RegenerateHeatsRequest.newBuilder().build();
    RegenerateHeatsResponse response = new RaceHeatManager(testRace).regenerateHeats(request);

    assertFalse("RegenerateHeats should fail when race is over", response.getSuccess());
    assertEquals("Cannot regenerate heats when the race is over.", response.getErrorMessage());
  }

  @Test
  public void testRegenerateHeatsMismatchingStartedHeatsReturnsError() {
    // Start the first heat
    testRace.getHeats().get(0).setStarted(true);

    // Create a request with different drivers so the generated heat 1 won't match started heat 1
    List<RaceParticipant> newParticipants = createParticipantList(4);
    RegenerateHeatsRequest.Builder requestBuilder = RegenerateHeatsRequest.newBuilder();
    for (RaceParticipant p : newParticipants) {
      requestBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
    }

    RegenerateHeatsResponse response =
        new RaceHeatManager(testRace).regenerateHeats(requestBuilder.build());
    assertFalse(
        "RegenerateHeats should fail if generated heats mismatch started heats",
        response.getSuccess());
    assertEquals("RD_ERR_REGENERATE_STARTED_HEATS", response.getErrorMessage());
  }

  @Test
  public void testModifyHeatsWithUnresolvableDriverFallsBackToEmptyDriver() {
    // Create proto heat with unknown driver ID
    com.antigravity.proto.RaceParticipant protoParticipant =
        com.antigravity.proto.RaceParticipant.newBuilder()
            .setObjectId("unknown_driver_id_123")
            .build();

    com.antigravity.proto.DriverHeatData protoDhd =
        com.antigravity.proto.DriverHeatData.newBuilder()
            .setObjectId("dhd_unknown")
            .setDriver(protoParticipant)
            .build();

    com.antigravity.proto.Heat protoHeat =
        com.antigravity.proto.Heat.newBuilder()
            .setObjectId("heat_with_unknown")
            .setHeatNumber(1)
            .addHeatDrivers(protoDhd)
            .build();

    ModifyHeatsRequest request = ModifyHeatsRequest.newBuilder().addHeats(protoHeat).build();

    ModifyHeatsResponse response = new RaceHeatManager(testRace).modifyHeats(request);
    assertTrue(
        "ModifyHeats should succeed and fallback unresolvable driver to EMPTY_DRIVER",
        response.getSuccess());
    assertEquals(1, testRace.getHeats().size());
    assertTrue(testRace.getHeats().get(0).getDrivers().get(0).getDriver().getDriver().isEmpty());
  }

  private ModifyHeatsRequest createRequest(List<RaceParticipant> participants, List<Heat> heats) {
    ModifyHeatsRequest.Builder builder = ModifyHeatsRequest.newBuilder();
    for (RaceParticipant p : participants) {
      builder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
    }
    for (Heat h : heats) {
      builder.addHeats(HeatConverter.toProto(h, new HashSet<>()));
    }
    return builder.build();
  }

  private List<RaceParticipant> createParticipantList(int count) {
    List<RaceParticipant> list = new ArrayList<>();
    for (int i = 1; i <= count; i++) {
      list.add(
          new RaceParticipant(
              new Driver(
                  "D" + i,
                  "d" + i,
                  null,
                  null,
                  null,
                  null,
                  null,
                  null,
                  null,
                  null,
                  null,
                  String.valueOf(i),
                  null)));
    }
    return list;
  }

  private com.antigravity.race.Race createStepUpRace(int laneCount, int driverCount, int stepUp) {
    return createStepUpRace(laneCount, driverCount, stepUp, HeatRotationType.RoundRobin);
  }

  private com.antigravity.race.Race createStepUpRace(
      int laneCount, int driverCount, int stepUp, HeatRotationType rotationType) {
    List<Lane> lanes = new ArrayList<>();
    for (int i = 1; i <= laneCount; i++) {
      lanes.add(new Lane("Lane " + i, "color" + i, 100 + i));
    }
    Track stepTrack =
        new Track.Builder().name("Step Track").lanes(lanes).entityId("track-step").id("10").build();

    List<RaceParticipant> stepParticipants = new ArrayList<>();
    for (int i = 1; i <= driverCount; i++) {
      Driver driver = new Driver("Driver " + i, "D" + i, "driver" + i, null);
      RaceParticipant p = new RaceParticipant(driver, "p" + i);
      p.setSeed(i);
      stepParticipants.add(p);
    }

    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap,
            10,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(
            0,
            com.antigravity.models.OverallScoring.OverallRanking.LAP_COUNT,
            com.antigravity.models.OverallScoring.OverallRankingTiebreaker.FASTEST_LAP_TIME);

    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder()
            .withName("Test Step Up Race")
            .withTrackEntityId("track-step")
            .withHeatScoring(heatScoring)
            .withOverallScoring(overallScoring)
            .withHeatRotationType(rotationType)
            .withStepUp(stepUp)
            .build();

    com.antigravity.race.Race.Builder builder =
        new com.antigravity.race.Race.Builder()
            .track(stepTrack)
            .model(model)
            .drivers(stepParticipants)
            .isDemoMode(true);

    if (rotationType == HeatRotationType.Custom) {
      CustomHeat ch1 = new CustomHeat(Arrays.asList(1, 2, 0, 0), 0, true, 1);
      CustomHeat ch2 = new CustomHeat(Arrays.asList(-1, -2, 3, 0), 0, true, 2);
      CustomRotation rot = new CustomRotation(driverCount, Arrays.asList(ch1, ch2));
      builder.customRotations(Collections.singletonList(rot));
    }

    return builder.build();
  }

  @Test
  public void testValidateStepUp_ValidConfiguration() {
    com.antigravity.race.Race stepRace = createStepUpRace(4, 5, 1);
    try {
      List<Heat> heats = stepRace.getHeats();
      assertNotNull(heats);
      assertFalse(heats.isEmpty());

      ModifyHeatsRequest.Builder reqBuilder = ModifyHeatsRequest.newBuilder();
      for (Heat h : heats) {
        reqBuilder.addHeats(HeatConverter.toProto(h, new HashSet<>()));
      }
      for (RaceParticipant p : stepRace.getDrivers()) {
        reqBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
      }

      ModifyHeatsResponse response = stepRace.getHeatManager().modifyHeats(reqBuilder.build());
      assertTrue(response.getSuccess());
    } finally {
      stepRace.stop();
    }
  }

  @Test
  public void testValidateStepUp_StepOneCannotContainStepUpDriver() {
    com.antigravity.race.Race stepRace = createStepUpRace(4, 5, 1);
    try {
      List<Heat> heats = stepRace.getHeats();
      ModifyHeatsRequest.Builder reqBuilder = ModifyHeatsRequest.newBuilder();

      RaceParticipant stepUpPart = RaceParticipant.createStepUpParticipant(0);

      for (int i = 0; i < heats.size(); i++) {
        Heat h = heats.get(i);
        if (h.getStep() == 1 && i == 0) {
          List<DriverHeatData> drivers = new ArrayList<>(h.getDrivers());
          drivers.set(0, new DriverHeatData(stepUpPart));
          Heat corrupted =
              new Heat(h.getHeatNumber(), drivers, stepRace.getRaceModel().getHeatScoring(), false);
          corrupted.setStep(1);
          corrupted.setStepUpBoundary(h.isStepUpBoundary());
          reqBuilder.addHeats(HeatConverter.toProto(corrupted, new HashSet<>()));
        } else {
          reqBuilder.addHeats(HeatConverter.toProto(h, new HashSet<>()));
        }
      }
      for (RaceParticipant p : stepRace.getDrivers()) {
        reqBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
      }

      ModifyHeatsResponse response = stepRace.getHeatManager().modifyHeats(reqBuilder.build());
      assertFalse(response.getSuccess());
      assertTrue(response.getErrorMessage().contains("RD_ERR_STEP_UP_IN_STEP_ONE"));
    } finally {
      stepRace.stop();
    }
  }

  @Test
  public void testValidateStepUp_CustomRotationAllowsVariableStepUpsPerStep() {
    com.antigravity.race.Race stepRace = createStepUpRace(4, 5, 2, HeatRotationType.Custom);
    try {
      ModifyHeatsRequest.Builder reqBuilder = ModifyHeatsRequest.newBuilder();
      RaceParticipant p1 = stepRace.getDrivers().get(0);
      RaceParticipant p2 = stepRace.getDrivers().get(1);
      RaceParticipant p3 = stepRace.getDrivers().get(2);
      RaceParticipant p4 = stepRace.getDrivers().get(3);
      RaceParticipant stepUp1 = RaceParticipant.createStepUpParticipant(1);
      RaceParticipant stepUp2 = RaceParticipant.createStepUpParticipant(2);

      // Heat 1: Step 1 (boundary = true, 0 step-ups)
      Heat h1 =
          new Heat(
              1,
              Arrays.asList(new DriverHeatData(p1), new DriverHeatData(p2)),
              stepRace.getRaceModel().getHeatScoring(),
              false);
      h1.setStep(1);
      h1.setStepUpBoundary(true);

      // Heat 2: Step 2 (boundary = true, 2 step-ups)
      Heat h2 =
          new Heat(
              2,
              Arrays.asList(
                  new DriverHeatData(p3), new DriverHeatData(stepUp1), new DriverHeatData(stepUp2)),
              stepRace.getRaceModel().getHeatScoring(),
              false);
      h2.setStep(2);
      h2.setStepUpBoundary(true);

      // Heat 3: Step 3 (boundary = true, 1 step-up, even though race step_up is 2)
      Heat h3 =
          new Heat(
              3,
              Arrays.asList(new DriverHeatData(p4), new DriverHeatData(stepUp1)),
              stepRace.getRaceModel().getHeatScoring(),
              false);
      h3.setStep(3);
      h3.setStepUpBoundary(true);

      reqBuilder.addHeats(HeatConverter.toProto(h1, new HashSet<>()));
      reqBuilder.addHeats(HeatConverter.toProto(h2, new HashSet<>()));
      reqBuilder.addHeats(HeatConverter.toProto(h3, new HashSet<>()));

      for (RaceParticipant p : stepRace.getDrivers()) {
        reqBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
      }
      reqBuilder.addParticipants(RaceParticipantConverter.toProto(stepUp1, new HashSet<>()));
      reqBuilder.addParticipants(RaceParticipantConverter.toProto(stepUp2, new HashSet<>()));

      ModifyHeatsResponse response = stepRace.getHeatManager().modifyHeats(reqBuilder.build());
      assertTrue(
          "Custom rotation should allow variable step-ups per step: " + response.getErrorMessage(),
          response.getSuccess());
    } finally {
      stepRace.stop();
    }
  }

  @Test
  public void testValidateStepUp_CustomRotationRejectsStepUpInStepOne() {
    com.antigravity.race.Race stepRace = createStepUpRace(4, 5, 2, HeatRotationType.Custom);
    try {
      ModifyHeatsRequest.Builder reqBuilder = ModifyHeatsRequest.newBuilder();
      RaceParticipant p1 = stepRace.getDrivers().get(0);
      RaceParticipant stepUp1 = RaceParticipant.createStepUpParticipant(1);

      // Heat 1: Step 1 with a step-up driver
      Heat h1 =
          new Heat(
              1,
              Arrays.asList(new DriverHeatData(p1), new DriverHeatData(stepUp1)),
              stepRace.getRaceModel().getHeatScoring(),
              false);
      h1.setStep(1);
      h1.setStepUpBoundary(true);

      reqBuilder.addHeats(HeatConverter.toProto(h1, new HashSet<>()));
      for (RaceParticipant p : stepRace.getDrivers()) {
        reqBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
      }
      reqBuilder.addParticipants(RaceParticipantConverter.toProto(stepUp1, new HashSet<>()));

      ModifyHeatsResponse response = stepRace.getHeatManager().modifyHeats(reqBuilder.build());
      assertFalse(response.getSuccess());
      assertTrue(response.getErrorMessage().contains("RD_ERR_STEP_UP_IN_STEP_ONE"));
    } finally {
      stepRace.stop();
    }
  }

  @Test
  public void testHandleStepUpAdvancement_AndRevert() {
    com.antigravity.race.Race stepRace = createStepUpRace(4, 5, 1);
    try {
      List<Heat> heats = stepRace.getHeats();

      Heat step1BoundaryHeat = null;
      for (Heat h : heats) {
        if (h.getStep() == 1 && h.isStepUpBoundary()) {
          step1BoundaryHeat = h;
          break;
        }
      }
      assertNotNull(step1BoundaryHeat);

      RaceParticipant p4 = stepRace.getDrivers().get(3);
      DriverHeatData dhd4 = null;
      DriverHeatData dhd5 = null;
      for (DriverHeatData dhd : step1BoundaryHeat.getDrivers()) {
        if (dhd.getDriver() != null && p4.getObjectId().equals(dhd.getDriver().getObjectId())) {
          dhd4 = dhd;
        } else if (dhd.getDriver() != null && !dhd.getDriver().isEmptyParticipant()) {
          dhd5 = dhd;
        }
      }
      assertNotNull(dhd4);
      assertNotNull(dhd5);
      dhd4.addLap(10.0, false, true);
      dhd4.addLap(10.0, false, true);
      dhd5.addLap(10.0, false, true);

      stepRace.getHeatManager().handleStepUpAdvancement(step1BoundaryHeat);

      for (Heat h : heats) {
        if (h.getStep() == 2) {
          boolean foundDriver4 = false;
          for (DriverHeatData dhd : h.getDrivers()) {
            if (dhd.getDriver() != null && dhd.getDriver().getObjectId().equals(p4.getObjectId())) {
              foundDriver4 = true;
            }
          }
          assertTrue(foundDriver4);
        }
      }

      stepRace.getHeatManager().revertStepUpAdvancement(step1BoundaryHeat);

      for (Heat h : heats) {
        if (h.getStep() == 2) {
          boolean foundPlaceholder = false;
          for (DriverHeatData dhd : h.getDrivers()) {
            if (dhd.getDriver() != null && dhd.getDriver().isStepUp()) {
              foundPlaceholder = true;
            }
          }
          assertTrue(foundPlaceholder);
        }
      }
    } finally {
      stepRace.stop();
    }
  }

  @Test
  public void testStepUpAdvancement_NotResetInHeatOver_ResetWhenAdvanced() {
    com.antigravity.race.Race stepRace = createStepUpRace(4, 5, 1);
    try {
      List<Heat> heats = stepRace.getHeats();
      Heat step1BoundaryHeat = null;
      for (Heat h : heats) {
        if (h.getStep() == 1 && h.isStepUpBoundary()) {
          step1BoundaryHeat = h;
          break;
        }
      }
      assertNotNull(step1BoundaryHeat);

      RaceParticipant p4 = stepRace.getDrivers().get(3);
      RaceParticipant p5 = stepRace.getDrivers().get(4);
      DriverHeatData dhd4 = null;
      DriverHeatData dhd5 = null;
      for (DriverHeatData dhd : step1BoundaryHeat.getDrivers()) {
        if (dhd.getDriver() != null && p4.getObjectId().equals(dhd.getDriver().getObjectId())) {
          dhd4 = dhd;
        } else if (dhd.getDriver() != null
            && p5.getObjectId().equals(dhd.getDriver().getObjectId())) {
          dhd5 = dhd;
        }
      }
      assertNotNull(dhd4);
      assertNotNull(dhd5);
      dhd4.addLap(10.0, false, true);
      dhd4.addLap(10.0, false, true);
      dhd5.addLap(10.0, false, true);

      // Transition to HeatOver (simulating heat end)
      stepRace.setCurrentHeat(step1BoundaryHeat);
      stepRace.changeState(new com.antigravity.race.states.HeatOver());

      // During HeatOver: Driver 4 must NOT be reset to 0; stats must reflect Step 1
      assertEquals(2.0, p4.getTotalLaps(), 0.001);
      assertEquals(1.0, p5.getTotalLaps(), 0.001);
      assertTrue(p4.getRank() < p5.getRank());

      // Advance heat
      com.antigravity.race.states.Common.advanceToNextHeat(stepRace);

      // Now Driver 4 has advanced to Step 2, and their score in Step 2 is reset to 0
      assertEquals(0.0, p4.getTotalLaps(), 0.001);
      assertTrue(stepRace.getCurrentHeat().getStep() == 2);
    } finally {
      stepRace.stop();
    }
  }

  @Test
  public void testUserScenario_TwelveDriversSingleHeatStepUp() {
    com.antigravity.race.Race stepRace = createStepUpRace(4, 12, 1, HeatRotationType.SingleHeat);
    try {
      List<Heat> heats = stepRace.getHeats();

      // Convert to proto as client would do - swap lane 1 (idx 0) and lane 4 (idx 3)
      ModifyHeatsRequest.Builder reqBuilder = ModifyHeatsRequest.newBuilder();
      for (Heat h : heats) {
        List<DriverHeatData> swappedDrivers = new ArrayList<>(h.getDrivers());
        DriverHeatData d0 = swappedDrivers.get(0);
        DriverHeatData d3 = swappedDrivers.get(3);
        swappedDrivers.set(0, d3);
        swappedDrivers.set(3, d0);
        Heat swappedHeat =
            new Heat(
                h.getHeatNumber(), swappedDrivers, stepRace.getRaceModel().getHeatScoring(), false);
        swappedHeat.setStep(h.getStep());
        swappedHeat.setStepUpBoundary(h.isStepUpBoundary());
        swappedHeat.setObjectId(h.getObjectId());
        reqBuilder.addHeats(HeatConverter.toProto(swappedHeat, new HashSet<>()));
      }
      for (RaceParticipant p : stepRace.getDrivers()) {
        reqBuilder.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
      }

      ModifyHeatsResponse response = stepRace.getHeatManager().modifyHeats(reqBuilder.build());
      assertTrue(response.getSuccess());

      // Verify that after first modify, StepUp drivers remain Step-Up 1 (index 1), not Step-Up 2
      for (int i = 1; i < stepRace.getHeats().size(); i++) {
        Heat h = stepRace.getHeats().get(i);
        DriverHeatData dhd = h.getDrivers().get(0);
        assertTrue(dhd.isStepUpLane());
        assertNotNull(dhd.getDriver());
        assertTrue(dhd.getDriver().isStepUpParticipant());
        assertEquals(1, dhd.getDriver().getStepUpIndex());
        assertEquals("Step-Up 1", dhd.getDriver().getDriver().getName());
      }

      // Modify a second time before race starts to ensure step-up index does not increment
      ModifyHeatsRequest.Builder reqBuilder2 = ModifyHeatsRequest.newBuilder();
      for (Heat h : stepRace.getHeats()) {
        reqBuilder2.addHeats(HeatConverter.toProto(h, new HashSet<>()));
      }
      for (RaceParticipant p : stepRace.getDrivers()) {
        reqBuilder2.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
      }
      ModifyHeatsResponse response2 = stepRace.getHeatManager().modifyHeats(reqBuilder2.build());
      assertTrue(response2.getSuccess());

      for (int i = 1; i < stepRace.getHeats().size(); i++) {
        Heat h = stepRace.getHeats().get(i);
        DriverHeatData dhd = h.getDrivers().get(0);
        assertTrue(dhd.isStepUpLane());
        assertNotNull(dhd.getDriver());
        assertTrue(dhd.getDriver().isStepUpParticipant());
        assertEquals(1, dhd.getDriver().getStepUpIndex());
        assertEquals("Step-Up 1", dhd.getDriver().getDriver().getName());
      }

      // Heat 1 runs and finishes
      Heat h1 = stepRace.getHeats().get(0);
      stepRace.setCurrentHeat(h1);
      h1.getDrivers().get(3).addLap(10.0, false, true); // Driver in lane 4 laps and wins
      h1.getDrivers().get(3).addLap(10.0, false, true);
      stepRace.changeState(new com.antigravity.race.states.HeatOver());
      com.antigravity.race.states.Common.advanceToNextHeat(stepRace);

      // Verify that Heat 1 winner (Driver 10) advanced to Heat 2 on Lane 1
      Heat h2 = stepRace.getHeats().get(1);
      DriverHeatData h2Lane1 = h2.getDrivers().get(0);
      assertNotNull(h2Lane1.getDriver());
      assertFalse(h2Lane1.getDriver().isStepUpParticipant());
      assertEquals("Driver 10", h2Lane1.getDriver().getDriver().getName());
      assertEquals(1, h2Lane1.getStepUpLaneIndex());

      // Modifying heats after Heat 1 finishes must succeed without step-up count mismatch in step 2
      ModifyHeatsRequest.Builder reqBuilder3 = ModifyHeatsRequest.newBuilder();
      for (Heat h : stepRace.getHeats()) {
        reqBuilder3.addHeats(HeatConverter.toProto(h, new HashSet<>()));
      }
      for (RaceParticipant p : stepRace.getDrivers()) {
        reqBuilder3.addParticipants(RaceParticipantConverter.toProto(p, new HashSet<>()));
      }
      ModifyHeatsResponse response3 = stepRace.getHeatManager().modifyHeats(reqBuilder3.build());
      assertTrue(response3.getErrorMessage(), response3.getSuccess());
    } finally {
      stepRace.stop();
    }
  }

  // Slotcars changed in Modify Heats (#1210)
  @Test
  public void testModifyHeats_TakesTheCarsAndRefreshesTheCurrentHeat() {
    testRace.setCurrentHeat(testRace.getHeats().get(0));
    ModifyHeatsRequest base = createRequest(participants, testRace.getHeats());
    com.antigravity.proto.CarModel audi = // fqn-collision
        com.antigravity.converters.CarConverter.toProto( // fqn-collision
            new com.antigravity.models.Car.Builder() // fqn-collision
                .withName("Audi R8")
                .withEntityId("c1")
                .build());
    ModifyHeatsRequest request =
        base.toBuilder()
            .setParticipants(0, base.getParticipants(0).toBuilder().setCar(audi))
            .build();

    ModifyHeatsResponse response = testRace.modifyHeats(request);

    assertTrue(response.getErrorMessage(), response.getSuccess());
    RaceParticipant p1 =
        testRace.getDrivers().stream()
            .filter(p -> base.getParticipants(0).getObjectId().equals(p.getObjectId()))
            .findFirst()
            .orElseThrow(AssertionError::new);
    assertEquals("Audi R8", p1.getCar().getName());
    DriverHeatData inHeat =
        testRace.getCurrentHeat().getDrivers().stream()
            .filter(d -> d.getDriver() == p1)
            .findFirst()
            .orElse(null);
    assertNotNull("p1 races in the current heat", inHeat);
    assertEquals("c1", inHeat.getCar().getEntityId());
    assertNull(
        "a racer sent without a car has none",
        testRace.getDrivers().stream()
            .filter(p -> base.getParticipants(1).getObjectId().equals(p.getObjectId()))
            .findFirst()
            .orElseThrow(AssertionError::new)
            .getCar());
  }

  @Test
  public void testRegenerateHeats_WithNewTeamParticipant_PreservesTeam() {
    Team team = new Team("The Boys", "avatar", Arrays.asList("d1", "d2"), "team_boys", "1");
    com.antigravity.proto.TeamModel teamProto =
        com.antigravity.converters.TeamConverter.toProto(team, new java.util.HashSet<>());
    com.antigravity.proto.RaceParticipant teamProtoP =
        com.antigravity.proto.RaceParticipant.newBuilder()
            .setObjectId("rp_team_boys")
            .setSeed(1)
            .setTeam(teamProto)
            .build();

    RegenerateHeatsRequest request =
        RegenerateHeatsRequest.newBuilder().addParticipants(teamProtoP).build();

    RegenerateHeatsResponse response = testRace.regenerateHeats(request);
    assertTrue(response.getSuccess());
    assertFalse(response.getHeatsList().isEmpty());
    com.antigravity.proto.DriverHeatData firstDhd = response.getHeats(0).getHeatDrivers(0);
    assertTrue(
        "Regenerated heat must preserve Team on participant", firstDhd.getDriver().hasTeam());
    assertEquals("The Boys", firstDhd.getDriver().getTeam().getName());
  }
}
