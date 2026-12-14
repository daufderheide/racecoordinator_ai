import { RacedayFormatUtils } from "@app/components/raceday/utils/raceday-format.utils";
import {
  LaneColumnWidgetSettings,
  LastLapArrowDirection,
  LastLapComparisonType,
} from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";

import { isOverallDataSource } from "./raceday-lane-column.utils";

export type LastLapIndicatorState = "better" | "worse" | "none";

export interface LastLapIndicatorResult {
  state: LastLapIndicatorState;
  lastLapTime: number;
  comparisonTime: number;
  comparison: LastLapComparisonType;
  arrowDirection: LastLapArrowDirection;
}

export interface LastLapComparisonOption {
  value: LastLapComparisonType;
  labelKey: string;
}

export const LAST_LAP_COMPARISON_OPTIONS: readonly LastLapComparisonOption[] = [
  { value: "personal_avg", labelKey: "UE_LAST_LAP_COMP_PERSONAL_AVG" },
  { value: "personal_median", labelKey: "UE_LAST_LAP_COMP_PERSONAL_MEDIAN" },
  { value: "previous_lap", labelKey: "UE_LAST_LAP_COMP_PREVIOUS_LAP" },
  { value: "personal_best", labelKey: "UE_LAST_LAP_COMP_PERSONAL_BEST" },
  { value: "heat_leader_last", labelKey: "UE_LAST_LAP_COMP_HEAT_LEADER_LAST" },
  { value: "heat_leader_avg", labelKey: "UE_LAST_LAP_COMP_HEAT_LEADER_AVG" },
  {
    value: "heat_leader_median",
    labelKey: "UE_LAST_LAP_COMP_HEAT_LEADER_MEDIAN",
  },
  { value: "heat_leader_best", labelKey: "UE_LAST_LAP_COMP_HEAT_LEADER_BEST" },
  {
    value: "overall_personal_avg",
    labelKey: "UE_LAST_LAP_COMP_OVERALL_PERSONAL_AVG",
  },
  {
    value: "overall_personal_median",
    labelKey: "UE_LAST_LAP_COMP_OVERALL_PERSONAL_MEDIAN",
  },
  {
    value: "overall_personal_best",
    labelKey: "UE_LAST_LAP_COMP_OVERALL_PERSONAL_BEST",
  },
  {
    value: "overall_leader_last",
    labelKey: "UE_LAST_LAP_COMP_OVERALL_LEADER_LAST",
  },
  {
    value: "overall_leader_avg",
    labelKey: "UE_LAST_LAP_COMP_OVERALL_LEADER_AVG",
  },
  {
    value: "overall_leader_median",
    labelKey: "UE_LAST_LAP_COMP_OVERALL_LEADER_MEDIAN",
  },
  {
    value: "overall_leader_best",
    labelKey: "UE_LAST_LAP_COMP_OVERALL_LEADER_BEST",
  },
  { value: "lane_record", labelKey: "UE_LAST_LAP_COMP_LANE_RECORD" },
  { value: "best_race_lap", labelKey: "UE_LAST_LAP_COMP_BEST_RACE_LAP" },
  { value: "overall_record", labelKey: "UE_LAST_LAP_COMP_OVERALL_RECORD" },
  { value: "custom", labelKey: "UE_LAST_LAP_COMP_CUSTOM" },
];

const COMPARISON_EPSILON = 0.0005;

/** Checks whether a column key or widget type represents the heat last lap indicator. */
export function isHeatLastLapTimeIndicatorProperty(
  key: string | undefined,
): boolean {
  if (!key) return false;
  const base = key.split("_")[0];
  return base === "lastLapTimeIndicator" || base === "last-lap-time-indicator";
}

/** Checks whether a column key or widget type represents the overall last lap indicator. */
export function isOverallLastLapTimeIndicatorProperty(
  key: string | undefined,
): boolean {
  if (!key) return false;
  const base = key.split("_")[0];
  return (
    base === "overallLastLapTimeIndicator" ||
    base === "overall-last-lap-time-indicator"
  );
}

/** Checks whether a column key or widget type represents any last lap time indicator. */
export function isLastLapTimeIndicatorProperty(
  key: string | undefined,
): boolean {
  return (
    isHeatLastLapTimeIndicatorProperty(key) ||
    isOverallLastLapTimeIndicatorProperty(key)
  );
}

