package com.antigravity.race;

import static org.junit.Assert.assertEquals;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import org.junit.Test;

public class RaceDateTimeUtilsTest {

  private static final DateTimeFormatter FORMATTER =
      DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

  @Test
  public void testFormatStartTime_NullOrEmpty() {
    assertEquals("", RaceDateTimeUtils.formatStartTime(null));
    assertEquals("", RaceDateTimeUtils.formatStartTime(""));
    assertEquals("", RaceDateTimeUtils.formatStartTime("   "));
  }

  @Test
  public void testFormatStartTime_OffsetDateTime() {
    String input = "2026-11-30T10:15:30+00:00";
    String formatted = RaceDateTimeUtils.formatStartTime(input);
    assertEquals("2026-11-30 10:15:30", formatted);
  }

  @Test
  public void testFormatStartTime_LocalDateTime() {
    String input = "2026-11-30T10:15:30";
    String formatted = RaceDateTimeUtils.formatStartTime(input);
    assertEquals("2026-11-30 10:15:30", formatted);
  }

  @Test
  public void testFormatStartTime_Instant() {
    String input = "2026-11-30T10:15:30Z";
    String formatted = RaceDateTimeUtils.formatStartTime(input);
    assertEquals("2026-11-30 10:15:30", formatted);
  }

  @Test
  public void testFormatStartTime_AlreadyFormatted() {
    String input = "2026-11-30 10:15:30";
    String formatted = RaceDateTimeUtils.formatStartTime(input);
    assertEquals("2026-11-30 10:15:30", formatted);
  }

  @Test
  public void testFormatStartTime_InvalidStringFallback() {
    String input = "InvalidDateString";
    String formatted = RaceDateTimeUtils.formatStartTime(input);
    assertEquals("InvalidDateString", formatted);
  }

  @Test
  public void testFormatMillis_NonPositive() {
    assertEquals("", RaceDateTimeUtils.formatMillis(0));
    assertEquals("", RaceDateTimeUtils.formatMillis(-100));
  }

  @Test
  public void testFormatMillis_Valid() {
    long millis = 1764500000000L;
    String formatted = RaceDateTimeUtils.formatMillis(millis);
    String expected = Instant.ofEpochMilli(millis).atZone(ZoneId.systemDefault()).format(FORMATTER);
    assertEquals(expected, formatted);
  }
}
