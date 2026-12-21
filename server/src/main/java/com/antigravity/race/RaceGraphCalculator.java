package com.antigravity.race;

import com.antigravity.handlers.dto.RaceGraphData;
import com.antigravity.handlers.dto.RaceGraphData.DriverSeries;
import com.antigravity.handlers.dto.RaceGraphData.GraphPoint;
import com.antigravity.handlers.dto.RaceGraphData.LapBarPoint;
import com.antigravity.models.Driver;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.Lane;
import com.antigravity.models.OverallScoring;
import com.antigravity.models.RankingMethod;
import com.antigravity.models.TiebreakerMethod;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Computes heat and race timeline graph series on the server using authoritative scoring and
 * tiebreaker rules.
 */
public class RaceGraphCalculator {

  private static final String[] PALETTE = {
    "#00e5ff", "#d500f9", "#ffff00", "#00ff88", "#ff9100", "#38bdf8", "#ec4899", "#84cc16",
    "#6366f1", "#14b8a6", "#eab308"
  };

  private static class RawRankPoint {
    final double x;
    final int rank;
    final int laps;

    RawRankPoint(double x, int rank, int laps) {
      this.x = x;
      this.rank = rank;
      this.laps = laps;
    }
  }

  private static class TimelineState implements StandingsParticipant {
    final String seriesId;
    final String driverId;
    final String name;
    final String color;
    final int lane;
    final int seed;
    final int initialRank;
    int laps = 0;
    double totalTime = 0.0;
    double bestLapTime = 0.0;
    double bestLapRecordedTime = Double.MAX_VALUE;
    final List<Double> validLapTimes = new ArrayList<>();
    final List<GraphPoint> lapTimePoints = new ArrayList<>();
    final List<RawRankPoint> rawRankHistory = new ArrayList<>();
    final List<GraphPoint> rankingPoints = new ArrayList<>();
    final List<LapBarPoint> lapBars = new ArrayList<>();

    TimelineState(
        String seriesId,
        String driverId,
        String name,
        String color,
        int lane,
        int seed,
        int initialRank) {
      this.seriesId = seriesId;
      this.driverId = driverId;
      this.name = name;
      this.color = color;
      this.lane = lane;
      this.seed = seed;
      this.initialRank = initialRank;
    }

    void recordLap(
        double elapsedTime, double lapTime, double pointX, List<Double> segments, String driverId) {
      laps++;
      totalTime += lapTime;
      if (lapTime > 0) {
        validLapTimes.add(lapTime);
        if (bestLapTime <= 0 || lapTime < bestLapTime) {
          bestLapTime = lapTime;
          bestLapRecordedTime = elapsedTime;
        }
      }
      lapTimePoints.add(new GraphPoint(pointX, lapTime, laps));
      double avg = laps > 0 ? totalTime / laps : 0.0;
      lapBars.add(new LapBarPoint(laps, lapTime, avg, false, segments, driverId));
    }

    List<LapBarPoint> buildFinalLapBars() {
      List<LapBarPoint> result = new ArrayList<>(lapBars.size());
      for (LapBarPoint bar : lapBars) {
        boolean isBest = bestLapTime > 0 && Math.abs(bar.getLapTime() - bestLapTime) < 1e-6;
        result.add(
            new LapBarPoint(
                bar.getLapNumber(),
                bar.getLapTime(),
                bar.getAverageLapTime(),
                isBest,
                bar.getSegments(),
                bar.getDriverId()));
      }
      return result;
    }

