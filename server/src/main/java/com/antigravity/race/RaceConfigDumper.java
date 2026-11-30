package com.antigravity.race;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Race;
import com.antigravity.models.RaceConfigDump;
import com.antigravity.proto.RecordData;
import com.antigravity.service.DatabaseService;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import java.util.Base64;
import org.slf4j.Logger;

public final class RaceConfigDumper {
  private RaceConfigDumper() {}

  public static void dumpConfiguration(
      com.antigravity.race.Race race, Logger logger) { // fqn-collision
    if (logger == null || !logger.isTraceEnabled() || race == null) {
      return;
    }
    try {
      RaceConfigDump dump = new RaceConfigDump();
      dump.setRace(race.getRaceModel());
      dump.setTrack(race.getTrack());
      dump.setDrivers(race.getDrivers());
      dump.setCustomRotations(race.getCustomRotations());
      DatabaseContext databaseContext = race.getDatabaseContext();
      Race model = race.getRaceModel();
      if (databaseContext != null && model != null && model.getEntityId() != null) {
        DatabaseService dbService = DatabaseService.getInstance();
        if (dbService != null) {
          RecordData existingRecords =
              dbService.getRaceRecords(databaseContext, model.getEntityId(), race.isDemoMode());
          if (existingRecords != null) {
            dump.setRecordDataBase64(
                Base64.getEncoder().encodeToString(existingRecords.toByteArray()));
          }
        }
      }
      ObjectMapper mapper = new ObjectMapper();
      mapper.configure(SerializationFeature.FAIL_ON_EMPTY_BEANS, false);
      String json = mapper.writeValueAsString(dump);
      logger.trace("RaceConfigDump: {}", json);
    } catch (Exception e) {
      logger.error("Failed to dump race configuration for log replay", e);
    }
  }
}
