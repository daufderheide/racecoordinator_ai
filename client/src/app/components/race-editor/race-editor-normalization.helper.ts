import { normalizeDriverAudioOverrides } from "@app/components/shared/driver-audio-config/driver-audio-overrides.helper";
import { RaceConverter } from "@app/converters/race.converter";
import { CustomUI } from "@app/models/custom-ui";
import { FuelUsageType, OutOfFuelAction } from "@app/models/fuel_options";
import { DEFAULT_RACING_YELLOW_RESTART_TIME } from "@app/models/race";
import { DEFAULT_CUSTOM_UI_ID } from "@app/models/race-media";
import { deepCopy } from "@app/utils/clone.utils";

import {
  normalizeRaceAudioSlots,
  normalizeRaceSlots,
} from "./race-editor-media.helper";

export class RaceEditorNormalizationHelper {
  /** Tech-inspection flags (#1262) as a plain object, with defaults for anything missing. */
  static normalizeTechFlagOptions(flags: any): any {
    return { ...RaceConverter.parseTechFlagOptions(flags) };
  }

  /** A race's tech flag options, saved under either name. */
  static techFlagOptionsOf(race: any): any {
    return this.normalizeTechFlagOptions(
      race.tech_flag_options ?? race.techFlagOptions,
    );
  }

  static normalizeFuelOptions(fuel: any): any {
    if (!fuel) {
      return {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: OutOfFuelAction.DO_NOT_COUNT_LAPS,
        capacity: 100,
        usage_type: FuelUsageType.LINEAR,
        fastest_time: 3.0,
        max_usage: 5.0,
        slowest_time: 9.0,
        min_usage: 3.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
        power_stutter_on_time: 1.0,
        power_stutter_off_time: 1.0,
        custom_curve: [],
      };
    }
    return {
      ...fuel,
      custom_curve: fuel.custom_curve || [],
      fastest_time:
        Number(fuel.fastest_time) ||
        Number((Number(fuel.reference_time || 6.0) * 0.5).toFixed(2)),
      max_usage:
        Number(fuel.max_usage) ||
        (fuel.usage_type === "QUADRATIC"
          ? Number((Number(fuel.usage_rate || 4.0) * 4.0).toFixed(2))
          : fuel.usage_type === "CUBIC"
            ? Number((Number(fuel.usage_rate || 4.0) * 8.0).toFixed(2))
            : Number((Number(fuel.usage_rate || 4.0) * 1.25).toFixed(2))),
      slowest_time:
        Number(fuel.slowest_time) ||
        Number((Number(fuel.reference_time || 6.0) * 1.5).toFixed(2)),
      min_usage:
        Number(fuel.min_usage) ||
        (fuel.usage_type === "QUADRATIC"
          ? Number((Number(fuel.usage_rate || 4.0) * (4.0 / 9.0)).toFixed(2))
          : fuel.usage_type === "CUBIC"
            ? Number((Number(fuel.usage_rate || 4.0) * (8.0 / 27.0)).toFixed(2))
            : Number((Number(fuel.usage_rate || 4.0) * 0.75).toFixed(2))),
    };
  }

  static normalizeDigitalFuelOptions(digitalFuel: any): any {
    if (!digitalFuel) {
      return {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: OutOfFuelAction.DO_NOT_COUNT_LAPS,
        capacity: 100,
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
        custom_curve: [],
      };
    }
    return {
      ...digitalFuel,
      custom_curve: digitalFuel.custom_curve || [],
    };
  }

  static normalizeCrashAndLearnOptions(cnl: any): any {
    if (!cnl) {
      return {
        enabled: false,
        automated_crash_time: 0.0,
        max_crashes: 3,
        pause_heat_on_crash: true,
        allow_multiple_crashes_per_lap: true,
        reset_crashes_each_heat: true,
        reset_dq_each_heat: true,
        heat_crash_lap_penalty: 0.0,
        heat_time_penalty: 0.0,
        dq_heat_score_percentage: 100.0,
      };
    }
    return {
      enabled: Boolean(cnl.enabled),
      automated_crash_time: Number(
        cnl.automated_crash_time ?? cnl.automatedCrashTime ?? 0.0,
      ),
      max_crashes: Number(cnl.max_crashes ?? cnl.maxCrashes ?? 3),
      pause_heat_on_crash:
        cnl.pause_heat_on_crash !== undefined
          ? Boolean(cnl.pause_heat_on_crash)
          : cnl.pauseHeatOnCrash !== undefined
            ? Boolean(cnl.pauseHeatOnCrash)
            : true,
      allow_multiple_crashes_per_lap:
        cnl.allow_multiple_crashes_per_lap !== undefined
          ? Boolean(cnl.allow_multiple_crashes_per_lap)
          : cnl.allowMultipleCrashesPerLap !== undefined
            ? Boolean(cnl.allowMultipleCrashesPerLap)
            : true,
      reset_crashes_each_heat:
        cnl.reset_crashes_each_heat !== undefined
          ? Boolean(cnl.reset_crashes_each_heat)
          : cnl.resetCrashesEachHeat !== undefined
            ? Boolean(cnl.resetCrashesEachHeat)
            : true,
      reset_dq_each_heat:
        cnl.reset_dq_each_heat !== undefined
          ? Boolean(cnl.reset_dq_each_heat)
          : cnl.resetDqEachHeat !== undefined
            ? Boolean(cnl.resetDqEachHeat)
            : true,
      heat_crash_lap_penalty: Number(
        cnl.heat_crash_lap_penalty ?? cnl.heatCrashLapPenalty ?? 0.0,
      ),
      heat_time_penalty: Number(
        cnl.heat_time_penalty ?? cnl.heatTimePenalty ?? 0.0,
      ),
      dq_heat_score_percentage: Number(
        cnl.dq_heat_score_percentage ?? cnl.dqHeatScorePercentage ?? 100.0,
      ),
    };
  }

