import { Page } from "@playwright/test";
import { Settings } from "@app/models/settings";
import { RaceFlag, RaceState } from "@app/proto/antigravity";
import driverResultsLayoutJson from "@app/testing/data/defaults/driver_results_ui_layout.json";
import eloRankingsLayoutJson from "@app/testing/data/defaults/elo_rankings_ui_layout.json";
import heatResultsLayoutJson from "@app/testing/data/defaults/heat_results_ui_layout.json";
import predictionResultsLayoutJson from "@app/testing/data/defaults/prediction_results_ui_layout.json";
import raceResultsLayoutJson from "@app/testing/data/defaults/race_results_ui_layout.json";
import seasonResultsLayoutJson from "@app/testing/data/defaults/season_results_ui_layout.json";

const MOCK_TIMESTAMP = 1700003600000;

interface MockDriverSpec {
  id: string;
  name: string;
  nickname: string;
  lane: number;
  laps: number[];
  rank: number;
  totalTime: number;
  gapLeader: number;
  gapPosition: number;
  color: string;
}

const DRIVER_SPECS: MockDriverSpec[] = [
  {
    id: "d1",
    name: "Alice",
    nickname: "The Ace",
    lane: 0,
    laps: [3.412, 3.31, 3.245, 3.388, 3.29],
    rank: 1,
    totalTime: 16.645,
    gapLeader: 0,
    gapPosition: 0,
    color: "#ef4444",
  },
  {
    id: "d2",
    name: "Bob",
    nickname: "Drift King",
    lane: 1,
    laps: [3.51, 3.42, 3.35, 3.49, 3.44],
    rank: 2,
    totalTime: 17.21,
    gapLeader: 0.565,
    gapPosition: 0.565,
    color: "#38bdf8",
  },
  {
    id: "d3",
    name: "Charlie",
    nickname: "Turbo",
    lane: 2,
    laps: [3.62, 3.55, 3.48, 3.601, 3.52],
    rank: 3,
    totalTime: 17.771,
    gapLeader: 1.126,
    gapPosition: 0.561,
    color: "#22c55e",
  },
  {
    id: "d4",
    name: "Dave",
    nickname: "Cruiser",
    lane: 3,
    laps: [3.74, 3.69, 3.61, 3.72, 3.65],
    rank: 4,
    totalTime: 18.41,
    gapLeader: 1.765,
    gapPosition: 0.639,
    color: "#eab308",
  },
];

/** Builds the factory CustomUI list including the 6 default results/data windows. */
export function buildResultsCustomUIs(): any[] {
  const s = new Settings();
  const baseCols = {
    columnsJson: JSON.stringify(Settings.DEFAULT_COLUMNS),
    columnLayoutsJson: JSON.stringify(s.columnLayouts),
    columnVisibilityJson: JSON.stringify(s.columnVisibility),
    columnWidthsJson: JSON.stringify(s.columnWidths),
    columnAnchorsJson: JSON.stringify(s.columnAnchors),
  };

  return [
    {
      entity_id: "default_ui_layout_rc_ai",
      name: "RC AI",
      is_default: true,
      layoutJson: JSON.stringify(Settings.DEFAULT_LAYOUT),
      ...baseCols,
    },
    {
      entity_id: "heat_results_ui_layout_rc_ai",
      name: "RC AI (Heat Results)",
      is_default: true,
      layoutJson: JSON.stringify(heatResultsLayoutJson),
      ...baseCols,
    },
    {
      entity_id: "race_results_ui_layout_rc_ai",
      name: "RC AI (Race Results)",
      is_default: true,
      layoutJson: JSON.stringify(raceResultsLayoutJson),
      ...baseCols,
    },
    {
      entity_id: "season_results_ui_layout_rc_ai",
      name: "RC AI (Season Results)",
      is_default: true,
      layoutJson: JSON.stringify(seasonResultsLayoutJson),
      ...baseCols,
    },
    {
      entity_id: "prediction_results_ui_layout_rc_ai",
      name: "RC AI (Predictions & Odds)",
      is_default: true,
      layoutJson: JSON.stringify(predictionResultsLayoutJson),
      ...baseCols,
    },
    {
      entity_id: "elo_rankings_ui_layout_rc_ai",
      name: "RC AI (ELO Rankings)",
      is_default: true,
      layoutJson: JSON.stringify(eloRankingsLayoutJson),
      ...baseCols,
    },
    {
      entity_id: "driver_results_ui_layout_rc_ai",
      name: "RC AI (Driver Results)",
      is_default: true,
      layoutJson: JSON.stringify(driverResultsLayoutJson),
      ...baseCols,
    },
  ];
}

