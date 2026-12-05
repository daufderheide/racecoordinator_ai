package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Collections;
import org.junit.Test;

public class EloSyncConfigTest {

  @Test
  public void testDefaultsSanitizationAndMasking() {
    EloSyncConfig defaults = EloSyncConfig.defaults();
    assertFalse(defaults.isEnabled());
    assertFalse(defaults.isCloudEnabled());
    assertEquals("default-club", defaults.getClubId());
    assertTrue(defaults.getTrackId().startsWith("trk-"));
    assertEquals(EloSyncConfig.STATUS_DISABLED, defaults.getLastSyncStatus());
    assertFalse(defaults.hasTrackKey());
    assertEquals("", defaults.getMaskedTrackKeyHint());

    EloSyncConfig updated =
        defaults.withSettings(
            true,
            true,
            "https://hub.example.com///",
            "Austin Club!!",
            "trk-austin-1",
            "Main Basement Track",
            "secret-club-key-9876",
            false);
    assertTrue(updated.isEnabled());
    assertTrue(updated.isCloudEnabled());
    assertEquals("https://hub.example.com", updated.getHubUrl());
    assertEquals("austin-club", updated.getClubId());
    assertEquals("trk-austin-1", updated.getTrackId());
    assertEquals("Main Basement Track", updated.getTrackName());
    assertFalse(updated.isAutoSync());
    assertTrue(updated.hasTrackKey());
    assertEquals("••••9876", updated.getMaskedTrackKeyHint());
    assertEquals(EloSyncConfig.STATUS_IDLE, updated.getLastSyncStatus());

    EloSyncConfig synced =
        updated.withSyncOutcome(
            5000L, EloSyncConfig.STATUS_SYNCED, "", Collections.singleton("fp-1"));
    assertEquals(5000L, synced.getLastSyncAt());
    assertEquals(EloSyncConfig.STATUS_SYNCED, synced.getLastSyncStatus());
    assertTrue(synced.getUploadedFingerprints().contains("fp-1"));
  }

  @Test
  public void testJsonSerialization() throws Exception {
    ObjectMapper mapper = new ObjectMapper();
    EloSyncConfig cfg =
        EloSyncConfig.defaults()
            .withSettings(true, false, "", "My Club", "t1", "Track 1", "k123", true);
    String json = mapper.writeValueAsString(cfg);
    EloSyncConfig decoded = mapper.readValue(json, EloSyncConfig.class);
    assertNotNull(decoded);
    assertTrue(decoded.isEnabled());
    assertFalse(decoded.isCloudEnabled());
    assertEquals("my-club", decoded.getClubId());
    assertEquals("t1", decoded.getTrackId());
  }
}
