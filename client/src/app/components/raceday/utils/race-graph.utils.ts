import {
  RaceGraphData,
  RaceGraphPoint,
  RaceGraphSeries,
} from "@app/models/race-graph.model";

function buildMockPoints(vals: number[], byTime: boolean): RaceGraphPoint[] {
  let t = 0;
  return vals.map((y, idx) => {
    t += y;
    return {
      x: byTime ? Number(t.toFixed(2)) : idx + 1,
      y,
      lap_number: idx + 1,
    };
  });
}

function buildMockBars(vals: number[]) {
  const best = Math.min(...vals);
  let sum = 0;
  return vals.map((lapTime, idx) => {
    sum += lapTime;
    const seg1 = Number((lapTime * 0.36).toFixed(3));
    const seg2 = Number((lapTime - seg1).toFixed(3));
    return {
      lap_number: idx + 1,
      lap_time: lapTime,
      average_lap_time: Number((sum / (idx + 1)).toFixed(2)),
      is_best: lapTime === best,
      segments: [seg1, seg2],
    };
  });
}

function buildMockSeries(
  id: string,
  driverId: string,
  name: string,
  color: string,
  lane: number,
  lapTimes: number[],
  rankingPoints: RaceGraphPoint[],
  byTime: boolean,
): RaceGraphSeries {
  return {
    id,
    driver_id: driverId,
    name,
    color,
    lane,
    visible: true,
    lap_time_points: buildMockPoints(lapTimes, byTime),
    ranking_points: rankingPoints,
    lap_bars: buildMockBars(lapTimes),
  };
}

export function buildMockRaceGraphData(scope: "heat" | "race"): RaceGraphData {
  const byTime = scope === "race";
  const series: RaceGraphSeries[] = [
    buildMockSeries(
      "mock_1",
      "d1",
      "Alice",
      "#00e5ff",
      1,
      [4.85, 4.42, 4.31, 4.55, 4.28],
      [
        { x: 0, y: 1, lap_number: 0 },
        { x: 4.85, y: 1, lap_number: 1 },
        { x: 9.27, y: 2, lap_number: 2 },
        { x: 13.58, y: 1, lap_number: 3 },
        { x: 22.41, y: 1, lap_number: 5 },
      ],
      byTime,
    ),
    buildMockSeries(
      "mock_2",
      "d2",
      "Bob",
      "#d500f9",
      2,
      [5.1, 4.38, 4.44, 4.62, 4.51],
      [
        { x: 0, y: 2, lap_number: 0 },
        { x: 5.1, y: 2, lap_number: 1 },
        { x: 9.48, y: 1, lap_number: 2 },
        { x: 13.92, y: 2, lap_number: 3 },
        { x: 23.05, y: 2, lap_number: 5 },
      ],
      byTime,
    ),
  ];

  return {
    heat_index: scope === "heat" ? 0 : -1,
    heat_count: 4,
    scoring_method: "LAP_COUNT",
    max_x: scope === "race" ? 23.05 : 5,
    max_lap_time: 5.1,
    max_rank_x: 23.05,
    max_rank: 2,
    series,
  };
}

export function buildSvgPolylinePath(
  points: RaceGraphPoint[],
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  plotLeft: number,
  plotWidth: number,
  plotTop: number,
  plotHeight: number,
  invertY: boolean,
): string {
  if (!points || points.length === 0) return "";
  const xSpan = Math.max(1e-6, xMax - xMin);
  const ySpan = Math.max(1e-6, yMax - yMin);
  return points
    .map((pt, idx) => {
      const px = plotLeft + ((pt.x - xMin) / xSpan) * plotWidth;
      const ratio = (pt.y - yMin) / ySpan;
      const py = invertY
        ? plotTop + ratio * plotHeight
        : plotTop + (1 - ratio) * plotHeight;
      return `${idx === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
}