function buildDriverHeatEntry(spec: MockDriverSpec, participant: any): any {
  const sum = spec.laps.reduce((a, b) => a + b, 0);
  const avg = Number((sum / spec.laps.length).toFixed(3));
  const best = Math.min(...spec.laps);
  const sorted = [...spec.laps].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return {
    objectId: `hd-${spec.lane + 1}`,
    driverId: spec.id,
    driver: participant,
    gapLeader: spec.gapLeader,
    gapPosition: spec.gapPosition,
    laps: spec.laps.map((t) => ({
      lapTime: t,
      driverId: spec.id,
      segments: [Number((t * 0.36).toFixed(3)), Number((t * 0.64).toFixed(3))],
      countTowardsRecords: true,
    })),
    averageLapTime: avg,
    medianLapTime: median,
    bestLapTime: best,
    reactionTime: Number((0.052 + spec.lane * 0.014).toFixed(3)),
    consistencyScore: Number((96.4 - spec.lane * 2.1).toFixed(1)),
    standardDeviation: Number((0.075 + spec.lane * 0.015).toFixed(3)),
    averageTop_5: avg,
  };
}

/** Builds deterministic multi-heat RaceData with laps, segments, standings, and track records. */
export function buildRichResultsRaceData(): any {
  const lanes = [
    {
      objectId: "l1",
      length: 12.5,
      backgroundColor: "#7f1d1d",
      foregroundColor: "#ffffff",
    },
    {
      objectId: "l2",
      length: 12.5,
      backgroundColor: "#1e3a8a",
      foregroundColor: "#ffffff",
    },
    {
      objectId: "l3",
      length: 12.5,
      backgroundColor: "#14532d",
      foregroundColor: "#ffffff",
    },
    {
      objectId: "l4",
      length: 12.5,
      backgroundColor: "#713f12",
      foregroundColor: "#ffffff",
    },
  ];

  const participants = DRIVER_SPECS.map((spec) => {
    const sum = spec.laps.reduce((a, b) => a + b, 0);
    const avg = Number((sum / spec.laps.length).toFixed(3));
    return {
      objectId: `rp-${spec.id}`,
      rank: spec.rank,
      totalLaps: spec.laps.length,
      totalTime: spec.totalTime,
      bestLapTime: Math.min(...spec.laps),
      averageLapTime: avg,
      medianLapTime: avg,
      gapLeader: spec.gapLeader,
      gapPosition: spec.gapPosition,
      seed: spec.rank,
      driver: {
        model: { entityId: spec.id },
        name: spec.name,
        nickname: spec.nickname,
      },
    };
  });

  const heat1Drivers = DRIVER_SPECS.map((s, i) =>
    buildDriverHeatEntry(s, participants[i]),
  );
  const heat1 = {
    objectId: "h1",
    heatNumber: 1,
    started: true,
    standings: heat1Drivers.map((d) => d.objectId),
    heatDrivers: heat1Drivers,
  };
  const heat2Drivers = DRIVER_SPECS.map((s, i) => ({
    objectId: `hd-2-${i + 1}`,
    driverId: s.id,
    driver: participants[(i + 1) % participants.length],
    laps: [],
  }));
  const heat2 = {
    objectId: "h2",
    heatNumber: 2,
    started: false,
    standings: heat2Drivers.map((d) => d.objectId),
    heatDrivers: heat2Drivers,
  };

  const recordData = {
    overall: {
      fastestLap: {
        value: 3.245,
        holderName: "Alice",
        holderNickname: "The Ace",
        date: MOCK_TIMESTAMP,
        heatNumber: 1,
      },
      highestScore: {
        value: 18,
        holderName: "Alice",
        holderNickname: "The Ace",
        date: MOCK_TIMESTAMP,
        heatNumber: 1,
      },
      laneFastestLap: DRIVER_SPECS.map((s) => ({
        value: Math.min(...s.laps),
        holderName: s.name,
        holderNickname: s.nickname,
        date: MOCK_TIMESTAMP,
        heatNumber: 1,
      })),
      laneHighestScore: DRIVER_SPECS.map((s, idx) => ({
        value: 18 - idx,
        holderName: s.name,
        holderNickname: s.nickname,
        date: MOCK_TIMESTAMP,
        heatNumber: 1,
      })),
    },
    current: {
      fastestLap: {
        value: 3.245,
        holderName: "Alice",
        holderNickname: "The Ace",
        date: MOCK_TIMESTAMP,
        heatNumber: 1,
      },
      highestScore: {
        value: 5,
        holderName: "Alice",
        holderNickname: "The Ace",
        date: MOCK_TIMESTAMP,
        heatNumber: 1,
      },
    },
  };

  return {
    raceTime: { time: 45.2 },
    raceState: RaceState.HEAT_OVER,
    flag: RaceFlag.CHECKERED,
    recordData,
    race: {
      race: {
        model: { entityId: "r_official1" },
        name: "Grand Prix Championship",
        seasonId: "s_active",
        seasonName: "2026 Pro GT Championship",
        isDemo: false,
        track: { model: { entityId: "t1" }, name: "Cyberpunk Circuit", lanes },
      },
      drivers: participants,
      heats: [heat1, heat2],
      currentHeat: heat1,
      state: RaceState.HEAT_OVER,
      flag: RaceFlag.CHECKERED,
      recordData,
    },
  };
}

