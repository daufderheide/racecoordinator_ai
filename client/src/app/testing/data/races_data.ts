import { AnalogFuelOptions } from "../../models/analog_fuel_options";
import { CrashAndLearnOptions } from "../../models/crash_and_learn_options";
import { DigitalFuelOptions } from "../../models/digital_fuel_options";
import { FuelUsageType, OutOfFuelAction } from "../../models/fuel_options";
import {
  AllowFinish,
  FinishMethod,
  HeatRanking,
  HeatRankingTiebreaker,
  HeatScoring,
} from "../../models/heat_scoring";
import {
  OverallRanking,
  OverallRankingTiebreaker,
  OverallScoring,
} from "../../models/overall_scoring";
import { Race } from "../../models/race";
import { DEFAULT_CUSTOM_UI_ID } from "../../models/race-media";
import { TeamOptions } from "../../models/team_options";
import { Track } from "../../models/track";

export const MOCK_RACES = [
  {
    entity_id: "r1",
    name: "Grand Prix",
    track_entity_id: "t1",
    layout_id: DEFAULT_CUSTOM_UI_ID,
    heat_rotation_type: "RoundRobin",
    heat_scoring: {
      finish_method: "Lap",
      finish_value: 10,
      heat_ranking: "LAP_COUNT",
      heat_ranking_tiebreaker: "FIRST_TO_SET_TIME",
      allow_finish: "None",
    },
    overall_scoring: {
      dropped_heats: 0,
      ranking_method: "LAP_COUNT",
      tiebreaker: "FASTEST_LAP_TIME",
    },
    fuel_options: {
      enabled: false,
      capacity: 100,
      usage_type: FuelUsageType.LINEAR,
      fastest_time: 3.0,
      max_usage: 5.0,
      slowest_time: 9.0,
      min_usage: 3.0,
      start_level: 100,
      refuel_rate: 10,
      pit_stop_delay: 2.0,
      out_of_fuel_action: OutOfFuelAction.POWER_STUTTER,
      power_stutter_on_time: 0.5,
      power_stutter_off_time: 1.5,
    },
    digital_fuel_options: {
      enabled: false,
      capacity: 100,
      usage_type: FuelUsageType.LINEAR,
      usage_rate: 4.0,
      start_level: 100,
      refuel_rate: 10,
      pit_stop_delay: 2.0,
      out_of_fuel_action: OutOfFuelAction.POWER_STUTTER,
    },
    team_options: {
      heat_lap_limit: 0,
      heat_time_limit: 0,
      overall_lap_limit: 0,
      overall_time_limit: 0,
      require_pit_stop_change_driver: false,
    },
    min_lap_time: 1.5,
    drift_time: 0.5,
    start_time: 5.0,
    restart_time: 5.0,
    start_randomizer: 0.0,
    restart_randomizer: 0.0,
    solo_lane_index: 0,
    custom_rotation_sequence: [],
    custom_rotations: [],
    heat_times_through: 1,
    reverse_heats: false,
    group_options: {
      enabled: false,
      max_groups: 2,
      balance: true,
      allow_empty_lanes: false,
      force_multiple_of_max: false,
      rotate_group_heats: false,
      min_advancing: 0,
    },
    season_scoring: {
      position_points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
      heat_position_points: [3, 2, 1, 0],
      overall_carry_over_pct: 1,
      overall_bonus_fastest_lap: 2,
      overall_bonus_fastest_lap_per_lane: 3,
      overall_bonus_led_lap: 4,
      overall_bonus_most_laps_led: 5,
      overall_one_bonus_per_driver: false,
      heat_carry_over_pct: 6,
      heat_bonus_fastest_lap: 7,
      heat_bonus_led_lap: 8,
      heat_bonus_most_laps_led: 9,
      heat_one_bonus_per_driver: false,
    },
  },
  {
    entity_id: "r2",
    name: "Endurance Challenge",
    track_entity_id: "t1",
    layout_id: DEFAULT_CUSTOM_UI_ID,
    heat_rotation_type: "RoundRobin",
    heat_scoring: {
      finish_method: "Timed",
      finish_value: 300,
      heat_ranking: "LAP_COUNT",
      heat_ranking_tiebreaker: "FIRST_TO_SET_TIME",
      allow_finish: "None",
    },
    overall_scoring: {
      dropped_heats: 1,
      ranking_method: "LAP_COUNT",
      tiebreaker: "FASTEST_LAP_TIME",
    },
    min_lap_time: 1.5,
    drift_time: 0.5,
    start_time: 5.0,
    restart_time: 5.0,
    start_randomizer: 0.0,
    restart_randomizer: 0.0,
    solo_lane_index: 0,
    custom_rotation_sequence: [],
    custom_rotations: [],
    heat_times_through: 1,
    reverse_heats: false,
    group_options: {
      enabled: false,
      max_groups: 2,
      balance: true,
      allow_empty_lanes: false,
      force_multiple_of_max: false,
      rotate_group_heats: false,
      min_advancing: 0,
    },
  },
  {
    entity_id: "r3",
    name: "Digital Sprint",
    track_entity_id: "t1",
    layout_id: DEFAULT_CUSTOM_UI_ID,
    heat_rotation_type: "RoundRobin",
    heat_scoring: {
      finish_method: "Lap",
      finish_value: 5,
      heat_ranking: "LAP_COUNT",
      heat_ranking_tiebreaker: "FIRST_TO_SET_TIME",
      allow_finish: "None",
    },
    overall_scoring: {
      dropped_heats: 0,
      ranking_method: "LAP_COUNT",
      tiebreaker: "FASTEST_LAP_TIME",
    },
    min_lap_time: 1.5,
    drift_time: 0.5,
    start_time: 5.0,
    restart_time: 5.0,
    start_randomizer: 0.0,
    restart_randomizer: 0.0,
    solo_lane_index: 0,
    custom_rotation_sequence: [],
    custom_rotations: [],
    heat_times_through: 1,
    reverse_heats: false,
    group_options: {
      enabled: false,
      max_groups: 2,
      balance: true,
      allow_empty_lanes: false,
      force_multiple_of_max: false,
      rotate_group_heats: false,
      min_advancing: 0,
    },
  },
];

