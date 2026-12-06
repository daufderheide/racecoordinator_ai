package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.Test;

public class EloCommunityConfigTest {
  @Test
  public void defaultsAreOffAndUnregistered() {
    EloCommunityConfig cfg = EloCommunityConfig.defaults();
    assertFalse(cfg.isEnabled());
    assertFalse(cfg.isRegistered());
    assertEquals(EloCommunityConfig.STATUS_IDLE, cfg.getLastStatus());
  }

  @Test
  public void namesAreTrimmedAndClipped() {
    StringBuilder sb = new StringBuilder();
    for (int i = 0; i < EloCommunityConfig.MAX_NAME + 20; i++) sb.append('x');
    String longName = sb.toString();
    EloCommunityConfig cfg = EloCommunityConfig.defaults().withSettings(true, longName, "  Ohio ");
    assertEquals(EloCommunityConfig.MAX_NAME, cfg.getClubName().length());
    assertEquals("Ohio", cfg.getClubLocation());
  }

  @Test
  public void registrationAndOutcomeKeepTheRest() {
    EloCommunityConfig cfg =
        EloCommunityConfig.defaults()
            .withSettings(true, "Basement", "Ohio")
            .withRegistration("basement-1", "key", "https://site/#/club/basement-1");
    assertTrue(cfg.isRegistered());
    assertEquals("Basement", cfg.getClubName());

    EloCommunityConfig sent = cfg.withOutcome(42L, EloCommunityConfig.STATUS_SENT, "");
    assertEquals(42L, sent.getLastSentAt());
    EloCommunityConfig failed = sent.withOutcome(50L, EloCommunityConfig.STATUS_ERROR, "down");
    assertEquals("the last good send is kept", 42L, failed.getLastSentAt());
    assertEquals("down", failed.getLastError());
    assertEquals("basement-1", failed.getClubId());
  }

  @Test
  public void survivesAJsonRoundTrip() throws Exception {
    ObjectMapper om = new ObjectMapper();
    EloCommunityConfig cfg =
        EloCommunityConfig.defaults()
            .withSettings(true, "Basement", "Ohio")
            .withRegistration("basement-1", "key", "");
    EloCommunityConfig back = om.readValue(om.writeValueAsString(cfg), EloCommunityConfig.class);
    assertEquals("key", back.getClubKey());
    assertTrue(back.isEnabled());
  }
}
