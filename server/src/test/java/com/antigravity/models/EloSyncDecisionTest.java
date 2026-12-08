package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.Test;

public class EloSyncDecisionTest {

  private static final String A = "11111111-1111-4111-8111-111111111111";
  private static final String B = "22222222-2222-4222-8222-222222222222";

  @Test
  public void aPairIsTheSameInEitherOrder() {
    EloSyncDecision ab = new EloSyncDecision(A, B, "same", 1, null);
    EloSyncDecision ba = new EloSyncDecision(B.toUpperCase(), A, "same", 1, null);
    assertEquals(ab.getEntityId(), ba.getEntityId());
    assertEquals(A, ba.getA());
    assertEquals(B, ba.getB());
    assertEquals(EloSyncDecision.pairKey(B, A), ab.getEntityId());
  }

  @Test
  public void anythingButSameMeansDifferent() {
    assertTrue(new EloSyncDecision(A, B, "SAME", 1, null).isSame());
    assertFalse(new EloSyncDecision(A, B, "different", 1, null).isSame());
    assertEquals(EloSyncDecision.DIFFERENT, new EloSyncDecision(A, B, null, 1, null).getVerdict());
  }

  @Test
  public void theNewerAnswerWins() {
    EloSyncDecision older = new EloSyncDecision(A, B, "same", 100, null);
    EloSyncDecision newer = new EloSyncDecision(A, B, "different", 200, null);
    assertTrue(newer.isNewerThan(older));
    assertFalse(older.isNewerThan(newer));
    assertTrue(older.isNewerThan(null));
  }

  @Test
  public void itTravelsAsJson() throws Exception {
    ObjectMapper mapper = new ObjectMapper();
    EloSyncDecision d = new EloSyncDecision(A, B, "same", 123, "pc-1");
    String json = mapper.writeValueAsString(d);
    assertTrue(json, json.contains("\"installation_id\":\"pc-1\""));
    EloSyncDecision back = mapper.readValue(json, EloSyncDecision.class);
    assertEquals(d.getEntityId(), back.getEntityId());
    assertEquals(123, back.getAt());
    assertTrue(back.isSame());
    assertEquals("pc-1", back.getInstallationId());
  }
}
