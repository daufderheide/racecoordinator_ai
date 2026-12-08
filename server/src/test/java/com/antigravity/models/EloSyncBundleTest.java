package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.EloSyncBundle.SyncedEntry;
import com.antigravity.models.EloSyncBundle.SyncedPerson;
import com.antigravity.models.EloSyncBundle.SyncedRace;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;

public class EloSyncBundleTest {

  @Test
  public void testBundleConstructionAndSerialization() throws Exception {
    SyncedPerson alice = new SyncedPerson("  Alice Sprint ", " Ally ", " Track A ");
    assertEquals("Alice Sprint", alice.getName());
    assertEquals("Ally", alice.getNickname());
    assertEquals("alice sprint|ally", alice.getEntityId());

    SyncedEntry entry1 = new SyncedEntry();
    entry1.setRank(1);
    entry1.setGroup(0);
    entry1.setKind("driver");
    entry1.setName("Alice Sprint");
    entry1.setNickname("Ally");

    SyncedEntry entry2 = new SyncedEntry();
    entry2.setRank(2);
    entry2.setGroup(0);
    entry2.setKind("team");
    entry2.setName("Team Fast");
    entry2.setNickname("Team Fast");
    entry2.setTeamMembers(Collections.singletonList(new SyncedPerson("Bob", "Bobby", "")));

    SyncedRace race = new SyncedRace();
    race.setFingerprint("fp-abc");
    race.setClubId("austin");
    race.setSourceTrackId("trk-1");
    race.setSourceTrackName("Garage A");
    race.setTimestamp(1700000000000L);
    race.setRaceId("r1");
    race.setRaceName("Friday Night GT3");
    race.setExcluded(false);
    race.setEntries(Arrays.asList(entry1, entry2));
    assertEquals("fp-abc", race.getEntityId());

    EloSyncBundle bundle = new EloSyncBundle();
    bundle.setExportedAt(1700000001000L);
    bundle.setClubId("austin");
    bundle.setSourceTrackId("trk-1");
    bundle.setSourceTrackName("Garage A");
    bundle.setDrivers(Collections.singletonList(alice));
    bundle.setRaces(Collections.singletonList(race));

    ObjectMapper mapper = new ObjectMapper();
    String json = mapper.writeValueAsString(bundle);
    EloSyncBundle parsed = mapper.readValue(json, EloSyncBundle.class);
    assertNotNull(parsed);
    assertEquals(1, parsed.getSchemaVersion());
    assertEquals("austin", parsed.getClubId());
    assertEquals(1, parsed.getRaces().size());
    assertEquals("Friday Night GT3", parsed.getRaces().get(0).getRaceName());
    assertTrue(parsed.getRaces().get(0).getEntries().get(1).getTeamMembers().size() == 1);
  }

  @Test
  public void decisionsTravelAndAreLeftOutWhenThereAreNone() throws Exception {
    com.fasterxml.jackson.databind.ObjectMapper mapper =
        new com.fasterxml.jackson.databind.ObjectMapper();
    EloSyncBundle empty = new EloSyncBundle();
    assertTrue(mapper.readTree(mapper.writeValueAsString(empty)).path("decisions").isMissingNode());

    EloSyncBundle withAnswer = new EloSyncBundle();
    withAnswer.setDecisions(
        java.util.Collections.singletonList(
            new EloSyncDecision(
                "22222222-2222-4222-8222-222222222222",
                "11111111-1111-4111-8111-111111111111",
                "same",
                42,
                null)));
    EloSyncBundle back =
        mapper.readValue(mapper.writeValueAsString(withAnswer), EloSyncBundle.class);
    assertEquals(1, back.getDecisions().size());
    assertEquals("11111111-1111-4111-8111-111111111111", back.getDecisions().get(0).getA());
    assertTrue(back.getDecisions().get(0).isSame());

    back.setDecisions(null);
    assertTrue(back.getDecisions().isEmpty());
  }
}
