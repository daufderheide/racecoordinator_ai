import { CustomUI } from "@app/models/custom-ui";
import { OutOfFuelAction } from "@app/models/fuel_options";
import { DEFAULT_CUSTOM_UI_ID } from "@app/models/race-media";

import { RaceEditorNormalizationHelper } from "./race-editor-normalization.helper";

describe("RaceEditorNormalizationHelper", () => {
  describe("normalizeRacingYellow", () => {
    it("defaults to off with a 5 s countdown to green", () => {
      expect(RaceEditorNormalizationHelper.normalizeRacingYellow({})).toEqual({
        racing_yellow_enabled: false,
        racing_yellow_restart_time: 5,
      });
    });

    it("keeps a set countdown and treats invalid or negative values as 0", () => {
      const norm = (v: any) =>
        RaceEditorNormalizationHelper.normalizeRacingYellow({
          racingYellowEnabled: true,
          racing_yellow_restart_time: v,
        });
      expect(norm(3)).toEqual({
        racing_yellow_enabled: true,
        racing_yellow_restart_time: 3,
      });
      expect(norm(0).racing_yellow_restart_time).toBe(0);
      expect(norm(-2).racing_yellow_restart_time).toBe(0);
      expect(norm("abc").racing_yellow_restart_time).toBe(0);
    });
  });

  describe("normalizeFuelOptions", () => {
    it("should return defaults when null or undefined", () => {
      const result = RaceEditorNormalizationHelper.normalizeFuelOptions(null);
      expect(result.enabled).toBeFalse();
      expect(result.capacity).toBe(100);
      expect(result.out_of_fuel_action).toBe(OutOfFuelAction.DO_NOT_COUNT_LAPS);
      expect(result.fastest_time).toBe(3.0);
      expect(result.max_usage).toBe(5.0);
    });

    it("should preserve existing properties and normalize times and rates", () => {
      const fuel = {
        enabled: true,
        reference_time: 10.0,
        usage_rate: 6.0,
        usage_type: "QUADRATIC",
        custom_curve: [{ x: 0, y: 1 }],
      };
      const result = RaceEditorNormalizationHelper.normalizeFuelOptions(fuel);
      expect(result.enabled).toBeTrue();
      expect(result.fastest_time).toBe(5.0); // 10 * 0.5
      expect(result.slowest_time).toBe(15.0); // 10 * 1.5
      expect(result.max_usage).toBe(24.0); // 6 * 4
    });

    it("should handle cubic fuel calculations", () => {
      const fuel = {
        reference_time: 8.0,
        usage_rate: 3.0,
        usage_type: "CUBIC",
      };
      const result = RaceEditorNormalizationHelper.normalizeFuelOptions(fuel);
      expect(result.max_usage).toBe(24.0); // 3 * 8
      expect(result.min_usage).toBe(0.89); // 3 * (8/27)
    });
  });

  describe("normalizeDigitalFuelOptions", () => {
    it("should return defaults when null or undefined", () => {
      const result =
        RaceEditorNormalizationHelper.normalizeDigitalFuelOptions(null);
      expect(result.enabled).toBeFalse();
      expect(result.capacity).toBe(100);
      expect(result.usage_rate).toBe(4.0);
      expect(result.custom_curve).toEqual([]);
    });

    it("should preserve digital options", () => {
      const digital = {
        enabled: true,
        capacity: 120,
        usage_rate: 5.5,
      };
      const result =
        RaceEditorNormalizationHelper.normalizeDigitalFuelOptions(digital);
      expect(result.enabled).toBeTrue();
      expect(result.capacity).toBe(120);
      expect(result.usage_rate).toBe(5.5);
    });
  });

  describe("normalizeCrashAndLearnOptions", () => {
    it("should return defaults when null or undefined", () => {
      const result =
        RaceEditorNormalizationHelper.normalizeCrashAndLearnOptions(null);
      expect(result.enabled).toBeFalse();
      expect(result.automated_crash_time).toBe(0.0);
      expect(result.max_crashes).toBe(3);
      expect(result.pause_heat_on_crash).toBeTrue();
      expect(result.allow_multiple_crashes_per_lap).toBeTrue();
      expect(result.reset_crashes_each_heat).toBeTrue();
      expect(result.reset_dq_each_heat).toBeTrue();
      expect(result.heat_crash_lap_penalty).toBe(0.0);
      expect(result.heat_time_penalty).toBe(0.0);
      expect(result.dq_heat_score_percentage).toBe(100.0);
    });

    it("should bridge snake_case and camelCase and parse numbers", () => {
      const cnl = {
        enabled: true,
        automatedCrashTime: "8.5",
        maxCrashes: "5",
        pauseHeatOnCrash: false,
        allowMultipleCrashesPerLap: false,
        resetCrashesEachHeat: false,
        resetDqEachHeat: false,
        heatCrashLapPenalty: "2.0",
        heatTimePenalty: "10.0",
        dqHeatScorePercentage: "50.0",
      };
      const result =
        RaceEditorNormalizationHelper.normalizeCrashAndLearnOptions(cnl);
      expect(result.enabled).toBeTrue();
      expect(result.automated_crash_time).toBe(8.5);
      expect(result.max_crashes).toBe(5);
      expect(result.pause_heat_on_crash).toBeFalse();
      expect(result.allow_multiple_crashes_per_lap).toBeFalse();
      expect(result.reset_crashes_each_heat).toBeFalse();
      expect(result.reset_dq_each_heat).toBeFalse();
      expect(result.heat_crash_lap_penalty).toBe(2.0);
      expect(result.heat_time_penalty).toBe(10.0);
      expect(result.dq_heat_score_percentage).toBe(50.0);
    });
  });

  describe("normalizeHeatScoring", () => {
    it("should return defaults when null or undefined", () => {
      const result = RaceEditorNormalizationHelper.normalizeHeatScoring(null);
      expect(result.finish_method).toBe("Lap");
      expect(result.finish_value).toBe(10);
      expect(result.heat_ranking).toBe("LAP_COUNT");
      expect(result.heat_ranking_tiebreaker).toBe("FIRST_TO_SET_TIME");
      expect(result.allow_finish).toBe("None");
      expect(result.allow_finish_dnf_time).toBe(0);
      expect(result.finishMethod).toBe("Lap");
    });

    it("should bridge snake_case and camelCase", () => {
      const hs = {
        finishMethod: "Timed",
        finishValue: 60,
        heatRanking: "FASTEST_LAP",
        heatRankingTiebreaker: "LAP_COUNT",
        allowFinish: "LeadLap",
        allowFinishDnfTime: 15.5,
      };
      const result = RaceEditorNormalizationHelper.normalizeHeatScoring(hs);
      expect(result.finish_method).toBe("Timed");
      expect(result.finish_value).toBe(60);
      expect(result.heat_ranking).toBe("FASTEST_LAP");
      expect(result.allow_finish).toBe("LeadLap");
      expect(result.allow_finish_dnf_time).toBe(15.5);
      expect(result.allowFinishDnfTime).toBe(15.5);
    });
  });

  describe("normalizeRace", () => {
    it("should populate default options and select default layout if missing", () => {
      const layouts: CustomUI[] = [
        { entity_id: DEFAULT_CUSTOM_UI_ID, name: "Default" } as CustomUI,
        { entity_id: "practice_ui", name: "Practice" } as CustomUI,
      ];
      const rawRace = {
        name: "Test Race",
      };
      const result = RaceEditorNormalizationHelper.normalizeRace(
        rawRace,
        layouts,
      );
      expect(result.group_options).toBeDefined();
      expect(result.fuel_options).toBeDefined();
      expect(result.digital_fuel_options).toBeDefined();
      expect(result.crash_and_learn_options).toBeDefined();
      expect(result.team_options).toBeDefined();
      expect(result.heat_scoring).toBeDefined();
      expect(result.overall_scoring).toBeDefined();
      expect(result.season_scoring).toBeDefined();
      expect(result.layout_id).toBe(DEFAULT_CUSTOM_UI_ID);
    });

    it("should normalize driver_lane_selection boolean", () => {
      const defaultRace = RaceEditorNormalizationHelper.normalizeRace({}, []);
      expect(defaultRace.driver_lane_selection).toBeFalse();

      const validTrue = RaceEditorNormalizationHelper.normalizeRace(
        { driver_lane_selection: true },
        [],
      );
      expect(validTrue.driver_lane_selection).toBeTrue();

      const validCamelTrue = RaceEditorNormalizationHelper.normalizeRace(
        { driverLaneSelection: true },
        [],
      );
      expect(validCamelTrue.driver_lane_selection).toBeTrue();

      const validLegacyString = RaceEditorNormalizationHelper.normalizeRace(
        { driver_lane_selection: "STEP_START" },
        [],
      );
      expect(validLegacyString.driver_lane_selection).toBeTrue();

      const validNone = RaceEditorNormalizationHelper.normalizeRace(
        { driver_lane_selection: "NONE" },
        [],
      );
      expect(validNone.driver_lane_selection).toBeFalse();

      const validDlsNone = RaceEditorNormalizationHelper.normalizeRace(
        { driver_lane_selection: "DLS_NONE" },
        [],
      );
      expect(validDlsNone.driver_lane_selection).toBeFalse();

      const validFalseStr = RaceEditorNormalizationHelper.normalizeRace(
        { driver_lane_selection: "FALSE" },
        [],
      );
      expect(validFalseStr.driver_lane_selection).toBeFalse();

      const validZeroStr = RaceEditorNormalizationHelper.normalizeRace(
        { driver_lane_selection: "0" },
        [],
      );
      expect(validZeroStr.driver_lane_selection).toBeFalse();
    });

    it("should normalize cars_stay_in_lanes and practice flags", () => {
      const defaultRace = RaceEditorNormalizationHelper.normalizeRace({}, []);
      expect(defaultRace.cars_stay_in_lanes).toBeFalse();
      expect(defaultRace.practice).toBeFalse();

      const customRace = RaceEditorNormalizationHelper.normalizeRace(
        { carsStayInLanes: true, practice: true },
        [],
      );
      expect(customRace.cars_stay_in_lanes).toBeTrue();
      expect(customRace.practice).toBeTrue();
    });
  });

  describe("normalizeTechFlagOptions (#1262)", () => {
    it("is off with the default thresholds for a race without them", () => {
      const result = RaceEditorNormalizationHelper.normalizeRace(
        { name: "Old race" },
        [{ entity_id: "default_classic_rc2", is_default: true } as any],
      );
      expect(result.tech_flag_options.enabled).toBeFalse();
      expect(result.tech_flag_options.lap_ahead_percent).toBe(4.0);
      expect(result.tech_flag_options.big_gap_percent).toBe(6.0);
      expect(result.tech_flag_options.min_field_size).toBe(6);
    });

    it("keeps saved settings and fills in what's missing", () => {
      const flags = RaceEditorNormalizationHelper.normalizeTechFlagOptions({
        enabled: true,
        best_lap_margin_in_seconds: true,
      });
      expect(flags.enabled).toBeTrue();
      expect(flags.best_lap_margin_in_seconds).toBeTrue();
      expect(flags.top_group_size).toBe(3);
    });

    it("is in the template for a new race, off", () => {
      const template = RaceEditorNormalizationHelper.createDefaultRaceTemplate(
        "track-1",
        "layout-1",
      );
      expect(template.tech_flag_options.enabled).toBeFalse();
    });
  });

  describe("createDefaultRaceTemplate", () => {
    it("should create a complete default race template", () => {
      const template = RaceEditorNormalizationHelper.createDefaultRaceTemplate(
        "track-1",
        "layout-1",
      );
      expect(template.entity_id).toBe("new");
      expect(template.track_entity_id).toBe("track-1");
      expect(template.layout_id).toBe("layout-1");
      expect(template.driver_lane_selection).toBeFalse();
      expect(template.cars_stay_in_lanes).toBeFalse();
      expect(template.practice).toBeFalse();
      expect(template.min_lap_time).toBe(1.5);
      expect(template.auto_yellow_on_min_lap_time).toBeFalse();
      expect(template.heat_times_through).toBe(1);
      expect(template.season_scoring.position_points.length).toBe(10);
      expect(template.crash_and_learn_options).toBeDefined();
      expect(template.crash_and_learn_options.enabled).toBeFalse();
      expect(template.driver_audio_overrides).toEqual({});
    });
  });

  describe("transformCustomRotationsToSnakeCase", () => {
    it("should transform camelCase rotation structures to snake_case", () => {
      const rotations = [
        {
          numDrivers: 4,
          heats: [{ driverIndices: [0, 1, 2, 3] }],
        },
      ];
      const result =
        RaceEditorNormalizationHelper.transformCustomRotationsToSnakeCase(
          rotations,
        );
      expect(result[0].num_drivers).toBe(4);
      expect(result[0].heats[0].driver_indices).toEqual([0, 1, 2, 3]);
    });
  });

  describe("buildRacePayload", () => {
    it("should clean up payload for persistence", () => {
      const race = {
        entity_id: "r1",
        name: "Grand Prix",
        track: { name: "Monaco" },
        driver_audio_overrides: {
          lapAudio: { type: "tts", url: "", text: "{driver.name}" },
        },
        heat_scoring: {
          finish_method: "Lap",
          allowFinish: "None",
        },
      };
      const payload = RaceEditorNormalizationHelper.buildRacePayload(race);
      expect(payload["@id"]).toBe(1);
      expect(payload.track).toBeUndefined();
      expect(payload.heat_scoring.allow_finish).toBe("None");
      expect(payload.driver_audio_overrides).toEqual({
        lapAudio: { type: "tts", url: "", text: "{driver.name}" },
      });
    });
  });
});
