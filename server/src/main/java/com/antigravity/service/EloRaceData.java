package com.antigravity.service;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.AnalogFuelOptions;
import com.antigravity.models.Car;
import com.antigravity.models.DigitalFuelOptions;
import com.antigravity.models.EloSyncBundle.EntryStats;
import com.antigravity.models.EloSyncBundle.RaceFormat;
import com.antigravity.models.EloSyncBundle.SyncedCar;
import com.antigravity.models.EloSyncBundle.SyncedEntry;
import com.antigravity.models.EloSyncBundle.SyncedHeat;
import com.antigravity.models.EloSyncBundle.SyncedHeatLane;
import com.antigravity.models.EloSyncBundle.SyncedRace;
import com.antigravity.models.EloSyncBundle.SyncedTrack;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.Lane;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Track;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.ParticipantDriverCar;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.RaceStatistics;
import com.antigravity.util.GlobalIds;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;

/**
 * The race data Club Sync sends for the rankings website (#1328): how the race was run, the track,
 * each entry's totals and car, and (unless the club switched it off) every lap time. All times are
 * whole milliseconds. Only what a race result already holds is sent: no pictures, notes, sounds or
 * hardware settings.
 */
public final class EloRaceData {

  /** Totals, format, track and cars. */
  public static final int VERSION_TOTALS = 1;

  /** Also every lap time. */
  public static final int VERSION_LAPS = 2;

  private EloRaceData() {}

  /** The data version a PC sends: with lap times or without. */
  public static int versionFor(boolean withLaps) {
    return withLaps ? VERSION_LAPS : VERSION_TOTALS;
  }

  /**
   * Fills a synced race with the extra data of its result.
   *
   * @param entries the synced entry made for each participant of the result
   * @param withLaps whether to add every lap time
   */
  public static void fill(
      DatabaseContext ctx,
      RaceHistoryRecord rec,
      SyncedRace sr,
      Map<RaceParticipant, SyncedEntry> entries,
      boolean withLaps) {
    if (rec == null || sr == null) return;
    sr.setStatsVersion(versionFor(withLaps));
    sr.setFormat(formatOf(rec));
    sr.setTrack(trackOf(ctx, rec.getTrack()));
    RaceStatistics stats = rec.getStatistics();
    if (stats != null) {
      if (stats.getDurationMillis() > 0) sr.setDurationMs(stats.getDurationMillis());
      sr.setYellowFlags(stats.getYellowFlagCount());
      sr.setRestarts(stats.getRestartCount());
    }

    Map<RaceParticipant, SyncedEntry> byParticipant = new IdentityHashMap<>(entries);
    Map<String, SyncedEntry> byStableId = new HashMap<>();
    for (Map.Entry<RaceParticipant, SyncedEntry> e : entries.entrySet()) {
      byStableId.put(e.getKey().getStableId(), e.getValue());
    }
    for (Map.Entry<RaceParticipant, SyncedEntry> e : entries.entrySet()) {
      RaceParticipant p = e.getKey();
      e.getValue().setStats(statsOf(p, rec.getHeats(), byParticipant, byStableId, e.getValue()));
      e.getValue().setCar(carOf(ctx, entryCar(p)));
    }
    if (withLaps) {
      sr.setHeats(heatsOf(ctx, rec.getHeats(), byParticipant, byStableId));
    }
  }

  static RaceFormat formatOf(RaceHistoryRecord rec) {
    Race race = rec.getModel();
    if (race == null) return null;
    RaceFormat f = new RaceFormat();
    HeatScoring hs = race.getHeatScoring();
    if (hs != null && hs.getFinishMethod() != null) {
      f.setFinish(hs.getFinishMethod() == HeatScoring.FinishMethod.Timed ? "timed" : "laps");
      f.setFinishValue(hs.getFinishValue());
    }
    if (race.getOverallScoring() != null && race.getOverallScoring().getRankingMethod() != null) {
      f.setRanking(race.getOverallScoring().getRankingMethod().name());
    }
    if (race.getHeatRotationType() != null) {
      f.setRotation(race.getHeatRotationType().name());
    }
    f.setHeats(rec.getHeats() != null ? rec.getHeats().size() : 0);
    boolean team = false;
    if (rec.getDrivers() != null) {
      for (RaceParticipant p : rec.getDrivers()) {
        if (p != null && p.isTeamParticipant()) team = true;
      }
    }
    f.setTeam(team);
    AnalogFuelOptions analog = race.getFuelOptions();
    DigitalFuelOptions digital = race.getDigitalFuelOptions();
    f.setFuel((analog != null && analog.isEnabled()) || (digital != null && digital.isEnabled()));
    f.setStepUp(race.getStepUp() > 0);
    f.setPractice(race.isPractice());
    return f;
  }