function buildGraphSeries(): any {
  const series = DRIVER_SPECS.map((s, idx) => {
    let elapsed = 0;
    let avgSum = 0;
    const best = Math.min(...s.laps);
    return {
      id: `series-${s.id}`,
      driver_id: s.id,
      name: s.name,
      color: s.color,
      lane: idx + 1,
      visible: true,
      lap_time_points: s.laps.map((t, lapIdx) => {
        elapsed += t;
        return { x: Number(elapsed.toFixed(2)), y: t, lap_number: lapIdx + 1 };
      }),
      ranking_points: s.laps.map((_, lapIdx) => ({
        x: lapIdx + 1,
        y: s.rank,
        lap_number: lapIdx + 1,
      })),
      lap_bars: s.laps.map((t, lapIdx) => {
        avgSum += t;
        const seg1 = Number((t * 0.36).toFixed(3));
        return {
          lap_number: lapIdx + 1,
          lap_time: t,
          average_lap_time: Number((avgSum / (lapIdx + 1)).toFixed(3)),
          is_best: t === best,
          segments: [seg1, Number((t - seg1).toFixed(3))],
        };
      }),
    };
  });
  return {
    heat_index: 0,
    heat_count: 2,
    scoring_method: "LAP_COUNT",
    max_x: 19,
    max_lap_time: 4.0,
    max_rank_x: 5,
    max_rank: 4,
    series,
  };
}

function buildPredictionPayload(): any {
  const projected_standings = DRIVER_SPECS.map((s) => {
    const avg = s.laps.reduce((a, b) => a + b, 0) / s.laps.length;
    return {
      driver_id: s.id,
      driver_name: s.name,
      projected_rank: s.rank,
      projected_laps: 25 - s.rank,
      projected_time_seconds: Number((avg * (25 - s.rank)).toFixed(2)),
      win_probability: [0.68, 0.22, 0.08, 0.02][s.lane],
      podium_probability: [0.97, 0.89, 0.72, 0.42][s.lane],
      prior_median_lap_time: Number(avg.toFixed(3)),
      prior_std_dev: 0.09,
      historical_laps: 140 - s.lane * 20,
      simulated_wins: [680, 220, 80, 20][s.lane],
      total_simulations: 1000,
    };
  });
  const snap = {
    heat_index: 1,
    completed_laps: 20,
    win_probabilities: { d1: 0.68, d2: 0.22, d3: 0.08, d4: 0.02 },
    podium_probabilities: { d1: 0.97, d2: 0.89, d3: 0.72, d4: 0.42 },
    projected_standings,
    heat_forecasts: [],
  };
  return {
    _id: "pred_1",
    race_id: "r_official1",
    timestamp: MOCK_TIMESTAMP,
    pre_race: snap,
    realtime_snapshots: [snap],
  };
}

function buildEloLivePayload(): any {
  const ratings = [1612.4, 1558.7, 1502.3, 1448.1];
  const deltas = [18.4, 6.2, -9.8, -14.8];
  const rankings = DRIVER_SPECS.map((s, i) => ({
    kind: "driver",
    id: s.id,
    name: s.name,
    pre_race_position: i + 1,
    live_position: i + 1,
    pre_race_rating: Number((ratings[i] - deltas[i]).toFixed(1)),
    live_rating: ratings[i],
    live_delta: deltas[i],
    races: 10 - i,
    wins: Math.max(0, 4 - i),
    last_change: deltas[i],
    last_raced: MOCK_TIMESTAMP,
    provisional: false,
    in_current_race: true,
    group: 0,
    race_rank: s.rank,
    race_status: "RACING",
    heats_raced: 1,
    total_heats: 2,
    max_gain: 26.5,
    max_loss: -21.5,
    expected_rank: i + 1,
    matchups: [],
    history: [
      {
        timestamp: MOCK_TIMESTAMP - 172800000,
        race_id: "r_prev1",
        race_name: "Race 1",
        rating: ratings[i] - 30,
      },
      {
        timestamp: MOCK_TIMESTAMP - 86400000,
        race_id: "r_prev2",
        race_name: "Race 2",
        rating: ratings[i] - deltas[i],
      },
      {
        timestamp: MOCK_TIMESTAMP,
        race_id: "r_official1",
        race_name: "Grand Prix Championship",
        rating: ratings[i],
        is_live: true,
      },
    ],
  }));
  return {
    active_race: true,
    race_id: "r_official1",
    race_name: "Grand Prix Championship",
    race_state: "HEAT_OVER",
    is_demo: false,
    counts_for_rankings: true,
    has_started: true,
    k_factor: 32,
    start_rating: 1500,
    provisional_races: 5,
    provisional_multiplier: 2,
    rankings,
  };
}