    /**
     * Compresses the raw per-event rank timeline while preserving step corners before and at every
     * rank transition, then extends flat to {@code maxRankX}.
     */
    void finalizeRankingPoints(double maxRankX) {
      rankingPoints.clear();
      if (rawRankHistory.isEmpty()) {
        return;
      }
      RawRankPoint first = rawRankHistory.get(0);
      rankingPoints.add(new GraphPoint(first.x, first.rank, first.laps));
      for (int idx = 1; idx < rawRankHistory.size() - 1; idx++) {
        RawRankPoint prev = rawRankHistory.get(idx - 1);
        RawRankPoint curr = rawRankHistory.get(idx);
        RawRankPoint next = rawRankHistory.get(idx + 1);
        if (curr.rank != prev.rank || curr.rank != next.rank) {
          rankingPoints.add(new GraphPoint(curr.x, curr.rank, curr.laps));
        }
      }
      if (rawRankHistory.size() > 1) {
        RawRankPoint lastRaw = rawRankHistory.get(rawRankHistory.size() - 1);
        rankingPoints.add(new GraphPoint(lastRaw.x, lastRaw.rank, lastRaw.laps));
      }
      GraphPoint last = rankingPoints.get(rankingPoints.size() - 1);
      if (last.getX() < maxRankX) {
        rankingPoints.add(new GraphPoint(maxRankX, last.getY(), laps));
      }
    }

    @Override
    public double getAdjustedLapCount() {
      return laps;
    }

    @Override
    public double getTotalTime() {
      return totalTime;
    }

    @Override
    public double getBestLapTime() {
      return bestLapTime;
    }

    @Override
    public double getAverageLapTime() {
      return laps > 0 ? totalTime / laps : 0.0;
    }

    @Override
    public double getMedianLapTime() {
      if (validLapTimes.isEmpty()) return 0.0;
      List<Double> sorted = getSortedValidLapTimes();
      int n = sorted.size();
      return (n % 2 == 1) ? sorted.get(n / 2) : (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2.0;
    }

    @Override
    public boolean isEmptyParticipant() {
      return false;
    }

    @Override
    public int getSeed() {
      return seed;
    }

    @Override
    public String getParticipantId() {
      return seriesId;
    }

    @Override
    public List<Double> getSortedValidLapTimes() {
      List<Double> copy = new ArrayList<>(validLapTimes);
      Collections.sort(copy);
      return copy;
    }

    @Override
    public double getBestLapRecordedTime() {
      return bestLapRecordedTime;
    }
  }

  private static class LapEvent {
    final double sortTime;
    final int laneOrder;
    final String seriesId;
    final double lapTime;
    final boolean useLapNumberAsX;
    final List<Double> segments;
    final String driverId;

    LapEvent(
        double sortTime,
        int laneOrder,
        String seriesId,
        double lapTime,
        boolean useLapNumberAsX,
        List<Double> segments,
        String driverId) {
      this.sortTime = sortTime;
      this.laneOrder = laneOrder;
      this.seriesId = seriesId;
      this.lapTime = lapTime;
      this.useLapNumberAsX = useLapNumberAsX;
      this.segments = segments != null ? new ArrayList<>(segments) : Collections.emptyList();
      this.driverId = driverId != null ? driverId : "";
    }
  }

