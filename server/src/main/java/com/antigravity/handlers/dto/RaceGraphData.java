package com.antigravity.handlers.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.List;

/** Server-computed graph payload for Heat Results, Race Results, and Driver Lap Charts. */
public class RaceGraphData {

  public static class GraphPoint {
    @JsonProperty("x")
    private final double x;

    @JsonProperty("y")
    private final double y;

    @JsonProperty("lap_number")
    private final int lapNumber;

    public GraphPoint(double x, double y, int lapNumber) {
      this.x = x;
      this.y = y;
      this.lapNumber = lapNumber;
    }

    public double getX() {
      return x;
    }

    public double getY() {
      return y;
    }

    @JsonProperty("lap_number")
    public int getLapNumber() {
      return lapNumber;
    }
  }

  public static class LapBarPoint {
    @JsonProperty("lap_number")
    private final int lapNumber;

    @JsonProperty("lap_time")
    private final double lapTime;

    @JsonProperty("average_lap_time")
    private final double averageLapTime;

    @JsonProperty("is_best")
    private final boolean best;

    @JsonProperty("segments")
    private final List<Double> segments;

    @JsonProperty("driver_id")
    private final String driverId;

    public LapBarPoint(int lapNumber, double lapTime, double averageLapTime, boolean best) {
      this(lapNumber, lapTime, averageLapTime, best, null, "");
    }

    public LapBarPoint(
        int lapNumber, double lapTime, double averageLapTime, boolean best, List<Double> segments) {
      this(lapNumber, lapTime, averageLapTime, best, segments, "");
    }

    public LapBarPoint(
        int lapNumber,
        double lapTime,
        double averageLapTime,
        boolean best,
        List<Double> segments,
        String driverId) {
      this.lapNumber = lapNumber;
      this.lapTime = lapTime;
      this.averageLapTime = averageLapTime;
      this.best = best;
      this.segments = segments != null ? new ArrayList<>(segments) : new ArrayList<>();
      this.driverId = driverId != null ? driverId : "";
    }

    @JsonProperty("lap_number")
    public int getLapNumber() {
      return lapNumber;
    }

    @JsonProperty("lap_time")
    public double getLapTime() {
      return lapTime;
    }

    @JsonProperty("average_lap_time")
    public double getAverageLapTime() {
      return averageLapTime;
    }

    @JsonProperty("is_best")
    public boolean isBest() {
      return best;
    }

    @JsonProperty("segments")
    public List<Double> getSegments() {
      return segments;
    }

    @JsonProperty("driver_id")
    public String getDriverId() {
      return driverId;
    }
  }

  public static class DriverSeries {
    @JsonProperty("id")
    private final String id;

    @JsonProperty("driver_id")
    private final String driverId;

    @JsonProperty("name")
    private final String name;

    @JsonProperty("color")
    private final String color;

    @JsonProperty("lane")
    private final int lane;

    @JsonProperty("visible")
    private final boolean visible;

    @JsonProperty("lap_time_points")
    private final List<GraphPoint> lapTimePoints;

    @JsonProperty("ranking_points")
    private final List<GraphPoint> rankingPoints;

    @JsonProperty("lap_bars")
    private final List<LapBarPoint> lapBars;

    public DriverSeries(
        String id,
        String driverId,
        String name,
        String color,
        int lane,
        boolean visible,
        List<GraphPoint> lapTimePoints,
        List<GraphPoint> rankingPoints,
        List<LapBarPoint> lapBars) {
      this.id = id;
      this.driverId = driverId;
      this.name = name;
      this.color = color;
      this.lane = lane;
      this.visible = visible;
      this.lapTimePoints = lapTimePoints != null ? lapTimePoints : new ArrayList<>();
      this.rankingPoints = rankingPoints != null ? rankingPoints : new ArrayList<>();
      this.lapBars = lapBars != null ? lapBars : new ArrayList<>();
    }

    public String getId() {
      return id;
    }

    @JsonProperty("driver_id")
    public String getDriverId() {
      return driverId;
    }

    public String getName() {
      return name;
    }

    public String getColor() {
      return color;
    }

    public int getLane() {
      return lane;
    }

    public boolean isVisible() {
      return visible;
    }

    @JsonProperty("lap_time_points")
    public List<GraphPoint> getLapTimePoints() {
      return lapTimePoints;
    }

    @JsonProperty("ranking_points")
    public List<GraphPoint> getRankingPoints() {
      return rankingPoints;
    }

    @JsonProperty("lap_bars")
    public List<LapBarPoint> getLapBars() {
      return lapBars;
    }
  }

  @JsonProperty("heat_index")
  private final int heatIndex;

  @JsonProperty("heat_count")
  private final int heatCount;

  @JsonProperty("scoring_method")
  private final String scoringMethod;

  @JsonProperty("max_x")
  private final double maxX;

  @JsonProperty("max_lap_time")
  private final double maxLapTime;

  @JsonProperty("max_rank_x")
  private final double maxRankX;

  @JsonProperty("max_rank")
  private final int maxRank;

  @JsonProperty("series")
  private final List<DriverSeries> series;

  public RaceGraphData(
      int heatIndex,
      int heatCount,
      String scoringMethod,
      double maxX,
      double maxLapTime,
      double maxRankX,
      int maxRank,
      List<DriverSeries> series) {
    this.heatIndex = heatIndex;
    this.heatCount = heatCount;
    this.scoringMethod = scoringMethod;
    this.maxX = maxX;
    this.maxLapTime = maxLapTime;
    this.maxRankX = maxRankX;
    this.maxRank = maxRank;
    this.series = series != null ? series : new ArrayList<>();
  }

  @JsonProperty("heat_index")
  public int getHeatIndex() {
    return heatIndex;
  }

  @JsonProperty("heat_count")
  public int getHeatCount() {
    return heatCount;
  }

  @JsonProperty("scoring_method")
  public String getScoringMethod() {
    return scoringMethod;
  }

  @JsonProperty("max_x")
  public double getMaxX() {
    return maxX;
  }

  @JsonProperty("max_lap_time")
  public double getMaxLapTime() {
    return maxLapTime;
  }

  @JsonProperty("max_rank_x")
  public double getMaxRankX() {
    return maxRankX;
  }

  @JsonProperty("max_rank")
  public int getMaxRank() {
    return maxRank;
  }

  public List<DriverSeries> getSeries() {
    return series;
  }
}
