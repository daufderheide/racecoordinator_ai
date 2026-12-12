package com.antigravity.handlers.dto;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import com.antigravity.handlers.dto.RaceGraphData.DriverSeries;
import com.antigravity.handlers.dto.RaceGraphData.GraphPoint;
import com.antigravity.handlers.dto.RaceGraphData.LapBarPoint;
import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;

public class RaceGraphDataTest {

  @Test
  public void testNestedDtosAndNullDefaults() {
    GraphPoint pt = new GraphPoint(10.5, 4.25, 2);
    assertEquals(10.5, pt.getX(), 0.0001);
    assertEquals(4.25, pt.getY(), 0.0001);
    assertEquals(2, pt.getLapNumber());

    LapBarPoint bar = new LapBarPoint(1, 3.8, 4.0, true);
    assertEquals(1, bar.getLapNumber());
    assertEquals(3.8, bar.getLapTime(), 0.0001);
    assertEquals(4.0, bar.getAverageLapTime(), 0.0001);
    assertTrue(bar.isBest());
    assertTrue(bar.getSegments().isEmpty());

    LapBarPoint segmentedBar = new LapBarPoint(2, 4.2, 4.0, false, Arrays.asList(1.5, 2.7), "d2");
    assertEquals(Arrays.asList(1.5, 2.7), segmentedBar.getSegments());
    assertEquals("d2", segmentedBar.getDriverId());

    DriverSeries emptySeries =
        new DriverSeries("s0", "d0", "Luigi", "#00ff00", 0, false, null, null, null);
    assertTrue(emptySeries.getLapTimePoints().isEmpty());
    assertTrue(emptySeries.getRankingPoints().isEmpty());
    assertTrue(emptySeries.getLapBars().isEmpty());

    DriverSeries series =
        new DriverSeries(
            "s1",
            "d1",
            "Mario",
            "#ff0000",
            1,
            true,
            Collections.singletonList(pt),
            Collections.singletonList(pt),
            Collections.singletonList(bar));
    assertEquals("s1", series.getId());
    assertEquals("d1", series.getDriverId());
    assertEquals("Mario", series.getName());
    assertEquals("#ff0000", series.getColor());
    assertEquals(1, series.getLane());
    assertTrue(series.isVisible());
    assertEquals(1, series.getLapTimePoints().size());
    assertEquals(1, series.getRankingPoints().size());
    assertEquals(1, series.getLapBars().size());

    RaceGraphData nullData = new RaceGraphData(0, 1, "LAP_COUNT", 0.0, 0.0, 0.0, 0, null);
    assertTrue(nullData.getSeries().isEmpty());

    RaceGraphData data =
        new RaceGraphData(
            1, 4, "FASTEST_LAP", 12.5, 5.1, 15.0, 4, Collections.singletonList(series));
    assertEquals(1, data.getHeatIndex());
    assertEquals(4, data.getHeatCount());
    assertEquals("FASTEST_LAP", data.getScoringMethod());
    assertEquals(12.5, data.getMaxX(), 0.0001);
    assertEquals(5.1, data.getMaxLapTime(), 0.0001);
    assertEquals(15.0, data.getMaxRankX(), 0.0001);
    assertEquals(4, data.getMaxRank());
    assertEquals(1, data.getSeries().size());
  }
}