function buildLiveSeasonStandingsPayload(): any {
  const standings = [
    {
      position: 1,
      driver_id: "d1",
      driver_name: "Alice",
      net_points: 62,
      gross_points: 62,
      dropped_points: 0,
      races_run: 2,
      wins: 1,
      podiums: 2,
    },
    {
      position: 2,
      driver_id: "d2",
      driver_name: "Bob",
      net_points: 53,
      gross_points: 53,
      dropped_points: 0,
      races_run: 2,
      wins: 1,
      podiums: 2,
    },
    {
      position: 3,
      driver_id: "d3",
      driver_name: "Charlie",
      net_points: 43,
      gross_points: 43,
      dropped_points: 0,
      races_run: 2,
      wins: 0,
      podiums: 2,
    },
    {
      position: 4,
      driver_id: "d4",
      driver_name: "Dave",
      net_points: 30,
      gross_points: 30,
      dropped_points: 0,
      races_run: 2,
      wins: 0,
      podiums: 0,
    },
  ];
  return {
    season: {
      entity_id: "s_active",
      name: "2026 Pro GT Championship",
      drops: 1,
      races: [
        {
          race_id: "r_demo1",
          race_name: "Grand Prix Practice (Demo)",
          timestamp: 1700000000000,
          is_demo: true,
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Alice",
              overall_rank: 1,
              overall_points: 25,
              heat_points: 10,
              total_points: 35,
            },
            {
              driver_id: "d2",
              driver_name: "Bob",
              overall_rank: 2,
              overall_points: 18,
              heat_points: 8,
              total_points: 26,
            },
            {
              driver_id: "d3",
              driver_name: "Charlie",
              overall_rank: 3,
              overall_points: 15,
              heat_points: 6,
              total_points: 21,
            },
            {
              driver_id: "d4",
              driver_name: "Dave",
              overall_rank: 4,
              overall_points: 12,
              heat_points: 4,
              total_points: 16,
            },
          ],
        },
        {
          race_id: "r_official1",
          race_name: "Daytona 500 Championship",
          timestamp: 1700003600000,
          is_demo: false,
          driver_results: [
            {
              driver_id: "d2",
              driver_name: "Bob",
              overall_rank: 1,
              overall_points: 25,
              heat_points: 12,
              total_points: 37,
            },
            {
              driver_id: "d1",
              driver_name: "Alice",
              overall_rank: 2,
              overall_points: 18,
              heat_points: 9,
              total_points: 27,
            },
            {
              driver_id: "d3",
              driver_name: "Charlie",
              overall_rank: 3,
              overall_points: 15,
              heat_points: 7,
              total_points: 22,
            },
            {
              driver_id: "d4",
              driver_name: "Dave",
              overall_rank: 4,
              overall_points: 10,
              heat_points: 4,
              total_points: 14,
            },
          ],
        },
      ],
    },
    standings,
  };
}

/** Registers HTTP route mocks needed by the 6 default results/data windows. */
export async function setupResultsHttpMocks(page: Page): Promise<void> {
  const jsonOk = (body: any) => ({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

  await page.route("**/api/races/current/graph-data*", (r) =>
    r.fulfill(jsonOk(buildGraphSeries())),
  );
  await page.route("**/api/predictions/races/*", (r) =>
    r.fulfill(jsonOk(buildPredictionPayload())),
  );
  await page.route("**/api/predictions/evaluations/*", (r) =>
    r.fulfill(
      jsonOk({
        race_id: "r_official1",
        evaluated_at: MOCK_TIMESTAMP,
        brier_score: 0.11,
        rank_mae: 0.5,
        lap_projection_mae: 0.4,
        driver_evaluations: [],
      }),
    ),
  );
  await page.route("**/api/history/drivers/ratings/live*", (r) =>
    r.fulfill(jsonOk(buildEloLivePayload())),
  );
  await page.route("**/api/seasons/*/live-standings*", (r) =>
    r.fulfill(jsonOk(buildLiveSeasonStandingsPayload())),
  );
  await page.route("**/api/history/drivers/*/stats*", (r) =>
    r.fulfill(
      jsonOk({
        driver_id: "d1",
        race_id: "r_official1",
        best_lap_time: 3.245,
        best_lap_count: 18.0,
        lane_best_lap_times: [3.245, 3.312, 3.289, 3.344],
        lane_best_lap_counts: [18.0, 17.0, 17.5, 16.5],
      }),
    ),
  );
}