/** Returns the default comparison metric for heat vs overall last lap indicator. */
export function getDefaultLastLapComparison(
  columnKey: string | undefined,
  isOverall?: boolean,
): LastLapComparisonType {
  if (isOverall || isOverallLastLapTimeIndicatorProperty(columnKey)) {
    return "overall_personal_avg";
  }
  return "personal_avg";
}

/** Resolves effective indicator configuration from column, inset, or lane-view settings. */
export function resolveLastLapIndicatorConfig(
  columnKey: string,
  settings: Partial<LaneColumnWidgetSettings> | Record<string, any> | undefined,
  parent: any,
  anchor?: string,
): {
  isOverall: boolean;
  comparison: LastLapComparisonType;
  customTime: number;
  arrowDirection: LastLapArrowDirection;
} {
  const s = (settings || {}) as Record<string, any>;
  const isOverall =
    isOverallLastLapTimeIndicatorProperty(columnKey) ||
    isOverallDataSource(s as any, parent, s["bindingMode"]);

  const isInset = Boolean(anchor && anchor !== "center-center");
  const anchorCfg = isInset ? s["insetsConfig"]?.[anchor!] : undefined;
  const parentLaneView = parent?.laneViewWidgetSettings;

  const comparison: LastLapComparisonType =
    anchorCfg?.lastLapComparison ||
    s["lastLapComparison"] ||
    s["columnLastLapComparison"]?.[columnKey] ||
    parentLaneView?.["columnLastLapComparison"]?.[columnKey] ||
    getDefaultLastLapComparison(columnKey, isOverall);

  const rawCustomTime =
    anchorCfg?.lastLapCustomTime ??
    s["lastLapCustomTime"] ??
    s["columnLastLapCustomTime"]?.[columnKey] ??
    parentLaneView?.["columnLastLapCustomTime"]?.[columnKey] ??
    0;

  const arrowDirection: LastLapArrowDirection =
    anchorCfg?.lastLapArrowDirection ||
    s["lastLapArrowDirection"] ||
    s["columnLastLapArrowDirection"]?.[columnKey] ||
    parentLaneView?.["columnLastLapArrowDirection"]?.[columnKey] ||
    "up_better";

  return {
    isOverall,
    comparison,
    customTime: Number(rawCustomTime) > 0 ? Number(rawCustomTime) : 0,
    arrowDirection,
  };
}

function getValidHeatLaps(hd: DriverHeatData): number[] {
  return (hd.lapTimes || []).filter((t) => typeof t === "number" && t > 0);
}

function resolveDriverLastLapTime(
  hd: DriverHeatData,
  isOverall: boolean,
): number {
  if (isOverall) {
    if (hd.laneIndex >= 0 && hd.lastLapTime > 0) {
      return hd.lastLapTime;
    }
    const overallLast =
      (hd as any).overallLastLapTime ||
      (hd.participant as any)?.lastLapTime ||
      (hd.participant as any)?.last_lap_time ||
      (hd as any).currentLapTime ||
      0;
    if (overallLast > 0) return overallLast;
  }
  return hd.lastLapTime > 0 ? hd.lastLapTime : 0;
}

function resolvePreviousPersonalBest(
  lastLapTime: number,
  bestLapTime: number,
  previousBestLapTime: number,
  validHeatLaps: number[],
): number {
  if (previousBestLapTime > 0) {
    return previousBestLapTime;
  }
  if (validHeatLaps.length >= 2) {
    const priorLaps = validHeatLaps.slice(0, -1);
    const minPrior = Math.min(...priorLaps);
    if (Number.isFinite(minPrior) && minPrior > 0) {
      return minPrior;
    }
  }
  if (
    bestLapTime > 0 &&
    Math.abs(lastLapTime - bestLapTime) > COMPARISON_EPSILON
  ) {
    return bestLapTime;
  }
  return 0;
}

function resolveHeatPersonalBest(
  hd: DriverHeatData,
  parent: any,
  isOverall: boolean,
  lastLapTime: number,
  validHeatLaps: number[],
): number {
  const prevHeatBest =
    validHeatLaps.length >= 2 ? Math.min(...validHeatLaps.slice(0, -1)) : 0;
  if (prevHeatBest > 0) return prevHeatBest;
  if (
    hd.bestLapTime > 0 &&
    Math.abs(lastLapTime - hd.bestLapTime) > COMPARISON_EPSILON
  ) {
    return hd.bestLapTime;
  }
  if (!isOverall) return 0;
  return resolveOverallPersonalBest(hd, parent, lastLapTime, validHeatLaps);
}

