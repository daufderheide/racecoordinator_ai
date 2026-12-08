package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;

public class EloCommunitySnapshotTest {
  @Test
  public void writesTheFieldsTheWebsiteReads() throws Exception {
    EloCommunitySnapshot snap =
        new EloCommunitySnapshot(
            123L,
            new EloCommunitySnapshot.Club("Basement", "Ohio", ""),
            25,
            Collections.singletonList(
                new EloCommunitySnapshot.Driver(
                    "k1",
                    "Ally",
                    1,
                    1612.5,
                    7.2,
                    10,
                    4,
                    7,
                    false,
                    100L,
                    Collections.singletonList(new double[] {100, 1612.5}))),
            Collections.singletonList(
                new EloCommunitySnapshot.RecentRace(
                    "Club Night", "Oval", 100L, 4, Arrays.asList("Ally", "Bobby", "Cleo"))));
    JsonNode json = new ObjectMapper().readTree(new ObjectMapper().writeValueAsString(snap));
    assertEquals(1, json.path("schema_version").asInt());
    assertEquals(123L, json.path("generated_at").asLong());
    assertEquals("Basement", json.path("club").path("name").asText());
    assertEquals(25, json.path("race_count").asInt());
    JsonNode d = json.path("drivers").get(0);
    assertEquals("Ally", d.path("display").asText());
    assertEquals(1612.5, d.path("rating").asDouble(), 0.001);
    assertEquals(7, d.path("podiums").asInt());
    assertTrue(d.path("history").get(0).isArray());
    assertEquals("Bobby", json.path("recent_races").get(0).path("podium").get(1).asText());
  }

  @Test
  public void aDriversGlobalIdsAreSentOnlyWhenKnown() throws Exception {
    EloCommunitySnapshot snap =
        new EloCommunitySnapshot(
            1L,
            null,
            2,
            Arrays.asList(
                new EloCommunitySnapshot.Driver(
                    "k1", "Ally", 1, 1600, 0, 2, 1, 2, false, 1L, null, Arrays.asList("u1", "u2")),
                new EloCommunitySnapshot.Driver(
                    "k2", "Bobby", 2, 1500, 0, 2, 0, 1, false, 1L, null)),
            null);
    JsonNode json = new ObjectMapper().readTree(new ObjectMapper().writeValueAsString(snap));
    assertEquals("u2", json.path("drivers").get(0).path("uids").get(1).asText());
    assertTrue("left out without ids", json.path("drivers").get(1).path("uids").isMissingNode());
  }

  @Test
  public void nullListsBecomeEmpty() {
    EloCommunitySnapshot snap = new EloCommunitySnapshot(1L, null, 0, null, null);
    assertTrue(snap.getDrivers().isEmpty());
    assertTrue(snap.getRecentRaces().isEmpty());
    assertEquals(EloCommunitySnapshot.CURRENT_SCHEMA_VERSION, snap.getSchemaVersion());
  }
}
