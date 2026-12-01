package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.Test;

public class TechFlagOptionsTest {

  private final ObjectMapper mapper = new ObjectMapper();

  @Test
  public void testDefaultsAreOffWithTheProposedThresholds() {
    TechFlagOptions options = new TechFlagOptions();
    assertFalse(options.isEnabled());
    assertTrue(options.isLapAheadEnabled());
    assertEquals(4.0, options.getLapAheadPercent(), 0.001);
    assertTrue(options.isBestLapEnabled());
    assertEquals(1.5, options.getBestLapMargin(), 0.001);
    assertFalse(options.isBestLapMarginInSeconds());
    assertTrue(options.isTopGroupEnabled());
    assertEquals(3, options.getTopGroupSize());
    assertEquals(4.0, options.getTopGroupPercent(), 0.001);
    assertTrue(options.isBigGapEnabled());
    assertEquals(6.0, options.getBigGapPercent(), 0.001);
    assertEquals(6, options.getMinFieldSize());
    assertTrue(options.isPaceHistoryEnabled());
    assertEquals(8.0, options.getPaceHistoryPercent(), 0.001);
    assertEquals(3, options.getPaceHistoryMinRaces());
    assertFalse(options.isShowAfterEachHeat());
  }

  @Test
  public void testSavedJsonRoundTripAndMissingFields() throws Exception {
    TechFlagOptions options =
        new TechFlagOptions(
            true, false, 2.0, true, 0.12, true, false, 2, 1.2, true, 3.0, 4, false, 5.0, 2, true);
    TechFlagOptions back =
        mapper.readValue(mapper.writeValueAsString(options), TechFlagOptions.class);
    assertEquals(options, back);
    assertEquals(options.hashCode(), back.hashCode());
    assertTrue(back.isBestLapMarginInSeconds());
    assertEquals(2, back.getTopGroupSize());
    assertEquals(4, back.getMinFieldSize());
    assertFalse(back.isPaceHistoryEnabled());
    assertEquals(5.0, back.getPaceHistoryPercent(), 0.001);
    assertEquals(2, back.getPaceHistoryMinRaces());
    assertTrue(back.isShowAfterEachHeat());

    // An older or partial save keeps the defaults for what's missing; camelCase works too.
    TechFlagOptions partial =
        mapper.readValue("{\"enabled\":true,\"bigGapPercent\":2.5}", TechFlagOptions.class);
    assertTrue(partial.isEnabled());
    assertEquals(2.5, partial.getBigGapPercent(), 0.001);
    assertEquals(4.0, partial.getLapAheadPercent(), 0.001);
    assertEquals(6, partial.getMinFieldSize());
    assertFalse(partial.isShowAfterEachHeat());
  }

  @Test
  public void testEquality() {
    TechFlagOptions a = new TechFlagOptions();
    assertEquals(a, a);
    assertEquals(a, new TechFlagOptions());
    assertNotEquals(a, null);
    assertNotEquals(a, "flags");
    assertNotEquals(
        a,
        new TechFlagOptions(
            true, null, null, null, null, null, null, null, null, null, null, null, null, null,
            null, null));
    assertNotEquals(
        a,
        new TechFlagOptions(
            null, null, null, null, null, null, null, 4, null, null, null, null, null, null, null,
            null));
    assertNotEquals(
        a,
        new TechFlagOptions(
            null, null, null, null, null, null, null, null, null, null, null, 3, null, null, null,
            null));
    assertNotEquals(
        a,
        new TechFlagOptions(
            null, null, null, null, null, null, null, null, null, null, null, null, false, null,
            null, null));
  }

  @Test
  public void testRaceKeepsItsTechFlags() throws Exception {
    TechFlagOptions options =
        new TechFlagOptions(
            true, null, null, null, 0.1, true, null, null, null, null, null, null, null, null, null,
            null);
    Race race = new Race.Builder().withName("Club race").withTechFlagOptions(options).build();
    assertEquals(options, race.getTechFlagOptions());
    assertEquals(options, new Race.Builder().from(race).build().getTechFlagOptions());

    Race back = mapper.readValue(mapper.writeValueAsString(race), Race.class);
    assertEquals(options, back.getTechFlagOptions());

    // Races saved before #1262 get the defaults: off.
    assertFalse(
        new Race.Builder().withTechFlagOptions(null).build().getTechFlagOptions().isEnabled());
    assertFalse(new Race.Builder().build().getTechFlagOptions().isEnabled());
  }
}
