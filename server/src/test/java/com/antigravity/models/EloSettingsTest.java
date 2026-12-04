package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.service.DriverRatings;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.HashMap;
import java.util.Map;
import org.junit.Test;

public class EloSettingsTest {

  @Test
  public void testDefaultsAndSanitization() {
    EloSettings defaults = EloSettings.defaults();
    assertEquals(EloSettings.DEFAULT_ENTITY_ID, defaults.getEntityId());
    assertEquals(0L, defaults.getOverallResetAt());
    assertEquals(0L, defaults.getDemoResetAt());
    assertTrue(defaults.getRaceResetAt().isEmpty());
    assertTrue(defaults.getSeasonResetAt().isEmpty());
    assertEquals(32.0, defaults.getKFactor(), 0.001);
    assertEquals(1500.0, defaults.getStartRating(), 0.001);
    assertEquals(5, defaults.getProvisionalRaces());
    assertEquals(2.0, defaults.getProvisionalMultiplier(), 0.001);
    assertEquals(DriverRatings.TEAMS_TEAM, defaults.getTeamsMode());
    assertEquals(DriverRatings.GROUPS_SEPARATE, defaults.getGroupsMode());

    Map<String, Long> dirtyRaceMap = new HashMap<>();
    dirtyRaceMap.put("  r1 ", 1234L);
    dirtyRaceMap.put("", 500L);
    dirtyRaceMap.put("zero", 0L);
    dirtyRaceMap.put(null, 900L);

    EloSettings sanitized =
        new EloSettings(
            "id-1", " ", -5L, -1L, dirtyRaceMap, null, 0.0, -10.0, -3, 0.5, "invalid", "invalid");
    assertEquals(EloSettings.DEFAULT_ENTITY_ID, sanitized.getEntityId());
    assertEquals(0L, sanitized.getOverallResetAt());
    assertEquals(0L, sanitized.getDemoResetAt());
    assertEquals(1, sanitized.getRaceResetAt().size());
    assertEquals(Long.valueOf(1234L), sanitized.getRaceResetAt().get("r1"));
    assertEquals(32.0, sanitized.getKFactor(), 0.001);
    assertEquals(1500.0, sanitized.getStartRating(), 0.001);
    assertEquals(0, sanitized.getProvisionalRaces());
    assertEquals(2.0, sanitized.getProvisionalMultiplier(), 0.001);
    assertEquals(DriverRatings.TEAMS_TEAM, sanitized.getTeamsMode());
    assertEquals(DriverRatings.GROUPS_SEPARATE, sanitized.getGroupsMode());
  }

  @Test
  public void testCopyWithersAndEffectiveResetLookups() {
    Map<String, Long> raceResets = new HashMap<>();
    raceResets.put("r1", 1000L);
    raceResets.put("demo:r1", 2000L);
    raceResets.put("r2", 3000L);

    Map<String, Long> seasonResets = new HashMap<>();
    seasonResets.put("s1", 4000L);

    EloSettings base =
        EloSettings.defaults()
            .withRuleSettings(
                40.0, 1400.0, 8, 1.5, DriverRatings.TEAMS_SHARE, DriverRatings.GROUPS_OVERALL)
            .withResetTimestamps(100L, 200L, raceResets, seasonResets);

    EloSettings copied = base.copy();
    assertEquals(40.0, copied.getKFactor(), 0.001);
    assertEquals(1400.0, copied.getStartRating(), 0.001);
    assertEquals(8, copied.getProvisionalRaces());
    assertEquals(1.5, copied.getProvisionalMultiplier(), 0.001);
    assertEquals(DriverRatings.TEAMS_SHARE, copied.getTeamsMode());
    assertEquals(DriverRatings.GROUPS_OVERALL, copied.getGroupsMode());
    assertEquals(100L, copied.getOverallResetAt());
    assertEquals(200L, copied.getDemoResetAt());

    assertEquals(0L, copied.effectiveRaceResetAt(null, false));
    assertEquals(0L, copied.effectiveRaceResetAt("  ", true));
    assertEquals(1000L, copied.effectiveRaceResetAt("r1", false));
    assertEquals(2000L, copied.effectiveRaceResetAt("r1", true));
    assertEquals(3000L, copied.effectiveRaceResetAt("r2", true));
    assertEquals(0L, copied.effectiveSeasonResetAt(""));
    assertEquals(4000L, copied.effectiveSeasonResetAt("s1"));
    assertEquals("demo:r1", EloSettings.raceResetKey("r1", true));
    assertEquals("r1", EloSettings.raceResetKey("r1", false));

    DriverRatings.Options opts = copied.toOptions();
    assertEquals(40.0, opts.getKFactor(), 0.001);
    assertEquals(1400.0, opts.getStartRating(), 0.001);
    assertEquals(8, opts.getProvisionalRaces());
    assertEquals(1.5, opts.getProvisionalMultiplier(), 0.001);
    assertEquals(DriverRatings.TEAMS_SHARE, opts.getTeams());
    assertEquals(DriverRatings.GROUPS_OVERALL, opts.getGroups());
  }

  @Test
  public void testJsonSerialization() throws Exception {
    ObjectMapper mapper = new ObjectMapper();
    EloSettings original =
        EloSettings.defaults()
            .withRuleSettings(
                24.0, 1200.0, 3, 2.5, DriverRatings.TEAMS_SKIP, DriverRatings.GROUPS_OVERALL);
    String json = mapper.writeValueAsString(original);
    EloSettings decoded = mapper.readValue(json, EloSettings.class);
    assertNotNull(decoded);
    assertEquals(24.0, decoded.getKFactor(), 0.001);
    assertEquals(1200.0, decoded.getStartRating(), 0.001);
    assertEquals(3, decoded.getProvisionalRaces());
    assertEquals(2.5, decoded.getProvisionalMultiplier(), 0.001);
    assertEquals(DriverRatings.TEAMS_SKIP, decoded.getTeamsMode());
    assertEquals(DriverRatings.GROUPS_OVERALL, decoded.getGroupsMode());
  }
}
