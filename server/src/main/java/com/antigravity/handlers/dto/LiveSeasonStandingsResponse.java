package com.antigravity.handlers.dto;

import com.antigravity.models.Season;
import com.antigravity.models.SeasonStandingItem;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.List;

/** Server-computed live season standings payload including any active in-progress race/event. */
public class LiveSeasonStandingsResponse {

  @JsonProperty("season")
  private final Season season;

  @JsonProperty("standings")
  private final List<SeasonStandingItem> standings;

  public LiveSeasonStandingsResponse(Season season, List<SeasonStandingItem> standings) {
    this.season = season;
    this.standings = standings != null ? standings : new ArrayList<>();
  }

  public Season getSeason() {
    return season;
  }

  public List<SeasonStandingItem> getStandings() {
    return standings;
  }
}
