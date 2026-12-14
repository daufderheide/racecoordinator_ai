package com.antigravity.converters;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;

import com.antigravity.models.Driver;
import com.antigravity.models.Team;
import com.antigravity.proto.RaceParticipant;
import com.antigravity.race.TechFlag;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import org.junit.Test;

public class RaceParticipantConverterTest {

  @Test
  public void testToProto_TechFlags() {
    // The server's tech-inspection flags (#1262) go out with the participant.
    com.antigravity.race.RaceParticipant participant =
        new com.antigravity.race.RaceParticipant(new Driver("Dana", "D", "d9", "9"), "p9");
    participant.setTechFlags(
        Arrays.asList(
            new TechFlag(TechFlag.TOP_GROUP, 5.6, TechFlag.PERCENT, 2.69, 2, 0),
            new TechFlag(TechFlag.BEST_LAP, 0.12, TechFlag.SECONDS, 0, 3, 5.869)));

    RaceParticipant proto = RaceParticipantConverter.toProto(participant, new HashSet<>());

    assertEquals(2, proto.getTechFlagsCount());
    com.antigravity.proto.TechFlag group = proto.getTechFlags(0); // fqn-collision
    assertEquals("top_group", group.getRule());
    assertEquals(5.6, group.getValue(), 1e-9);
    assertEquals("percent", group.getUnit());
    assertEquals(2.69, group.getLaps(), 1e-9);
    assertEquals(2, group.getOther());
    com.antigravity.proto.TechFlag best = proto.getTechFlags(1); // fqn-collision
    assertEquals("seconds", best.getUnit());
    assertEquals(5.869, best.getLapTime(), 1e-9);

    participant.setTechFlags(null);
    assertEquals(
        0, RaceParticipantConverter.toProto(participant, new HashSet<>()).getTechFlagsCount());
  }

  @Test
  public void testToProto_Individual() {
    Driver driver = new Driver("Alice", "The Rocket", "d1", "1");
    com.antigravity.race.RaceParticipant participant =
        new com.antigravity.race.RaceParticipant(driver, "p1");
    Set<String> sentObjectIds = new HashSet<>();

    RaceParticipant proto = RaceParticipantConverter.toProto(participant, sentObjectIds);

    assertNotNull(proto);
    assertEquals(participant.getObjectId(), proto.getObjectId());
    assertNotNull(proto.getDriver());
    assertEquals("Alice", proto.getDriver().getName());
    assertNotNull(proto.getTeam()); // Team is always present but might be empty
    assertEquals("", proto.getTeam().getName());
  }

  @Test
  public void testToProto_Team() {
    Team team = new Team("Team Alpha", "avatar_url", Arrays.asList("d1", "d2"), "t1", "1");
    com.antigravity.race.RaceParticipant participant =
        new com.antigravity.race.RaceParticipant(team);
    Set<String> sentObjectIds = new HashSet<>();

    RaceParticipant proto = RaceParticipantConverter.toProto(participant, sentObjectIds);

    assertNotNull(proto);
    assertEquals(participant.getObjectId(), proto.getObjectId());
    assertNotNull(proto.getTeam());
    assertEquals("Team Alpha", proto.getTeam().getName());
    assertNotNull(proto.getDriver()); // Driver is always present but might be empty
    assertEquals("Team Alpha", proto.getDriver().getName());
  }

  @Test
  public void testToProto_OverallStats() {
    Driver driver = new Driver("Bob", "The Builder", "d2", "2");
    com.antigravity.race.RaceParticipant participant =
        new com.antigravity.race.RaceParticipant(driver, "p2");
    participant.setAllScoringLaps(Arrays.asList(10.0, 11.0, 12.0));
    participant.setAverageLapTime(11.0);
    participant.setLapsLed(5);
    participant.setTrackCalls(2);
    participant.setTotalPoints(45.5);
    participant.setAverageTop5(10.5);
    participant.setAverageTop10(11.2);
    participant.setAverageTop15(11.8);
    participant.setTop2Consecutive(21.0);
    participant.setTop3Consecutive(33.0);
    participant.setHasSegments(true);
    participant.setHeatsRaced(3);
    participant.setHeatsRemaining(2);
    participant.setTotalHeats(5);

    RaceParticipant proto = RaceParticipantConverter.toProto(participant, new HashSet<>());

    assertNotNull(proto);
    assertEquals(true, proto.getHasSegments());
    assertEquals(3, proto.getPhysicalLapCount());
    assertEquals(5, proto.getLapsLed());
    assertEquals(2, proto.getTrackCalls());
    assertEquals(45.5, proto.getTotalPoints(), 0.01);
    assertEquals(participant.getConsistencyScore(), proto.getConsistencyScore(), 0.01);
    assertEquals(participant.getStandardDeviation(), proto.getStandardDeviation(), 0.01);
    assertEquals(10.5, proto.getAverageTop5(), 0.01);
    assertEquals(11.2, proto.getAverageTop10(), 0.01);
    assertEquals(11.8, proto.getAverageTop15(), 0.01);
    assertEquals(21.0, proto.getTop2Consecutive(), 0.01);
    assertEquals(33.0, proto.getTop3Consecutive(), 0.01);
    assertEquals(3, proto.getHeatsRaced());
    assertEquals(2, proto.getHeatsRemaining());
    assertEquals(5, proto.getTotalHeats());
  }

  @Test
  public void testToProto_CnlFields() {
    Driver driver = new Driver("Charlie", "The Flash", "d3", "3");
    com.antigravity.race.RaceParticipant participant =
        new com.antigravity.race.RaceParticipant(driver, "p3");
    participant.setCrashes(6);
    participant.setDisqualified(true);
    participant.setStepUpStatus("Stepping up");
    participant.setLastLapTime(4.825);
    participant.setPreviousLapTime(5.110);
    participant.setPreviousBestLapTime(4.950);

    RaceParticipant proto = RaceParticipantConverter.toProto(participant, new HashSet<>());

    assertNotNull(proto);
    assertEquals(6, proto.getCrashes());
    assertEquals(true, proto.getIsDisqualified());
    assertEquals("Stepping up", proto.getStepUpStatus());
    assertEquals(4.825, proto.getLastLapTime(), 1e-6);
    assertEquals(5.110, proto.getPreviousLapTime(), 1e-6);
    assertEquals(4.950, proto.getPreviousBestLapTime(), 1e-6);
  }
}