  public static RaceGraphData calculateHeatGraph(Race race, int heatIndex) {
    if (race == null || race.getHeats() == null || race.getHeats().isEmpty()) {
      return new RaceGraphData(heatIndex, 0, RankingMethod.LAP_COUNT.name(), 0, 0, 0, 0, null);
    }
    List<Heat> heats = race.getHeats();
    int safeIndex = Math.max(0, Math.min(heatIndex, heats.size() - 1));
    Heat heat = heats.get(safeIndex);

    HeatScoring heatScoring =
        race.getRaceModel() != null ? race.getRaceModel().getHeatScoring() : null;
    OverallScoring overallScoring =
        race.getRaceModel() != null ? race.getRaceModel().getOverallScoring() : null;
    RankingMethod rankingMethod =
        HeatStandings.resolveHeatRankingMethod(heatScoring, overallScoring);
    TiebreakerMethod tiebreakerMethod = HeatStandings.resolveHeatTiebreakerMethod(heatScoring);

    Map<String, TimelineState> states = new LinkedHashMap<>();
    List<LapEvent> events = new ArrayList<>();
    List<Lane> lanes =
        race.getTrack() != null && race.getTrack().getLanes() != null
            ? race.getTrack().getLanes()
            : Collections.emptyList();

    List<DriverHeatData> drivers =
        heat.getDrivers() != null ? heat.getDrivers() : Collections.emptyList();
    for (int i = 0; i < drivers.size(); i++) {
      DriverHeatData dhd = drivers.get(i);
      if (isEmptyHeatDriver(dhd)) {
        continue;
      }
      int laneIdx = dhd.getLane() >= 0 ? dhd.getLane() : i;
      String color = resolveLaneColor(lanes, laneIdx, i);
      Driver drv = dhd.getDriver() != null ? dhd.getDriver().getDriver() : null;
      String name = resolveDriverName(drv, laneIdx);
      String driverEntityId = drv != null && drv.getEntityId() != null ? drv.getEntityId() : "";
      String seriesId = dhd.getObjectId() != null ? dhd.getObjectId() : "lane_" + (laneIdx + 1);
      TimelineState state =
          new TimelineState(
              seriesId, driverEntityId, name, color, laneIdx + 1, dhd.getSeed(), laneIdx + 1);
      states.put(seriesId, state);

      double t = dhd.getReactionTime() >= 0 ? dhd.getReactionTime() : 0.0;
      for (DriverHeatData.LapData lap : dhd.getLaps()) {
        double lapTime = lap != null ? lap.getLapTime() : 0.0;
        if (lapTime <= 0) continue;
        t += lapTime;
        events.add(
            new LapEvent(
                t, laneIdx, seriesId, lapTime, true, lap.getSegments(), lap.getDriverId()));
      }
    }

    return buildGraphResult(
        safeIndex, heats.size(), rankingMethod, tiebreakerMethod, states, events, true);
  }

  public static RaceGraphData calculateRaceGraph(Race race) {
    if (race == null || race.getHeats() == null || race.getHeats().isEmpty()) {
      return new RaceGraphData(-1, 0, RankingMethod.LAP_COUNT.name(), 0, 0, 0, 0, null);
    }
    HeatScoring heatScoring =
        race.getRaceModel() != null ? race.getRaceModel().getHeatScoring() : null;
    OverallScoring overallScoring =
        race.getRaceModel() != null ? race.getRaceModel().getOverallScoring() : null;
    RankingMethod rankingMethod =
        HeatStandings.resolveOverallRankingMethod(heatScoring, overallScoring);
    TiebreakerMethod tiebreakerMethod =
        HeatStandings.resolveOverallTiebreakerMethod(overallScoring);

    Map<String, TimelineState> states = buildRaceTimelineStates(race.getDrivers());
    List<Heat> heats = new ArrayList<>(race.getHeats());
    heats.sort(Comparator.comparingInt(Heat::getHeatNumber));
    List<LapEvent> events = collectParallelRaceLapEvents(heats, states);

    return buildGraphResult(
        -1, heats.size(), rankingMethod, tiebreakerMethod, states, events, false);
  }