  static normalizeHeatScoring(heatScoring: any): any {
    if (!heatScoring) {
      return {
        finish_method: "Lap",
        finish_value: 10,
        heat_ranking: "LAP_COUNT",
        heat_ranking_tiebreaker: "FIRST_TO_SET_TIME",
        allow_finish: "None",
        allow_finish_dnf_time: 0,
        finishMethod: "Lap",
        finishValue: 10,
        heatRanking: "LAP_COUNT",
        heatRankingTiebreaker: "FIRST_TO_SET_TIME",
        allowFinish: "None",
        allowFinishDnfTime: 0,
      };
    }
    const finishMethod =
      heatScoring.finish_method ?? heatScoring.finishMethod ?? "Lap";
    const finishValue =
      heatScoring.finish_value ?? heatScoring.finishValue ?? 10;
    const heatRanking =
      heatScoring.heat_ranking ?? heatScoring.heatRanking ?? "LAP_COUNT";
    let heatRankingTiebreaker =
      heatScoring.heat_ranking_tiebreaker ??
      heatScoring.heatRankingTiebreaker ??
      "FIRST_TO_SET_TIME";
    const validTiebreakers = [
      "FIRST_TO_SET_TIME",
      "SECOND_BEST_LAP_TIME",
      "AVERAGE_LAP_TIME",
      "MEDIAN_LAP_TIME",
    ];
    if (!validTiebreakers.includes(heatRankingTiebreaker)) {
      heatRankingTiebreaker = "FIRST_TO_SET_TIME";
    }
    const allowFinish =
      heatScoring.allow_finish ?? heatScoring.allowFinish ?? "None";
    const rawDnfTime = Number(
      heatScoring.allow_finish_dnf_time ?? heatScoring.allowFinishDnfTime ?? 0,
    );
    const allowFinishDnfTime =
      Number.isFinite(rawDnfTime) && rawDnfTime >= 0 ? rawDnfTime : 0;

    return {
      ...deepCopy(heatScoring),
      finish_method: finishMethod,
      finish_value: finishValue,
      heat_ranking: heatRanking,
      heat_ranking_tiebreaker: heatRankingTiebreaker,
      allow_finish: allowFinish,
      allow_finish_dnf_time: allowFinishDnfTime,
      finishMethod: finishMethod,
      finishValue: finishValue,
      heatRanking: heatRanking,
      heatRankingTiebreaker: heatRankingTiebreaker,
      allowFinish: allowFinish,
      allowFinishDnfTime: allowFinishDnfTime,
    };
  }

  /** Racing Yellow and its countdown to green (#1260). */
  static normalizeRacingYellow(race: any): {
    racing_yellow_enabled: boolean;
    racing_yellow_restart_time: number;
  } {
    const restart = Number(
      race.racing_yellow_restart_time ??
        race.racingYellowRestartTime ??
        DEFAULT_RACING_YELLOW_RESTART_TIME,
    );
    return {
      racing_yellow_enabled: Boolean(
        race.racing_yellow_enabled ?? race.racingYellowEnabled ?? false,
      ),
      racing_yellow_restart_time: Math.max(0, restart || 0),
    };
  }

  private static normalizeDriverLaneSelection(rawDls: any): boolean {
    if (typeof rawDls === "boolean") return rawDls;
    if (typeof rawDls === "number") return rawDls !== 0;
    if (typeof rawDls === "string") {
      const normalized = rawDls.trim().toUpperCase();
      return (
        normalized !== "NONE" &&
        normalized !== "DLS_NONE" &&
        normalized !== "FALSE" &&
        normalized !== "0" &&
        normalized !== ""
      );
    }
    return Boolean(rawDls);
  }

