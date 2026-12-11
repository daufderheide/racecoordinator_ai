package com.antigravity.handlers.dto;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertSame;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Season;
import com.antigravity.models.SeasonStandingItem;
import java.util.Collections;
import org.junit.Test;

public class LiveSeasonStandingsResponseTest {

  @Test
  public void testGettersAndNullStandingsDefault() {
    Season season = new Season("Winter Series", 0);
    LiveSeasonStandingsResponse empty = new LiveSeasonStandingsResponse(season, null);
    assertSame(season, empty.getSeason());
    assertTrue(empty.getStandings().isEmpty());

    SeasonStandingItem item =
        new SeasonStandingItem("d1", "Mario", 25.0, 25.0, 1, Collections.emptyList());
    LiveSeasonStandingsResponse populated =
        new LiveSeasonStandingsResponse(season, Collections.singletonList(item));
    assertSame(season, populated.getSeason());
    assertEquals(1, populated.getStandings().size());
    assertEquals("d1", populated.getStandings().get(0).getDriverId());
  }
}
