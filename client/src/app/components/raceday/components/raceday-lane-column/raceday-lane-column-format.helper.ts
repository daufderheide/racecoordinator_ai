import { ColumnDefinition } from "@app/components/raceday/column_definition";
import { RacedayFormatUtils } from "@app/components/raceday/utils/raceday-format.utils";
import { RacedayLayoutUtils } from "@app/components/raceday/utils/raceday-layout.utils";
import { LaneColumnWidgetSettings } from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";

import {
  formatAdjustedLapValue,
  isOverallOrSeedDataSource,
} from "./raceday-lane-column.utils";
import {
  formatNonDriverColumnValue,
  resolveMissingDriverValue,
} from "./raceday-lane-column-interaction.helper";

export function resolveLaneColumnBadgeIndicatorValue(
  columnKey: string,
  hd: DriverHeatData,
  parent: any,
  settings: LaneColumnWidgetSettings,
  anchorCfg?: any,
): string | null {
  const isMinLap =
    columnKey === "minLapTimeIndicator" ||
    columnKey.startsWith("minLapTimeIndicator");
  const isDrift =
    !isMinLap &&
    (columnKey === "driftIndicator" || columnKey.startsWith("driftIndicator"));
  if (!isMinLap && !isDrift) return null;

  const isActive = isMinLap ? hd?.isMinLapTime : hd?.isLastLapDrift;
  if (!parent?.isUIEditorMode?.() && !isActive) return "";
  const customText = isMinLap
    ? anchorCfg?.minLapTimeText || settings.minLapTimeText
    : anchorCfg?.driftText || settings.driftText;
  const i18nKey = isMinLap ? "RD_MIN_LAP_TIME" : "RD_DRIFT_LAP";
  const fallback = isMinLap ? "MIN LAP" : "DRIFT";
  return (
    customText || parent?.translationService?.translate?.(i18nKey) || fallback
  );
}

export function resolveLaneColumnFormattedValue(
  hd: DriverHeatData | undefined,
  columnKey: string,
  parent: any,
  settings: LaneColumnWidgetSettings,
  bindingMode: string,
  colDef?: ColumnDefinition,
): string {
  const effectiveSettings =
    settings?.columnKey === columnKey
      ? settings
      : { ...(settings || {}), columnKey };
  if (RacedayLayoutUtils.isNonDriverColumnWidget(effectiveSettings)) {
    if (!hd && settings.emptyRowsMode === "blank") return "";
    return formatNonDriverColumnValue(
      hd,
      columnKey,
      effectiveSettings,
      "center-center",
      parent,
      colDef,
    );
  }
  if (!hd) {
    return resolveMissingDriverValue(
      columnKey,
      parent,
      settings,
      bindingMode,
      true,
    );
  }

  if (
    !RacedayFormatUtils.isEmptyDriver(hd) &&
    (columnKey === "driver.name" || columnKey === "driver.nickname") &&
    settings?.showTeamNameOnly
  ) {
    const teamObj =
      hd.participant?.team ||
      (hd.driver as any)?.team ||
      (hd as any)?.team ||
      (hd.actualDriver as any)?.team;
    const teamName = typeof teamObj === "string" ? teamObj : teamObj?.name;
    if (teamName) return teamName;
  }

  if (parent?.formatValue) {
    const effectiveColDef =
      colDef || parent.columns?.find((c: any) => c.propertyName === columnKey);
    return parent.formatValue(
      columnKey,
      RacedayFormatUtils.getPropertyValue(
        hd,
        columnKey,
        settings,
        "center-center",
        undefined,
        parent,
      ),
      hd,
      effectiveColDef,
      "center-center",
      settings,
    );
  }

  if (
    (columnKey === "driver.name" || columnKey === "driver.nickname") &&
    (settings?.showTeamNameOnly ||
      isOverallOrSeedDataSource(settings, parent, bindingMode))
  ) {
    const teamObj =
      hd.participant?.team ||
      (hd.driver as any)?.team ||
      (hd as any)?.team ||
      (hd.actualDriver as any)?.team;
    const teamName = typeof teamObj === "string" ? teamObj : teamObj?.name;
    if (teamName) return teamName;
  }

  const raw = RacedayFormatUtils.getPropertyValue(
    hd,
    columnKey,
    settings,
    "center-center",
    undefined,
    parent,
  );
  if (columnKey.split("_")[0] === "techFlag") return "";
  const badgeVal = resolveLaneColumnBadgeIndicatorValue(
    columnKey,
    hd,
    parent,
    settings,
  );
  if (badgeVal !== null) return badgeVal;
  if (columnKey === "averageScore" || columnKey.startsWith("averageScore")) {
    if (raw === null || raw === undefined) return "--";
    return Number(raw).toFixed(settings.lapDecimalPlaces ?? 2);
  }
  return formatAdjustedLapValue(raw, hd, columnKey);
}