  private static normalizeRaceFlags(race: any) {
    return {
      driver_lane_selection: this.normalizeDriverLaneSelection(
        race.driver_lane_selection ?? race.driverLaneSelection,
      ),
      cars_stay_in_lanes: Boolean(
        race.cars_stay_in_lanes ?? race.carsStayInLanes ?? false,
      ),
      practice: Boolean(race.practice ?? false),
      adjust_drift_laps: Boolean(
        race.adjust_drift_laps ?? race.adjustDriftLaps ?? false,
      ),
      start_behind_sensor: Boolean(
        race.start_behind_sensor ?? race.startBehindSensor ?? true,
      ),
      start_at_current: Boolean(
        race.start_at_current ?? race.startAtCurrent ?? false,
      ),
      reverse_heats: Boolean(race.reverse_heats ?? race.reverseHeats ?? false),
      infinite_times_through: Boolean(
        race.infinite_times_through ??
        race.infiniteTimesThrough ??
        Number(race.heat_times_through ?? race.heatTimesThrough) === 0,
      ),
      allow_warmup_lap_counting: Boolean(
        race.allow_warmup_lap_counting ?? race.allowWarmupLapCounting ?? true,
      ),
      auto_yellow_on_min_lap_time: Boolean(
        race.auto_yellow_on_min_lap_time ??
        race.autoYellowOnMinLapTime ??
        false,
      ),
      hot_start: Boolean(race.hot_start ?? race.hotStart ?? false),
      restart_on_false_start: Boolean(
        race.restart_on_false_start ?? race.restartOnFalseStart ?? false,
      ),
    };
  }

  static normalizeRace(race: any, layouts: CustomUI[]): any {
    const normalized = {
      ...deepCopy(race),
      layout_id: race.layout_id || race.layoutId || "",
      slots: normalizeRaceSlots(race.slots),
      audio_slots: normalizeRaceAudioSlots(race.audio_slots || race.audioSlots),
      driver_audio_overrides: normalizeDriverAudioOverrides(
        race.driver_audio_overrides || race.driverAudioOverrides,
      ),
      step_up: Number(race.step_up ?? race.stepUp ?? 0),
      heat_times_through: Math.max(
        1,
        Number(race.heat_times_through ?? race.heatTimesThrough) || 1,
      ),
      ...this.normalizeRaceFlags(race),
      ...this.normalizeRacingYellow(race),
      group_options: race.group_options || {
        enabled: false,
        max_groups: 2,
        balance: true,
        allow_empty_lanes: false,
        force_multiple_of_max: false,
        rotate_group_heats: false,
        min_advancing: 0,
      },
      fuel_options: this.normalizeFuelOptions(race.fuel_options),
      digital_fuel_options: this.normalizeDigitalFuelOptions(
        race.digital_fuel_options,
      ),
      crash_and_learn_options: this.normalizeCrashAndLearnOptions(
        race.crash_and_learn_options || race.crashAndLearnOptions,
      ),
      tech_flag_options: this.techFlagOptionsOf(race),
      team_options: race.team_options || {
        heat_lap_limit: 0,
        heat_time_limit: 0.0,
        overall_lap_limit: 0,
        overall_time_limit: 0.0,
        require_pit_stop_change_driver: false,
      },
      heat_scoring: this.normalizeHeatScoring(
        race.heat_scoring || race.heatScoring,
      ),
      overall_scoring: race.overall_scoring || {
        dropped_heats: 0,
        ranking_method: "LAP_COUNT",
        tiebreaker: "FASTEST_LAP_TIME",
      },
      season_scoring: race.season_scoring || {
        position_points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
        heat_position_points: [3, 2, 1, 0],
      },
      points_scoring: race.points_scoring || {
        position_points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
        heat_position_points: [3, 2, 1, 0],
        heat_carry_over_pct: 0,
        heat_bonus_fastest_lap: 0,
        heat_bonus_led_lap: 0,
        heat_bonus_most_laps_led: 0,
        heat_one_bonus_per_driver: false,
        overall_bonus_fastest_lap: 0,
        overall_bonus_fastest_lap_per_lane: 0,
        overall_bonus_led_lap: 0,
        overall_bonus_most_laps_led: 0,
        overall_one_bonus_per_driver: false,
      },
      custom_rotation_sequence: race.custom_rotation_sequence || [],
      custom_rotations: race.custom_rotations || [],
    };

    if (!normalized.layout_id && layouts.length > 0) {
      const defaultLayout =
        layouts.find(
          (l) => l.is_default || l.entity_id === DEFAULT_CUSTOM_UI_ID,
        ) || layouts[0];
      normalized.layout_id = defaultLayout.entity_id;
    }
    delete normalized.theme_id;
    delete normalized.themeId;

    return normalized;
  }