  private static Map<String, TimelineState> buildRaceTimelineStates(
      List<RaceParticipant> participants) {
    Map<String, TimelineState> states = new LinkedHashMap<>();
    if (participants == null) {
      return states;
    }
    List<Integer> seedOrder = new ArrayList<>();
    for (int i = 0; i < participants.size(); i++) {
      RaceParticipant rp = participants.get(i);
      if (rp != null && !rp.isEmptyParticipant()) {
        seedOrder.add(i);
      }
    }
    // Order series by seed (then name/id) rather than live standings order so colors and legend
    // positions stay stable when drivers overtake each other during a race.
    seedOrder.sort(
        Comparator.comparingInt(
                (Integer idx) -> {
                  int s = participants.get(idx).getSeed();
                  return s > 0 ? s : Integer.MAX_VALUE;
                })
            .thenComparing(
                idx -> {
                  RaceParticipant rp = participants.get(idx);
                  return resolveParticipantName(rp, rp.getDriver(), idx).toLowerCase();
                })
            .thenComparing(
                idx -> {
                  String oid = participants.get(idx).getObjectId();
                  return oid != null ? oid : "";
                }));

    for (int rankIdx = 0; rankIdx < seedOrder.size(); rankIdx++) {
      int origIdx = seedOrder.get(rankIdx);
      RaceParticipant rp = participants.get(origIdx);
      Driver drv = rp.getDriver();
      String id = rp.getObjectId() != null ? rp.getObjectId() : "driver_" + origIdx;
      String dId = drv != null && drv.getEntityId() != null ? drv.getEntityId() : "";
      String name = resolveParticipantName(rp, drv, origIdx);
      String color = PALETTE[rankIdx % PALETTE.length];
      int initRank = rankIdx + 1;
      states.put(id, new TimelineState(id, dId, name, color, 0, rp.getSeed(), initRank));
    }
    return states;
  }

  private static List<LapEvent> collectParallelRaceLapEvents(
      List<Heat> heats, Map<String, TimelineState> states) {
    List<LapEvent> events = new ArrayList<>();
    // Track each participant's cumulative driving time across only the heats they ran so drivers
    // are plotted in parallel from t=0 rather than serially across sit-out heats.
    Map<String, Double> driverElapsedTime = new LinkedHashMap<>();
    for (Heat heat : heats) {
      List<DriverHeatData> drivers =
          heat.getDrivers() != null ? heat.getDrivers() : Collections.emptyList();
      for (int i = 0; i < drivers.size(); i++) {
        DriverHeatData dhd = drivers.get(i);
        if (isEmptyHeatDriver(dhd)) continue;
        String rpId = resolveParticipantSeriesId(dhd, states);
        if (rpId == null) continue;
        double t = driverElapsedTime.getOrDefault(rpId, 0.0);
        boolean addedReaction = false;
        for (DriverHeatData.LapData lap : dhd.getLaps()) {
          double lapTime = lap != null ? lap.getLapTime() : 0.0;
          if (lapTime <= 0) continue;
          if (!addedReaction) {
            if (dhd.getReactionTime() >= 0) {
              t += dhd.getReactionTime();
            }
            addedReaction = true;
          }
          t += lapTime;
          events.add(
              new LapEvent(t, i, rpId, lapTime, false, lap.getSegments(), lap.getDriverId()));
        }
        driverElapsedTime.put(rpId, t);
      }
    }
    return events;
  }