  static SyncedTrack trackOf(DatabaseContext ctx, Track track) {
    if (track == null) return null;
    SyncedTrack t = new SyncedTrack();
    t.setUid(GlobalIds.uidOf(ctx, "tracks", track));
    t.setName(track.getName());
    if (track.getTrackScale() > 0) t.setScale(track.getTrackScale());
    List<Double> lengths = new ArrayList<>();
    if (track.getLanes() != null) {
      for (Lane lane : track.getLanes()) {
        lengths.add(lane != null ? lane.getLength() : 0.0);
      }
    }
    t.setLaneLengthsFt(lengths);
    return t;
  }

  private static EntryStats statsOf(
      RaceParticipant p,
      List<Heat> heats,
      Map<RaceParticipant, SyncedEntry> byParticipant,
      Map<String, SyncedEntry> byStableId,
      SyncedEntry entry) {
    EntryStats s = new EntryStats();
    s.setLaps(round3(p.getTotalLaps()));
    s.setTimeMs(ms(p.getTotalTime()));
    s.setBestMs(ms(p.getBestLapTime()));
    s.setAvgMs(ms(p.getAverageLapTime()));
    s.setMedianMs(ms(p.getMedianLapTime()));
    double consistency = p.getConsistencyScore();
    if (consistency > 0 && !Double.isInfinite(consistency)) s.setConsistency(round1(consistency));
    s.setBest5Ms(ms(p.getAverageTop5()));
    s.setBest3InRowMs(ms(p.getTop3Consecutive()));
    s.setGapLeader(round3(p.getGapLeader()));
    s.setLapsDown(p.getLapsDownLeader());
    s.setLapsLed(p.getLapsLed());
    List<Double> laneLaps = new ArrayList<>();
    for (Double laps : orEmpty(p.getLaneLaps())) laneLaps.add(laps != null ? round3(laps) : null);
    s.setLaneLaps(laneLaps);
    List<Long> laneBest = new ArrayList<>();
    for (Double best : orEmpty(p.getLaneFastestLaps()))
      laneBest.add(best != null ? ms(best) : null);
    s.setLaneBestMs(laneBest);
    s.setPoints(round3(p.getTotalPoints()));

    int falseStarts = 0;
    Long reaction = null;
    for (Heat h : orEmpty(heats)) {
      for (DriverHeatData d : orEmpty(h.getDrivers())) {
        if (d == null || entryFor(d.getDriver(), byParticipant, byStableId) != entry) continue;
        falseStarts += d.getFalseStarts();
        Long r = ms(d.getReactionTime());
        if (r != null && (reaction == null || r < reaction)) reaction = r;
      }
    }
    s.setFalseStarts(falseStarts);
    s.setReactionMs(reaction);
    return s;
  }

  private static List<SyncedHeat> heatsOf(
      DatabaseContext ctx,
      List<Heat> heats,
      Map<RaceParticipant, SyncedEntry> byParticipant,
      Map<String, SyncedEntry> byStableId) {
    List<SyncedHeat> out = new ArrayList<>();
    Map<String, String> driverUids = new HashMap<>();
    for (Heat h : orEmpty(heats)) {
      if (h == null) continue;
      SyncedHeat sh = new SyncedHeat();
      sh.setHeat(h.getHeatNumber());
      sh.setGroup(h.getGroup());
      List<SyncedHeatLane> lanes = new ArrayList<>();
      for (DriverHeatData d : orEmpty(h.getDrivers())) {
        if (d == null || d.getDriver() == null || d.getDriver().isEmptyParticipant()) continue;
        SyncedEntry entry = entryFor(d.getDriver(), byParticipant, byStableId);
        if (entry == null) continue;
        lanes.add(laneOf(ctx, d, entry, driverUids));
      }
      sh.setLanes(lanes);
      out.add(sh);
    }
    return out;
  }