function resolveOverallPersonalBest(
  hd: DriverHeatData,
  parent: any,
  lastLapTime: number,
  validHeatLaps: number[],
): number {
  const participant: any = hd.participant;
  const overallBest =
    parent?.getOverallPersonalBest?.(hd) ||
    (hd as any).overallBestLapTime ||
    participant?.bestLapTime ||
    hd.bestLapTime ||
    0;
  const overallPrevBest =
    (hd as any).overallPreviousBestLapTime ||
    participant?.previousBestLapTime ||
    participant?.previous_best_lap_time ||
    0;
  return resolvePreviousPersonalBest(
    lastLapTime,
    overallBest,
    overallPrevBest,
    validHeatLaps,
  );
}

function resolvePersonalComparisonTime(
  comparison: LastLapComparisonType,
  hd: DriverHeatData,
  parent: any,
  isOverall: boolean,
  lastLapTime: number,
): number | undefined {
  const validHeatLaps = getValidHeatLaps(hd);
  const participant: any = hd.participant;
  const ovAvg = () =>
    parent?.getOverallPersonalAvg?.(hd) ||
    (hd as any).overallAverageLapTime ||
    participant?.averageLapTime ||
    0;
  const ovMed = () =>
    parent?.getOverallPersonalMedian?.(hd) ||
    (hd as any).overallMedianLapTime ||
    participant?.medianLapTime ||
    0;

  switch (comparison) {
    case "previous_lap": {
      const overallPrev =
        isOverall &&
        ((hd as any).overallPreviousLapTime ||
          participant?.previousLapTime ||
          participant?.previous_lap_time ||
          0);
      if (overallPrev && overallPrev > 0) return overallPrev;
      return validHeatLaps.length >= 2
        ? validHeatLaps[validHeatLaps.length - 2]
        : 0;
    }
    case "personal_avg":
      return hd.averageLapTime > 0
        ? hd.averageLapTime
        : isOverall
          ? ovAvg()
          : 0;
    case "personal_median":
      return hd.medianLapTime > 0 ? hd.medianLapTime : isOverall ? ovMed() : 0;
    case "personal_best":
      return resolveHeatPersonalBest(
        hd,
        parent,
        isOverall,
        lastLapTime,
        validHeatLaps,
      );
    case "overall_personal_avg":
      return ovAvg() || hd.averageLapTime || 0;
    case "overall_personal_median":
      return ovMed() || hd.medianLapTime || 0;
    case "overall_personal_best":
      return resolveOverallPersonalBest(hd, parent, lastLapTime, validHeatLaps);
    default:
      return undefined;
  }
}

function resolveComparisonTime(
  comparison: LastLapComparisonType,
  hd: DriverHeatData,
  parent: any,
  isOverall: boolean,
  lastLapTime: number,
  customTime: number,
): number {
  const personal = resolvePersonalComparisonTime(
    comparison,
    hd,
    parent,
    isOverall,
    lastLapTime,
  );
  if (personal !== undefined) return personal;

  switch (comparison) {
    case "heat_leader_last":
      return (
        parent?.heatLeaderLastTime ||
        parent?.getLeaderHeatDriver?.()?.lastLapTime ||
        0
      );
    case "heat_leader_avg":
      return (
        parent?.heatLeaderAvgTime ||
        parent?.getLeaderHeatDriver?.()?.averageLapTime ||
        0
      );
    case "heat_leader_median":
      return (
        parent?.heatLeaderMedianTime ||
        parent?.getLeaderHeatDriver?.()?.medianLapTime ||
        0
      );
    case "heat_leader_best":
      return (
        parent?.heatLeaderBestTime ||
        parent?.heatBestTime ||
        parent?.getLeaderHeatDriver?.()?.bestLapTime ||
        0
      );
    case "overall_leader_last":
      return (
        parent?.overallLeaderLastTime ||
        parent?.getLeaderOverallParticipant?.()?.lastLapTime ||
        0
      );
    case "overall_leader_avg":
      return (
        parent?.overallLeaderAvgTime ||
        parent?.getLeaderOverallParticipant?.()?.averageLapTime ||
        0
      );
    case "overall_leader_median":
      return (
        parent?.overallLeaderMedianTime ||
        parent?.getLeaderOverallParticipant?.()?.medianLapTime ||
        0
      );
    case "overall_leader_best":
      return (
        parent?.overallLeaderBestTime ||
        parent?.bestRaceLapTime ||
        parent?.raceRecordLapTime ||
        0
      );
    case "lane_record":
      return (
        (hd.laneIndex >= 0
          ? parent?.getLaneRecordEntry?.(hd.laneIndex)?.value
          : 0) ||
        parent?.raceRecordLapTime ||
        0
      );
    case "best_race_lap":
      return (
        (hd.laneIndex >= 0
          ? parent?.getBestRaceLapEntry?.(hd.laneIndex)?.value
          : 0) ||
        parent?.currentRaceBestTime ||
        parent?.bestRaceLapTime ||
        0
      );
    case "overall_record":
      return (
        parent?.raceRecordLapTime ||
        parent?.bestRaceLapTime ||
        parent?.currentRaceBestTime ||
        0
      );
    case "custom":
      return customTime > 0 ? customTime : 0;
    default:
      return 0;
  }
}