  private static RaceGraphData buildGraphResult(
      int heatIndex,
      int heatCount,
      RankingMethod rankingMethod,
      TiebreakerMethod tiebreakerMethod,
      Map<String, TimelineState> states,
      List<LapEvent> events,
      boolean heatMode) {
    events.sort(
        Comparator.comparingDouble((LapEvent e) -> e.sortTime).thenComparingInt(e -> e.laneOrder));

    StandingsComparator<TimelineState> comparator =
        new StandingsComparator<>(rankingMethod, tiebreakerMethod);

    for (TimelineState state : states.values()) {
      int startRank = state.initialRank > 0 ? state.initialRank : (heatMode ? state.lane : 1);
      state.rawRankHistory.add(new RawRankPoint(0.0, startRank, 0));
    }

    double maxLapTime = 0.0;
    double maxRankX = 0.0;
    double maxX = 0.0;

    for (int i = 0; i < events.size(); i++) {
      LapEvent ev = events.get(i);
      TimelineState state = states.get(ev.seriesId);
      if (state != null) {
        double pointX = ev.useLapNumberAsX ? (state.laps + 1) : ev.sortTime;
        state.recordLap(ev.sortTime, ev.lapTime, pointX, ev.segments, ev.driverId);

        if (ev.lapTime > maxLapTime) maxLapTime = ev.lapTime;
        if (pointX > maxX) maxX = pointX;
        if (ev.sortTime > maxRankX) maxRankX = ev.sortTime;
      }

      boolean isLastAtTimestamp =
          (i + 1 == events.size()) || Math.abs(events.get(i + 1).sortTime - ev.sortTime) > 1e-9;
      if (isLastAtTimestamp) {
        List<TimelineState> sorted = new ArrayList<>(states.values());
        sorted.sort(comparator);
        for (int r = 0; r < sorted.size(); r++) {
          TimelineState candidate = sorted.get(r);
          candidate.rawRankHistory.add(new RawRankPoint(ev.sortTime, r + 1, candidate.laps));
        }
      }
    }

    if (maxRankX <= 0) {
      maxRankX = 1.0;
    }
    for (TimelineState state : states.values()) {
      state.finalizeRankingPoints(maxRankX);
    }

    List<DriverSeries> seriesList = new ArrayList<>();
    for (TimelineState state : states.values()) {
      seriesList.add(
          new DriverSeries(
              state.seriesId,
              state.driverId,
              state.name,
              state.color,
              state.lane,
              true,
              state.lapTimePoints,
              state.rankingPoints,
              state.buildFinalLapBars()));
    }

    return new RaceGraphData(
        heatIndex,
        heatCount,
        rankingMethod.name(),
        maxX,
        maxLapTime,
        maxRankX,
        states.size(),
        seriesList);
  }

  private static boolean isEmptyHeatDriver(DriverHeatData dhd) {
    if (dhd == null) {
      return true;
    }
    if (dhd.getDriver() != null) {
      return dhd.getDriver().isEmptyParticipant();
    }
    return dhd.isEmptyParticipant();
  }

  private static String resolveParticipantSeriesId(
      DriverHeatData dhd, Map<String, TimelineState> states) {
    RaceParticipant rp = dhd.getDriver();
    if (rp != null && rp.getObjectId() != null) {
      String id = rp.getObjectId();
      if (states.containsKey(id)) return id;
    }
    if (rp != null && rp.getDriver() != null && rp.getDriver().getEntityId() != null) {
      String entityId = rp.getDriver().getEntityId();
      for (TimelineState state : states.values()) {
        if (entityId.equals(state.driverId)) {
          return state.seriesId;
        }
      }
    }
    String pId = dhd.getParticipantId();
    if (pId != null) {
      for (TimelineState state : states.values()) {
        if (pId.equals(state.driverId)) {
          return state.seriesId;
        }
      }
    }
    return null;
  }

  private static String resolveLaneColor(List<Lane> lanes, int laneIdx, int fallbackIdx) {
    if (lanes != null && laneIdx >= 0 && laneIdx < lanes.size()) {
      Lane lane = lanes.get(laneIdx);
      if (lane != null
          && lane.getBackground_color() != null
          && !lane.getBackground_color().trim().isEmpty()) {
        return lane.getBackground_color().trim();
      }
    }
    return PALETTE[fallbackIdx % PALETTE.length];
  }

  private static String resolveParticipantName(RaceParticipant rp, Driver drv, int index) {
    if (rp != null && rp.getTeam() != null && drv == null) {
      String teamName = rp.getTeam().getName();
      if (teamName != null && !teamName.trim().isEmpty()) {
        return teamName;
      }
    }
    return resolveDriverName(drv, index);
  }

  private static String resolveDriverName(Driver drv, int index) {
    if (drv != null) {
      String display = drv.getDisplayName();
      if (display != null && !display.trim().isEmpty()) {
        return display;
      }
      if (drv.getName() != null && !drv.getName().trim().isEmpty()) {
        return drv.getName();
      }
    }
    return "Driver " + (index + 1);
  }
}