export const MOCK_RACE_INSTANCES = MOCK_RACES.map((r: any) => {
  const hs = r.heat_scoring || {};
  const heatScoring = new HeatScoring(
    hs.finish_method as FinishMethod,
    hs.finish_value,
    hs.heat_ranking as HeatRanking,
    hs.heat_ranking_tiebreaker as HeatRankingTiebreaker,
    hs.allow_finish as AllowFinish,
  );

  const os = r.overall_scoring || {};
  const overallScoring = new OverallScoring(
    os.dropped_heats,
    os.ranking_method as OverallRanking,
    os.tiebreaker as OverallRankingTiebreaker,
  );

  const fo = r.fuel_options || {};
  const fuelOptions = new AnalogFuelOptions(
    fo.enabled,
    false, // reset_fuel_at_heat_start
    fo.out_of_fuel_action ?? OutOfFuelAction.DO_NOT_COUNT_LAPS, // out_of_fuel_action
    fo.capacity,
    fo.usage_type as FuelUsageType,
    fo.usage_rate,
    fo.start_level,
    fo.refuel_rate,
    fo.pit_stop_delay,
    fo.reference_time ?? 6.0,
    fo.power_stutter_on_time,
    fo.power_stutter_off_time,
    fo.custom_curve ?? [],
    fo.fastest_time ?? 3.0,
    fo.max_usage ?? 5.0,
    fo.slowest_time ?? 9.0,
    fo.min_usage ?? 3.0,
  );

  const df = r.digital_fuel_options || {};
  const digitalFuelOptions = new DigitalFuelOptions(
    df.enabled,
    false, // reset_fuel_at_heat_start
    df.out_of_fuel_action ?? OutOfFuelAction.DO_NOT_COUNT_LAPS, // out_of_fuel_action
    df.capacity,
    df.usage_type as FuelUsageType,
    df.usage_rate,
    df.start_level,
    df.refuel_rate,
    df.pit_stop_delay,
  );

  const cnl = (r as any).crash_and_learn_options || {};
  const crashAndLearnOptions = new CrashAndLearnOptions(
    cnl.enabled ?? false,
    cnl.automated_crash_time ?? 0.0,
    cnl.max_crashes ?? 3,
    cnl.pause_heat_on_crash ?? true,
    cnl.allow_multiple_crashes_per_lap ?? true,
    cnl.reset_crashes_each_heat ?? true,
    cnl.reset_dq_each_heat ?? true,
    cnl.heat_crash_lap_penalty ?? 0.0,
    cnl.heat_time_penalty ?? 0.0,
    cnl.dq_heat_score_percentage ?? 100.0,
  );

  return new Race(
    r.entity_id,
    r.name,
    new Track({
      entity_id: r.track_entity_id || "",
      name: "",
      num_track_sections: 100,
      lanes: [],
    }),
    r.heat_rotation_type || "RoundRobin",
    heatScoring,
    overallScoring,
    fuelOptions,
    digitalFuelOptions,
    r.team_options || new TeamOptions(),
    r.auto_advance_time ?? 0,
    r.auto_start_time ?? 0,
    r.auto_advance_warmup_time ?? 0,
    r.auto_start_warmup_time ?? 0,
    r.drift_time ?? 0.5,
    r.min_lap_time ?? 1.5,
    r.start_time ?? 5.0,
    r.restart_time ?? 5.0,
    r.start_randomizer ?? 0.0,
    r.restart_randomizer ?? 0.0,
    r.solo_lane_index || 0,
    [], // custom_rotation_sequence
    undefined, // custom_rotation_asset_id
    [], // custom_rotations
    1, // heat_times_through
    false, // reverse_heats
    false, // hot_start
    false, // restart_on_false_start
    true, // start_behind_sensor
    false, // start_at_current
    0, // false_start_lap_penalty
    0, // false_start_time_penalty
    r.group_options || {
      enabled: false,
      max_groups: 2,
      balance: true,
      allow_empty_lanes: false,
      force_multiple_of_max: false,
      rotate_group_heats: false,
    },
    crashAndLearnOptions,
    r.practice || false,
    r.adjust_drift_laps || false,
    r.layout_id || DEFAULT_CUSTOM_UI_ID,
    r.season_scoring,
  );
});