  private static createDefaultFuelOptions(): any {
    return {
      fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: OutOfFuelAction.DO_NOT_COUNT_LAPS,
        capacity: 100,
        usage_type: FuelUsageType.LINEAR,
        fastest_time: 3.0,
        max_usage: 5.0,
        slowest_time: 9.0,
        min_usage: 3.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
        custom_curve: [],
      },
      digital_fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: OutOfFuelAction.DO_NOT_COUNT_LAPS,
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
        capacity: 100,
        custom_curve: [],
      },
    };
  }

  private static createDefaultScoringOptions(): any {
    return {
      season_scoring: {
        position_points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
        heat_position_points: [3, 2, 1, 0],
      },
      points_scoring: {
        position_points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
        heat_position_points: [3, 2, 1, 0],
        heat_carry_over_pct: 0,
        heat_bonus_fastest_lap: 0,
        heat_bonus_led_lap: 0,
        heat_bonus_most_laps_led: 0,
        heat_one_bonus_per_driver: false,
        overall_bonus_fastest_lap: 0,
        overall_bonus_fastest_lap_per_lane: 0,
        overall_bonus_led_lap: 0,
        overall_bonus_most_laps_led: 0,
        overall_one_bonus_per_driver: false,
      },
    };
  }

  static createDefaultRaceTemplate(trackId: string, layoutId: string): any {
    return {
      entity_id: "new",
      name: "",
      track_entity_id: trackId,
      layout_id: layoutId,
      slots: normalizeRaceSlots(),
      audio_slots: normalizeRaceAudioSlots(),
      driver_audio_overrides: {},
      step_up: 0,
      driver_lane_selection: false,
      racing_yellow_enabled: false,
      racing_yellow_restart_time: DEFAULT_RACING_YELLOW_RESTART_TIME,
      heat_rotation_type: "RoundRobin",
      heat_scoring: this.normalizeHeatScoring(null),
      overall_scoring: {
        dropped_heats: 0,
        ranking_method: "LAP_COUNT",
        tiebreaker: "FASTEST_LAP_TIME",
      },
      auto_advance_time: 0,
      auto_start_time: 0,
      auto_advance_warmup_time: 0,
      auto_start_warmup_time: 0,
      allow_warmup_lap_counting: true,
      ...this.createDefaultFuelOptions(),
      crash_and_learn_options: this.normalizeCrashAndLearnOptions(null),
      tech_flag_options: this.normalizeTechFlagOptions(null),
      min_lap_time: 1.5,
      auto_yellow_on_min_lap_time: false,
      drift_time: 0.5,
      start_time: 5.0,
      restart_time: 5.0,
      start_randomizer: 0.0,
      restart_randomizer: 0.0,
      solo_lane_index: 0,
      custom_rotation_sequence: [],
      custom_rotations: [],
      team_options: {
        heat_lap_limit: 0,
        heat_time_limit: 0,
        overall_lap_limit: 0,
        overall_time_limit: 0,
        require_pit_stop_change_driver: false,
      },
      heat_times_through: 1,
      infinite_times_through: false,
      reverse_heats: false,
      hot_start: false,
      restart_on_false_start: false,
      start_behind_sensor: true,
      start_at_current: false,
      false_start_lap_penalty: 0,
      false_start_time_penalty: 0,
      adjust_drift_laps: false,
      cars_stay_in_lanes: false,
      practice: false,
      exclude_from_rankings: false,
      group_options: {
        enabled: false,
        max_groups: 2,
        balance: true,
        allow_empty_lanes: false,
        force_multiple_of_max: false,
        rotate_group_heats: false,
        min_advancing: 0,
      },
      ...this.createDefaultScoringOptions(),
    };
  }

  static transformCustomRotationsToSnakeCase(rotations: any[]): any[] {
    return (rotations || []).map((rot) => ({
      num_drivers: rot.numDrivers ?? rot.num_drivers,
      heats: (rot.heats || []).map((h: any) => ({
        driver_indices: h.driverIndices ?? h.driver_indices,
      })),
    }));
  }

  static buildRacePayload(race: any): any {
    const payload = deepCopy(race);
    payload["@id"] = 1;
    delete payload.track;
    delete payload.theme_id;
    delete payload.themeId;
    payload.layout_id = race.layout_id || race.layoutId || "";
    payload.slots = normalizeRaceSlots(race.slots);
    payload.audio_slots = normalizeRaceAudioSlots(
      race.audio_slots || race.audioSlots,
    );
    payload.driver_audio_overrides = normalizeDriverAudioOverrides(
      race.driver_audio_overrides || race.driverAudioOverrides,
    );
    if (payload.heat_scoring) {
      const allowFinish =
        payload.heat_scoring.allow_finish ?? payload.heat_scoring.allowFinish;
      payload.heat_scoring.allow_finish = allowFinish;
      payload.heat_scoring.allowFinish = allowFinish;
    }
    return payload;
  }
}
