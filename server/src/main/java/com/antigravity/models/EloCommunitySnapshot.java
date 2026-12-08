package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.List;

/**
 * A club's ELO ratings as Race Coordinator AI shows them, sent to the community rankings website
 * (#1252). The website shows these numbers as they are: it never recalculates them.
 */
public class EloCommunitySnapshot {
  public static final int CURRENT_SCHEMA_VERSION = 1;

  @JsonProperty("schema_version")
  private final int schemaVersion = CURRENT_SCHEMA_VERSION;

  @JsonProperty("generated_at")
  private final long generatedAt;

  @JsonProperty("club")
  private final Club club;

  /** How many races count toward the ratings. */
  @JsonProperty("race_count")
  private final int raceCount;

  @JsonProperty("drivers")
  private final List<Driver> drivers;

  @JsonProperty("recent_races")
  private final List<RecentRace> recentRaces;

  public EloCommunitySnapshot(
      long generatedAt,
      Club club,
      int raceCount,
      List<Driver> drivers,
      List<RecentRace> recentRaces) {
    this.generatedAt = generatedAt;
    this.club = club;
    this.raceCount = raceCount;
    this.drivers = drivers != null ? drivers : new ArrayList<>();
    this.recentRaces = recentRaces != null ? recentRaces : new ArrayList<>();
  }

  public int getSchemaVersion() {
    return schemaVersion;
  }

  public long getGeneratedAt() {
    return generatedAt;
  }

  public Club getClub() {
    return club;
  }

  public int getRaceCount() {
    return raceCount;
  }

  public List<Driver> getDrivers() {
    return drivers;
  }

  public List<RecentRace> getRecentRaces() {
    return recentRaces;
  }

  /** The club, as it registered. */
  public static final class Club {
    @JsonProperty("name")
    private final String name;

    @JsonProperty("location")
    private final String location;

    @JsonProperty("track_name")
    private final String trackName;

    public Club(String name, String location, String trackName) {
      this.name = name != null ? name : "";
      this.location = location != null ? location : "";
      this.trackName = trackName != null ? trackName : "";
    }

    public String getName() {
      return name;
    }

    public String getLocation() {
      return location;
    }

    public String getTrackName() {
      return trackName;
    }
  }

  /** One driver's rating, by nickname, with the rating after each counted race. */
  public static final class Driver {
    @JsonProperty("key")
    private final String key;

    @JsonProperty("display")
    private final String display;

    @JsonProperty("position")
    private final int position;

    @JsonProperty("rating")
    private final double rating;

    @JsonProperty("change")
    private final double change;

    @JsonProperty("races")
    private final int races;

    @JsonProperty("wins")
    private final int wins;

    @JsonProperty("podiums")
    private final int podiums;

    @JsonProperty("provisional")
    private final boolean provisional;

    @JsonProperty("last_raced")
    private final long lastRaced;

    /** [timestamp, rating] after each counted race, oldest first. */
    @JsonProperty("history")
    private final List<double[]> history;

    /**
     * Every global driver id of this person (#1328), so the website can find the driver's laps in
     * the synced race files. Left out for a driver without a global id.
     */
    @JsonProperty("uids")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private final List<String> uids;

    public Driver(
        String key,
        String display,
        int position,
        double rating,
        double change,
        int races,
        int wins,
        int podiums,
        boolean provisional,
        long lastRaced,
        List<double[]> history) {
      this(
          key,
          display,
          position,
          rating,
          change,
          races,
          wins,
          podiums,
          provisional,
          lastRaced,
          history,
          null);
    }

    public Driver(
        String key,
        String display,
        int position,
        double rating,
        double change,
        int races,
        int wins,
        int podiums,
        boolean provisional,
        long lastRaced,
        List<double[]> history,
        List<String> uids) {
      this.key = key;
      this.display = display;
      this.position = position;
      this.rating = rating;
      this.change = change;
      this.races = races;
      this.wins = wins;
      this.podiums = podiums;
      this.provisional = provisional;
      this.lastRaced = lastRaced;
      this.history = history != null ? history : new ArrayList<>();
      this.uids = uids != null ? uids : new ArrayList<>();
    }

    public String getKey() {
      return key;
    }

    public String getDisplay() {
      return display;
    }

    public int getPosition() {
      return position;
    }

    public double getRating() {
      return rating;
    }

    public double getChange() {
      return change;
    }

    public int getRaces() {
      return races;
    }

    public int getWins() {
      return wins;
    }

    public int getPodiums() {
      return podiums;
    }

    public boolean isProvisional() {
      return provisional;
    }

    public long getLastRaced() {
      return lastRaced;
    }

    public List<double[]> getHistory() {
      return history;
    }

    public List<String> getUids() {
      return uids;
    }
  }

  /** A counted race, with its podium by nickname. */
  public static final class RecentRace {
    @JsonProperty("name")
    private final String name;

    @JsonProperty("track")
    private final String track;

    @JsonProperty("date")
    private final long date;

    @JsonProperty("drivers")
    private final int drivers;

    @JsonProperty("podium")
    private final List<String> podium;

    public RecentRace(String name, String track, long date, int drivers, List<String> podium) {
      this.name = name != null ? name : "";
      this.track = track != null ? track : "";
      this.date = date;
      this.drivers = drivers;
      this.podium = podium != null ? podium : new ArrayList<>();
    }

    public String getName() {
      return name;
    }

    public String getTrack() {
      return track;
    }

    public long getDate() {
      return date;
    }

    public int getDrivers() {
      return drivers;
    }

    public List<String> getPodium() {
      return podium;
    }
  }
}