export interface LaneScorePillItem {
  laneNumber: number;
  bgColor: string;
  fgColor: string;
  scoreText: string;
}

export const DEFAULT_LANE_COLORS = [
  "#ef4444",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#a855f7",
  "#06b6d4",
];

function extractDriverIdKey(entity: any): string {
  if (!entity) return "";
  const d =
    entity.participant?.driver ||
    entity.driver?.driver ||
    entity.driver ||
    entity.actualDriver ||
    entity;
  const id = d?.entity_id || d?.entityId || d?.driverId || d?.objectId || "";
  if (id) return String(id);
  const name = d?.nickname || d?.name || "";
  return String(name).trim().toLowerCase();
}

export function resolveLaneColumnRankNumber(
  hd: DriverHeatData | any,
  targetIndex: number,
  isOverall: boolean,
  columnKey?: string,
  parent?: any,
  formattedValue?: string,
): number {
  const baseKey = columnKey ? columnKey.split("_")[0] : "";
  if (baseKey === "rankHeat" || baseKey === "rankGroup") {
    const heatRank =
      baseKey === "rankHeat"
        ? Number(
            parent?.driverRankings?.get?.(hd?.objectId) ??
              parent?.getDriverRanking?.(hd?.objectId) ??
              hd?.rank ??
              0,
          )
        : Number(hd?.rank ?? 0);
    if (Number.isFinite(heatRank) && heatRank > 0) return heatRank;
    if (formattedValue) {
      const parsed = Number(formattedValue);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return 0;
  }
  const rank = Number(hd?.participant?.rank ?? hd?.rank ?? 0);
  if (Number.isFinite(rank) && rank > 0) return rank;
  if (formattedValue) {
    const parsed = Number(formattedValue);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return isOverall ? targetIndex + 1 : 0;
}

export function resolveLaneColumnOverallLaneScores(
  hd: DriverHeatData | any,
  parent: any,
  targetIndex: number,
): LaneScorePillItem[] {
  const track = parent?.track || parent?.race?.track;
  const rawLanes: any[] = track?.lanes || [];
  const laneCount =
    rawLanes.length > 0 ? rawLanes.length : parent?.isUIEditorMode?.() ? 3 : 0;
  if (laneCount <= 0) return [];

  const race = parent?.race;
  const rm = race?.heat_scoring?.heatRanking;
  const isTimeScore =
    rm === 2 || rm === 3 || rm === "FASTEST_LAP" || rm === "TOTAL_TIME";
  const isFastest = rm === 2 || rm === "FASTEST_LAP";

  const driverKey = extractDriverIdKey(hd);
  const scores: (number | null)[] = Array(laneCount).fill(null);

  if (driverKey) {
    const heatMap = new Map<string, any>();
    for (const h of parent?.heats || []) {
      if (h?.objectId) heatMap.set(h.objectId, h);
    }
    if (parent?.heat?.objectId) {
      heatMap.set(parent.heat.objectId, parent.heat);
    }
    for (const heat of heatMap.values()) {
      for (const cand of heat?.heatDrivers || []) {
        if (extractDriverIdKey(cand) !== driverKey) continue;
        const laneIdx = cand.laneIndex ?? -1;
        if (laneIdx < 0 || laneIdx >= laneCount) continue;
        const val = isFastest
          ? cand.bestLapTime
          : rm === 3 || rm === "TOTAL_TIME"
            ? cand.totalTime
            : cand.lapCount;
        if (typeof val !== "number" || !Number.isFinite(val)) continue;
        if (scores[laneIdx] === null) {
          scores[laneIdx] = val;
        } else if (isFastest) {
          scores[laneIdx] =
            val > 0 ? Math.min(scores[laneIdx]!, val) : scores[laneIdx];
        } else {
          scores[laneIdx]! += val;
        }
      }
    }
  } else if (parent?.isUIEditorMode?.()) {
    scores[targetIndex % laneCount] = 3;
  }

  return Array.from({ length: laneCount }, (_, idx) => {
    const lane = rawLanes[idx];
    const score = scores[idx];
    const scoreText =
      score !== null && score > 0
        ? score.toFixed(isTimeScore ? 3 : 2)
        : isTimeScore
          ? "--.---"
          : "--.--";
    return {
      laneNumber: idx + 1,
      bgColor:
        lane?.background_color ||
        DEFAULT_LANE_COLORS[idx % DEFAULT_LANE_COLORS.length],
      fgColor: lane?.foreground_color || "#ffffff",
      scoreText,
    };
  });
}
