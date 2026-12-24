import { TranslationService } from "@app/services/translation.service";

import { RaceEditorSummaryHelper } from "./race-editor-summary.helper";

describe("RaceEditorSummaryHelper", () => {
  /** Translations that show the key and its values, so the tests read what is put together. */
  const ts = {
    translate: (key: string, params?: Record<string, unknown>) =>
      params ? `${key}(${Object.values(params).join(",")})` : key,
  } as unknown as TranslationService;

  const ctx = {
    trackName: "The Heights",
    layoutName: "Race Day (RC2)",
    heatCount: 4,
    hasDigitalFuel: false,
  };

  const race = () => ({
    min_lap_time: 3,
    drift_time: 0.5,
    heat_rotation_type: "FriendlyRoundRobin",
    auto_start_time: 60,
    auto_advance_time: 0,
    start_time: 5,
    restart_time: 4,
    group_options: { enabled: false, max_groups: 2 },
    crash_and_learn_options: { enabled: true, max_crashes: 3 },
    team_options: { heat_lap_limit: 25, overall_lap_limit: 0 },
    heat_scoring: {
      heat_ranking: "LAP_COUNT",
      finish_method: "Lap",
      finish_value: 25,
    },
    overall_scoring: { ranking_method: "TOTAL_TIME" },
    season_scoring: {
      position_points: [25, 18, 15, 12, 10, 8],
      heat_position_points: [3, 2, 1],
    },
    fuel_options: { enabled: true, usage_type: "QUADRATIC", capacity: 100 },
    digital_fuel_options: { enabled: false, capacity: 100 },
    tech_flag_options: {
      enabled: true,
      lap_ahead_enabled: true,
      best_lap_enabled: false,
      top_group_enabled: true,
      big_gap_enabled: true,
      pace_history_enabled: true,
    },
  });

  it("gives empty lines without a race", () => {
    const s = RaceEditorSummaryHelper.build(null, ctx, ts);
    expect(s.general).toBe("");
    expect(s.techFlags).toBe("");
  });

  it("puts the track, layout and lap filters in General", () => {
    const s = RaceEditorSummaryHelper.build(race(), ctx, ts);
    expect(s.general).toBe(
      "The Heights · Race Day (RC2) · RE_SUM_MIN_LAP(3) · RE_SUM_DRIFT(0.5)",
    );
  });

  it("leaves out the auto times that are off", () => {
    const s = RaceEditorSummaryHelper.build(race(), ctx, ts);
    expect(s.heats).toBe(
      "RE_ROTATION_FRIENDLY_ROUND_ROBIN · RE_SUM_HEATS(4) · RE_SUM_AUTO_START(60)",
    );
  });

  it("shows infinite heats in the heats summary when infinite_times_through is on", () => {
    const r: any = race();
    r.infinite_times_through = true;
    const s = RaceEditorSummaryHelper.build(r, ctx, ts);
    expect(s.heats).toBe(
      "RE_ROTATION_FRIENDLY_ROUND_ROBIN · RE_SUM_INFINITE_HEATS · RE_SUM_AUTO_START(60)",
    );
  });

  it("says why an optional feature is off", () => {
    const s = RaceEditorSummaryHelper.build(race(), ctx, ts);
    expect(s.groups).toBe("RE_SUM_OFF · RE_SUM_GROUPS_OFF");
    expect(s.crashAndLearn).toBe("RE_SUM_MAX_CRASHES(3)");
    expect(s.digitalFuel).toBe("RE_SUM_OFF · RE_SUM_FUEL_ANALOG_TRACK");
  });

  it("counts the tech flag checks that are on", () => {
    const s = RaceEditorSummaryHelper.build(race(), ctx, ts);
    expect(s.techFlags).toBe("RE_SUM_FLAGS_ON(4)");
  });

  it("shows only the team limits that are set", () => {
    const r = race();
    expect(RaceEditorSummaryHelper.build(r, ctx, ts).teams).toBe(
      "RE_SUM_HEAT_LIMIT(25)",
    );
    r.team_options.heat_lap_limit = 0;
    expect(RaceEditorSummaryHelper.build(r, ctx, ts).teams).toBe(
      "RE_SUM_NO_LIMITS",
    );
  });

  it("names the heat and overall ranking", () => {
    const s = RaceEditorSummaryHelper.build(race(), ctx, ts);
    expect(s.scoring).toBe(
      "RE_SUM_HEAT(RE_LAP_COUNT · RE_SUM_FINISH_LAPS(25)) · RE_SUM_OVERALL(DR_HEADER_TOTAL)",
    );
    expect(s.startMethod).toBe("RE_SUM_START(5) · RE_SUM_RESTART(4)");
  });

  it("shortens long points lists", () => {
    const s = RaceEditorSummaryHelper.build(race(), ctx, ts);
    expect(s.seasonPoints).toBe(
      "RE_SUM_OVERALL_POINTS(25-18-15-12-10…) · RE_SUM_HEAT_POINTS(3-2-1)",
    );
    expect(s.pointsScoring).toBe("RE_SUM_POINTS_OFF");
  });

  it("shows analog fuel as off on a digital track", () => {
    const s = RaceEditorSummaryHelper.build(
      race(),
      { ...ctx, hasDigitalFuel: true },
      ts,
    );
    expect(s.analogFuel).toBe("RE_SUM_OFF · RE_SUM_FUEL_DIGITAL_TRACK");
    expect(RaceEditorSummaryHelper.build(race(), ctx, ts).analogFuel).toBe(
      "RE_FUEL_USAGE_QUADRATIC · RE_SUM_TANK(100)",
    );
  });
});
