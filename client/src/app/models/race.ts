import { AnalogFuelOptions } from "./analog_fuel_options";
import { CrashAndLearnOptions } from "./crash_and_learn_options";
import { DigitalFuelOptions } from "./digital_fuel_options";
import { GroupOptions } from "./group_options";
import { HeatScoring } from "./heat_scoring";
import { Model } from "./model";
import { OverallScoring } from "./overall_scoring";
import { PointsScoring } from "./points_scoring";
import { RaceCompatibility } from "./race-compatibility.model";
import { SeasonScoring } from "./season";
import { TeamOptions } from "./team_options";
import { TechFlagOptions } from "./tech_flag_options";
import { Track } from "./track";

export type DriverLaneSelection =
  | boolean
  | "NONE"
  | "RACE_START"
  | "HEAT_START"
  | "STEP_START";

/** Same default as the restart countdown (#1260). */
export const DEFAULT_RACING_YELLOW_RESTART_TIME = 5;

/** Older races stored the lane selection as an enum name; it is a boolean now. */
function toDriverLaneSelection(value: any): boolean {
  return typeof value === "boolean"
    ? value
    : Boolean(value) && value !== "NONE" && value !== "DLS_NONE";
}

export class Race implements Model {
  readonly entity_id: string;
  readonly name: string;
  readonly track: Track;
  readonly heat_scoring: HeatScoring;
  readonly overall_scoring: OverallScoring;
  readonly season_scoring?: SeasonScoring;
  readonly points_scoring?: PointsScoring;
  readonly fuel_options: AnalogFuelOptions;
  readonly digital_fuel_options: DigitalFuelOptions;
  readonly team_options: TeamOptions;
  readonly auto_advance_time: number;
  readonly auto_start_time: number;
  readonly auto_advance_warmup_time: number;
  readonly auto_start_warmup_time: number;
  readonly drift_time: number;
  readonly min_lap_time: number;
  readonly start_time: number;
  readonly restart_time: number;
  readonly start_randomizer: number;
  readonly restart_randomizer: number;
  readonly heat_times_through: number;
  readonly reverse_heats: boolean;
  readonly hot_start: boolean;
  readonly restart_on_false_start: boolean;
  readonly start_behind_sensor: boolean;
  readonly start_at_current: boolean;
  readonly false_start_lap_penalty: number;
  readonly false_start_time_penalty: number;
  readonly group_options: GroupOptions;
  readonly crash_and_learn_options: CrashAndLearnOptions;
  readonly practice: boolean;
  readonly adjust_drift_laps: boolean;
  /** IROC: the slotcars stay in their lanes and the drivers rotate (#1210). */
  readonly cars_stay_in_lanes: boolean;
  readonly driver_lane_selection: boolean;
  readonly racing_yellow_enabled: boolean;
  /** Countdown before green when a Racing Yellow ends; 0 = straight to green (#1260). */
  readonly racing_yellow_restart_time: number;
  /** Leaves this race out of the driver rankings (#1252). */
  readonly exclude_from_rankings: boolean;
  /** Tech-inspection flags on the results (#1262); the converter fills them in. */
  readonly tech_flag_options: TechFlagOptions = new TechFlagOptions();
  /** Whether laps count on the heat display during warmup/cooldown (#1276); defaults to true. */
  readonly allow_warmup_lap_counting: boolean = true;
  /** Triggers a callbutton (Racing Yellow or Pause) when a driver triggers min lap time (#1307). */
  readonly auto_yellow_on_min_lap_time: boolean = false;
  readonly theme_id?: string;
  readonly start_time_millis?: number;
  total_track_calls?: number;
  readonly step_up: number;
  readonly compatibility?: RaceCompatibility;

  readonly heat_rotation_type: string;
  readonly solo_lane_index: number;
  readonly custom_rotation_sequence: number[];
  readonly customRotationSequence?: number[];
  readonly custom_rotation_asset_id?: string;
  readonly customRotationAssetId?: string;
  readonly custom_rotation_asset_name?: string;
  readonly customRotationAssetName?: string;
  readonly custom_rotations: any[];
  readonly customRotations?: any[];