/** Returns localized tooltip text for the resolved indicator state. */
export function resolveLastLapIndicatorTitle(
  result: LastLapIndicatorResult,
  translate: (key: string) => string,
): string {
  if (result.state === "better") {
    return translate("RD_LAST_LAP_FASTER_TOOLTIP");
  }
  if (result.state === "worse") {
    return translate("RD_LAST_LAP_SLOWER_TOOLTIP");
  }
  return "";
}

/** Reads the comparison metric configured for an inset slot. */
export function getInsetLastLapComparison(
  cfg: Record<string, any>,
  insetKey: string | undefined,
): LastLapComparisonType {
  if (cfg["lastLapComparison"]) {
    return cfg["lastLapComparison"] as LastLapComparisonType;
  }
  return getDefaultLastLapComparison(insetKey);
}

/** Reads the custom target time configured for an inset slot. */
export function getInsetLastLapCustomTime(cfg: Record<string, any>): number {
  return Number(cfg["lastLapCustomTime"]) > 0
    ? Number(cfg["lastLapCustomTime"])
    : 0;
}

/** Reads the arrow direction configured for an inset slot. */
export function getInsetLastLapArrowDirection(
  cfg: Record<string, any>,
): LastLapArrowDirection {
  return cfg["lastLapArrowDirection"] === "down_better"
    ? "down_better"
    : "up_better";
}

/**
 * Computes whether a driver's last lap is better (faster) or worse (slower)
 * than the configured comparison metric.
 */
export function resolveLastLapIndicatorResult(
  columnKey: string,
  targetDriver: DriverHeatData | null | undefined,
  parent: any,
  settings: Partial<LaneColumnWidgetSettings> | Record<string, any> | undefined,
  anchor?: string,
  isUIEditorMode: boolean = false,
  targetIndex: number = 0,
): LastLapIndicatorResult {
  const { isOverall, comparison, customTime, arrowDirection } =
    resolveLastLapIndicatorConfig(columnKey, settings, parent, anchor);

  if (!targetDriver || RacedayFormatUtils.isEmptyDriver(targetDriver)) {
    return {
      state: isUIEditorMode
        ? targetIndex % 2 === 0
          ? "better"
          : "worse"
        : "none",
      lastLapTime: 0,
      comparisonTime: 0,
      comparison,
      arrowDirection,
    };
  }

  const lastLapTime = resolveDriverLastLapTime(targetDriver, isOverall);
  const comparisonTime = resolveComparisonTime(
    comparison,
    targetDriver,
    parent,
    isOverall,
    lastLapTime,
    customTime,
  );

  if (lastLapTime <= 0 || comparisonTime <= 0) {
    return {
      state: isUIEditorMode
        ? targetIndex % 2 === 0
          ? "better"
          : "worse"
        : "none",
      lastLapTime,
      comparisonTime,
      comparison,
      arrowDirection,
    };
  }

  const diff = lastLapTime - comparisonTime;
  if (diff < -COMPARISON_EPSILON) {
    return {
      state: "better",
      lastLapTime,
      comparisonTime,
      comparison,
      arrowDirection,
    };
  }
  if (diff > COMPARISON_EPSILON) {
    return {
      state: "worse",
      lastLapTime,
      comparisonTime,
      comparison,
      arrowDirection,
    };
  }

  return {
    state: isUIEditorMode
      ? targetIndex % 2 === 0
        ? "better"
        : "worse"
      : "none",
    lastLapTime,
    comparisonTime,
    comparison,
    arrowDirection,
  };
}
