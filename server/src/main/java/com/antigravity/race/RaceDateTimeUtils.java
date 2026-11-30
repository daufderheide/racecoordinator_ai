package com.antigravity.race;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public final class RaceDateTimeUtils {
  private static final DateTimeFormatter DISPLAY_DATE_TIME_FORMATTER =
      DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

  private RaceDateTimeUtils() {}

  public static String formatStartTime(String raw) {
    if (raw == null || raw.trim().isEmpty()) {
      return "";
    }
    String trimmed = raw.trim();
    try {
      OffsetDateTime odt = OffsetDateTime.parse(trimmed);
      return odt.format(DISPLAY_DATE_TIME_FORMATTER);
    } catch (Exception e1) {
      try {
        LocalDateTime ldt = LocalDateTime.parse(trimmed);
        return ldt.format(DISPLAY_DATE_TIME_FORMATTER);
      } catch (Exception e2) {
        try {
          Instant inst = Instant.parse(trimmed);
          return inst.atZone(ZoneId.systemDefault()).format(DISPLAY_DATE_TIME_FORMATTER);
        } catch (Exception e3) {
          try {
            LocalDateTime ldt = LocalDateTime.parse(trimmed, DISPLAY_DATE_TIME_FORMATTER);
            return ldt.format(DISPLAY_DATE_TIME_FORMATTER);
          } catch (Exception e4) {
            return trimmed;
          }
        }
      }
    }
  }

  public static String formatMillis(long millis) {
    if (millis <= 0) {
      return "";
    }
    try {
      return Instant.ofEpochMilli(millis)
          .atZone(ZoneId.systemDefault())
          .format(DISPLAY_DATE_TIME_FORMATTER);
    } catch (Exception e) {
      return "";
    }
  }
}