  constructor(
    entity_id: string,
    name: string,
    track: Track,
    heat_rotation_type: string = "RoundRobin",
    heat_scoring: HeatScoring = new HeatScoring(),
    overall_scoring: OverallScoring = new OverallScoring(),
    fuel_options: AnalogFuelOptions = new AnalogFuelOptions(),
    digital_fuel_options: DigitalFuelOptions = new DigitalFuelOptions(),
    team_options: TeamOptions = new TeamOptions(),
    auto_advance_time: number = 0,
    auto_start_time: number = 0,
    auto_advance_warmup_time: number = 0,
    auto_start_warmup_time: number = 0,
    drift_time: number = 0.5,
    min_lap_time: number = 1.5,
    start_time: number = 5.0,
    restart_time: number = 5.0,
    start_randomizer: number = 0.0,
    restart_randomizer: number = 0.0,
    solo_lane_index: number = 0,
    custom_rotation_sequence: number[] = [],
    custom_rotation_asset_id?: string,
    custom_rotations: any[] = [],
    heat_times_through: number = 1,
    reverse_heats: boolean = false,
    hot_start: boolean = false,
    restart_on_false_start: boolean = false,
    start_behind_sensor: boolean = true,
    start_at_current: boolean = false,
    false_start_lap_penalty: number = 0,
    false_start_time_penalty: number = 0,
    group_options: GroupOptions = new GroupOptions(),
    crash_and_learn_options: CrashAndLearnOptions = new CrashAndLearnOptions(),
    practice: boolean = false,
    adjust_drift_laps: boolean = false,
    theme_id?: string,
    season_scoring?: SeasonScoring,
    start_time_millis?: number,
    custom_rotation_asset_name?: string,
    step_up: number = 0,
    points_scoring?: PointsScoring,
    compatibility?: RaceCompatibility,
    cars_stay_in_lanes: boolean = false,
    driver_lane_selection: any = false,
    racing_yellow_enabled = false,
    racing_yellow_restart_time = DEFAULT_RACING_YELLOW_RESTART_TIME,
    exclude_from_rankings: boolean = false,
  ) {
    this.entity_id = entity_id;
    this.name = name;
    this.track = track;
    this.heat_rotation_type = heat_rotation_type;
    this.heat_scoring = heat_scoring;
    this.overall_scoring = overall_scoring;
    this.fuel_options = fuel_options;
    this.digital_fuel_options = digital_fuel_options;
    this.team_options = team_options;
    this.auto_advance_time = auto_advance_time;
    this.auto_start_time = auto_start_time;
    this.auto_advance_warmup_time = auto_advance_warmup_time;
    this.auto_start_warmup_time = auto_start_warmup_time;
    this.drift_time = drift_time;
    this.min_lap_time = min_lap_time;
    this.start_time = start_time;
    this.restart_time = restart_time;
    this.start_randomizer = start_randomizer;
    this.restart_randomizer = restart_randomizer;
    this.solo_lane_index = solo_lane_index;
    this.custom_rotation_sequence = custom_rotation_sequence;
    this.custom_rotation_asset_id =
      custom_rotation_asset_id || custom_rotation_asset_name;
    this.customRotationAssetId = this.custom_rotation_asset_id;
    this.custom_rotation_asset_name = custom_rotation_asset_name;
    this.customRotationAssetName = custom_rotation_asset_name;
    this.custom_rotations = custom_rotations;
    this.heat_times_through = heat_times_through;
    this.reverse_heats = reverse_heats;
    this.hot_start = hot_start;
    this.restart_on_false_start = restart_on_false_start;
    this.start_behind_sensor = start_behind_sensor;
    this.start_at_current = start_at_current;
    this.false_start_lap_penalty = false_start_lap_penalty;
    this.false_start_time_penalty = false_start_time_penalty;
    this.group_options = group_options;
    this.crash_and_learn_options = crash_and_learn_options;
    this.practice = practice;
    this.adjust_drift_laps = adjust_drift_laps;
    this.theme_id = theme_id;
    this.season_scoring = season_scoring;
    this.start_time_millis = start_time_millis;
    this.step_up = step_up;
    this.points_scoring = points_scoring;
    this.compatibility = compatibility;
    this.cars_stay_in_lanes = cars_stay_in_lanes;
    this.driver_lane_selection = toDriverLaneSelection(driver_lane_selection);
    this.racing_yellow_enabled = racing_yellow_enabled;
    this.racing_yellow_restart_time = racing_yellow_restart_time;
    this.exclude_from_rankings = exclude_from_rankings;
  }

  get objectId(): string {
    return this.entity_id;
  }
}
