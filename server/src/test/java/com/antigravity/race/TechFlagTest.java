package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** A tech-inspection flag (#1262): what the server sends with a racer. */
public class TechFlagTest {

  @Test
  public void keepsWhatTheRuleFound() {
    TechFlag flag = new TechFlag(TechFlag.BEST_LAP, 0.12, TechFlag.SECONDS, 0, 3, 5.869);
    assertEquals("best_lap", flag.getRule());
    assertEquals(0.12, flag.getValue(), 1e-9);
    assertEquals("seconds", flag.getUnit());
    assertEquals(0, flag.getLaps(), 1e-9);
    assertEquals(3, flag.getOther());
    assertEquals(5.869, flag.getLapTime(), 1e-9);
    assertTrue(flag.toString().startsWith("best_lap(0.12 seconds"));
  }

  @Test
  public void equalFlagsAreEqual() {
    TechFlag a = new TechFlag(TechFlag.TOP_GROUP, 5.6, TechFlag.PERCENT, 2.69, 2, 0);
    TechFlag b = new TechFlag(TechFlag.TOP_GROUP, 5.6, TechFlag.PERCENT, 2.69, 2, 0);
    assertEquals(a, b);
    assertEquals(a, a);
    assertEquals(a.hashCode(), b.hashCode());
    assertNotEquals(a, new TechFlag(TechFlag.TOP_GROUP, 5.6, TechFlag.PERCENT, 2.69, 3, 0));
    assertNotEquals(a, new TechFlag(TechFlag.BIG_GAP, 5.6, TechFlag.PERCENT, 2.69, 2, 0));
    assertNotEquals(a, "top_group");
  }
}
