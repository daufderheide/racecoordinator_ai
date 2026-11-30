package com.antigravity.race;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.Track;
import java.util.Collections;
import org.junit.Test;
import org.slf4j.Logger;

public class RaceConfigDumperTest {

  @Test
  public void testDumpConfiguration_LoggerNullOrTraceDisabled() {
    Race race = mock(Race.class);
    Logger logger = mock(Logger.class);

    // Logger null
    RaceConfigDumper.dumpConfiguration(race, null);

    // Trace disabled
    when(logger.isTraceEnabled()).thenReturn(false);
    RaceConfigDumper.dumpConfiguration(race, logger);
    verify(logger, never()).trace(anyString(), anyString());

    // Race null
    when(logger.isTraceEnabled()).thenReturn(true);
    RaceConfigDumper.dumpConfiguration(null, logger);
    verify(logger, never()).trace(anyString(), anyString());
  }

  @Test
  public void testDumpConfiguration_TraceEnabled() {
    Race race = mock(Race.class);
    Logger logger = mock(Logger.class);
    when(logger.isTraceEnabled()).thenReturn(true);

    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder() // fqn-collision
            .withName("Test Race")
            .withEntityId("race-123")
            .build();
    when(race.getRaceModel()).thenReturn(model);
    Track track = mock(Track.class);
    when(race.getTrack()).thenReturn(track);
    when(race.getDrivers()).thenReturn(Collections.emptyList());
    when(race.getCustomRotations()).thenReturn(Collections.emptyList());

    RaceConfigDumper.dumpConfiguration(race, logger);

    verify(logger).trace(eq("RaceConfigDump: {}"), anyString());
  }
}
