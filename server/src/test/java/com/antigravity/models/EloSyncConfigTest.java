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
    assertEquals("", defaults.getClubName());
    assertEquals("", defaults.getLocation());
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
            "Austin Club",
            "trk-austin-1",
            "Main Basement Track",
            "secret-club-key-9876",
            "https://example.test/#/club/austin-club",
            false);
    assertTrue(updated.isEnabled());
    assertTrue(updated.isCloudEnabled());
    assertEquals("https://hub.example.com", updated.getHubUrl());
    assertEquals("austin-club", updated.getClubId());
    assertEquals("Austin Club", updated.getClubName());
    assertEquals("trk-austin-1", updated.getTrackId());
    assertEquals("Main Basement Track", updated.getLocation());
    assertEquals("https://example.test/#/club/austin-club", updated.getWebsiteUrl());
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
  public void testJsonSerializationAndLegacyTrackNameAlias() throws Exception {
    ObjectMapper mapper = new ObjectMapper();
    EloSyncConfig cfg =
        EloSyncConfig.defaults()
            .withSettings(
                true, false, "", "My Club", "My Club", "t1", "Ohio, USA", "k123", "", true);
    String json = mapper.writeValueAsString(cfg);
    EloSyncConfig decoded = mapper.readValue(json, EloSyncConfig.class);
    assertNotNull(decoded);
    assertTrue(decoded.isEnabled());
    assertFalse(decoded.isCloudEnabled());
    assertEquals("my-club", decoded.getClubId());
    assertEquals("My Club", decoded.getClubName());
    assertEquals("Ohio, USA", decoded.getLocation());
    assertEquals("t1", decoded.getTrackId());

    EloSyncConfig legacy =
        mapper.readValue(
            "{\"@id\":1,\"enabled\":true,\"club_id\":\"legacy-club\",\"track_name\":\"Garage Track 1\"}",
            EloSyncConfig.class);
    assertEquals("legacy-club", legacy.getClubId());
    assertEquals("legacy-club", legacy.getClubName());
    assertEquals("Garage Track 1", legacy.getLocation());
  }
}