  private static SyncedHeatLane laneOf(
      DatabaseContext ctx, DriverHeatData d, SyncedEntry entry, Map<String, String> driverUids) {
    SyncedHeatLane lane = new SyncedHeatLane();
    lane.setLane(d.getLane());
    lane.setUid(entry.getUid());
    List<Long> laps = new ArrayList<>();
    List<Integer> drift = new ArrayList<>();
    List<Integer> noRecord = new ArrayList<>();
    List<String> drivers = new ArrayList<>();
    boolean team = d.getDriver().isTeamParticipant();
    int i = 0;
    for (DriverHeatData.LapData lap : orEmpty(d.getLaps())) {
      if (lap == null) continue;
      Long t = ms(lap.getLapTime());
      laps.add(t != null ? t : 0L);
      if (lap.isDrift()) drift.add(i);
      if (!lap.isCountTowardsRecords()) noRecord.add(i);
      if (team) {
        String id = lap.getDriverId();
        drivers.add(
            id == null
                ? null
                : driverUids.computeIfAbsent(id, k -> GlobalIds.uidOfEntityId(ctx, "drivers", k)));
      }
      i++;
    }
    lane.setLapsMs(laps);
    lane.setDrift(drift);
    lane.setNoRecord(noRecord);
    lane.setDrivers(drivers);
    lane.setReactionMs(ms(d.getReactionTime()));
    lane.setFalseStarts(d.getFalseStarts());
    SyncedCar car = carOf(ctx, d.getCar());
    SyncedCar entryCar = entry.getCar();
    if (car != null && (entryCar == null || !sameCar(car, entryCar))) lane.setCar(car);
    return lane;
  }

  private static SyncedEntry entryFor(
      RaceParticipant p,
      Map<RaceParticipant, SyncedEntry> byParticipant,
      Map<String, SyncedEntry> byStableId) {
    if (p == null) return null;
    SyncedEntry e = byParticipant.get(p);
    return e != null ? e : byStableId.get(p.getStableId());
  }

  private static Car entryCar(RaceParticipant p) {
    if (p.getCar() != null) return p.getCar();
    for (ParticipantDriverCar dc : orEmpty(p.getDriverCars())) {
      if (dc != null && dc.getCar() != null) return dc.getCar();
    }
    return null;
  }

  static SyncedCar carOf(DatabaseContext ctx, Car car) {
    if (car == null || car.getName() == null || car.getName().trim().isEmpty()) return null;
    SyncedCar c = new SyncedCar();
    c.setUid(GlobalIds.uidOf(ctx, "cars", car));
    c.setName(car.getName().trim());
    c.setBrand(blankToNull(car.getBrand()));
    c.setCarClass(blankToNull(car.getCarClass()));
    c.setScale(blankToNull(car.getScale()));
    c.setMotor(blankToNull(car.getMotor()));
    return c;
  }

  private static boolean sameCar(SyncedCar a, SyncedCar b) {
    return a.getUid() != null ? a.getUid().equals(b.getUid()) : a.getName().equals(b.getName());
  }

  /** Seconds to whole milliseconds; null for "none" (0, negative, or not a number). */
  static Long ms(double seconds) {
    if (!(seconds > 0) || Double.isInfinite(seconds) || seconds > 1.0e7) return null;
    return Math.round(seconds * 1000.0);
  }

  private static double round1(double v) {
    return Math.round(v * 10.0) / 10.0;
  }

  private static Double round3(double v) {
    if (Double.isNaN(v) || Double.isInfinite(v)) return null;
    return Math.round(v * 1000.0) / 1000.0;
  }

  private static String blankToNull(String s) {
    return s == null || s.trim().isEmpty() ? null : s.trim();
  }

  private static <T> List<T> orEmpty(List<T> list) {
    return list != null ? list : new ArrayList<>();
  }
}
