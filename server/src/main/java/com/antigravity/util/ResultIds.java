package com.antigravity.util;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;

/** Helpers for race result tables and identifying real vs synthetic/placeholder entity ids. */
public final class ResultIds {

  /** The tables that hold race results. */
  public static final Set<String> TABLES =
      Collections.unmodifiableSet(
          new LinkedHashSet<>(Arrays.asList("race_history", "demo_race_history")));

  private ResultIds() {}

  public static boolean isResultTable(String tableName) {
    return tableName != null && TABLES.contains(tableName.trim().toLowerCase(Locale.ROOT));
  }

  /** This PC's id, for stamping the results it runs; null when the app config isn't loaded. */
  public static String installationIdOf(DatabaseContext ctx) {
    return ctx != null && ctx.getConfigService() != null
        ? ctx.getConfigService().getInstallationId()
        : null;
  }

  /** False for empty lanes, step-up places and drivers that only exist in synced club races. */
  public static boolean isRealEntity(String entityId) {
    if (entityId == null || entityId.trim().isEmpty()) {
      return false;
    }
    return !Driver.EMPTY_DRIVER_ID.equals(entityId)
        && !entityId.startsWith(Driver.STEP_UP_DRIVER_ID_PREFIX)
        && !entityId.startsWith("club-")
        && !entityId.startsWith("sync");
  }
}
