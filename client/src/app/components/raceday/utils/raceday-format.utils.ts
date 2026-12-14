import { ColumnDefinition } from "@app/components/raceday/column_definition";
import { Driver } from "@app/models/driver";
import { AllowFinish } from "@app/models/heat_scoring";
import { OverallRanking } from "@app/models/overall_scoring";
import { Race } from "@app/models/race";
import { Track } from "@app/models/track";
import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import {
  formatTimerDisplay,
  TimerFormatOptions,
} from "@app/utils/timer-format.utils";

import { RacedayAverageScoreUtils } from "./raceday-average-score.utils";
import { RacedayDriverFormatUtils } from "./raceday-driver-format.utils";
import { RacedayFlagFormatUtils } from "./raceday-flag-format.utils";
import { RacedayGapFormatUtils } from "./raceday-gap-format.utils";
import { RacedayLayoutUtils } from "./raceday-layout.utils";
import { RacedayOverallFormatUtils } from "./raceday-overall-format.utils";
import { RacedayTelemetryFormatUtils } from "./raceday-telemetry-format.utils";
import { resolveRacedayTimerFormatOptions } from "./raceday-timer-format.utils";

export interface FormatContext {
  translate: (key: string) => string;
  getRace: () => Race | undefined;
  getTrack: () => Track | undefined;
  getDriverRanking: (objectId: string) => number | undefined;
  getFlagType: () => any;
  getFlagUrl: (flag: any) => string;
  getFullUrl: (url: string | undefined) => string;
  getImageSetUrl: (hd: DriverHeatData, propertyName: string) => string;
  laneViewWidgetSettings?: any;
  getParticipant?: (hd: DriverHeatData) => any;
  getDriverOverallRanking?: (hd: DriverHeatData) => number | undefined;
  getDriverGroupRanking?: (hd: DriverHeatData) => number | undefined;
  getLaneQrCodeUrl?: (laneIndex: number) => string;
  getDriverViewQrCodeUrl?: (hd: DriverHeatData) => string;
  isDriverFinished?: (hd: DriverHeatData, scoring?: any) => boolean;
  areAllDriversFinished?: () => boolean;
  isRaceOver?: () => boolean;
  getRaceState?: () => RaceState | number | undefined;
  raceState?: RaceState | number;
  isWarmup?: () => boolean;
  isCooldown?: () => boolean;
  getLaneRecordEntry?: (laneIndex: number) => any;
  getBestRaceLapEntry?: (laneIndex: number) => any;
  formatDate?: (date: any) => string;
  getHeats?: () => any[];
  getCurrentHeat?: () => any;
  getSortedHeatDrivers?: () => DriverHeatData[];
  getHeatTime?: () => number;
  isUIEditorMode?: () => boolean;
  isLayoutCustomizing?: boolean;
}

export class RacedayFormatUtils {
  static isEmptyDriver(hd: DriverHeatData | any): boolean {
    if (!hd) return true;
    if (
      hd.isEmpty === true ||
      (typeof hd.isEmpty === "function" && hd.isEmpty())
    )
      return true;
    if (
      hd.isEmptyLane === true ||
      (typeof hd.isEmptyLane === "function" && hd.isEmptyLane())
    )
      return true;
    if (hd.actualDriver && !Driver.isEmpty(hd.actualDriver)) return false;
    if (hd.actualDriver && Driver.isEmpty(hd.actualDriver)) return true;

    const team = hd.participant?.team || hd.driver?.team || (hd as any).team;
    if (team && (team.name || team.entity_id)) return false;

    const nestedDriver = hd.driver?.driver || hd.participant?.driver;
    if (nestedDriver && !Driver.isEmpty(nestedDriver)) return false;
    if (nestedDriver && Driver.isEmpty(nestedDriver)) return true;

    if (hd.driver && !hd.driver.driver) return Driver.isEmpty(hd.driver);
    return true;
  }

  private static hasCrossedStartLine(hd: DriverHeatData | any): boolean {
    const reactionTime = hd?.reactionTime ?? hd?.reaction_time ?? 0;
    const falseStarts = hd?.falseStarts ?? hd?.false_starts ?? 0;
    // When a false start occurs without restarting the heat, the server sets
    // reactionTime = 0.0 (instead of -1.0) so the next crossing counts as lap 1.
    return reactionTime > 0 || (falseStarts > 0 && reactionTime >= 0);
  }

  static hasHeatData(hd: DriverHeatData | any): boolean {
    if (!hd || this.isEmptyDriver(hd)) return false;
    const hasReaction = this.hasCrossedStartLine(hd);
    const hasLaps =
      (hd.lapTimes && hd.lapTimes.length > 0) ||
      (hd.laps && hd.laps.length > 0) ||
      (hd.physicalLapCount ?? hd.physical_lap_count ?? 0) > 0 ||
      (hd.lapCount ?? hd.lap_count ?? 0) > 0;
    const hasTime =
      (hd.totalTime ?? hd.total_time ?? hd._totalTime ?? 0) > 0 ||
      (hd.bestLapTime ?? hd.best_lap_time ?? hd._bestLapTime ?? 0) > 0 ||
      (hd.lastLapTime ?? hd.last_lap_time ?? hd._lastLapTime ?? 0) > 0 ||
      (hd.averageLapTime ?? hd.average_lap_time ?? 0) > 0;
    const hasAdjustment =
      (hd.userLaps !== undefined && hd.userLaps !== 0) ||
      (hd.penaltyLaps !== undefined && hd.penaltyLaps !== 0) ||
      (hd.autoCalculatedLaps !== undefined && hd.autoCalculatedLaps !== 0) ||
      (hd.adjustedLapCount !== undefined && hd.adjustedLapCount !== 0);
    const isFinished = hd.isFinished === true || hd.finished === true;
    return hasReaction || hasLaps || hasTime || hasAdjustment || isFinished;
  }

  static isAllowFinish(race?: Race): boolean {
    if (!race) return false;
    const scoring: any = race.heat_scoring ?? (race as any).heatScoring;
    if (!scoring) return false;
    const af = scoring.allowFinish ?? scoring.allow_finish;
    return (
      af === AllowFinish.AF_ALLOW ||
      af === "Allow" ||
      af === "AF_ALLOW" ||
      af === AllowFinish.AF_SINGLE_LAP ||
      af === "SingleLap" ||
      af === "AF_SINGLE_LAP" ||
      af === AllowFinish.AF_SINGLE_LAP_AUTO_SEGMENTS ||
      af === "SingleLapAutoSegments" ||
      af === "AF_SINGLE_LAP_AUTO_SEGMENTS" ||
      af === 1 ||
      af === 2 ||
      af === 4
    );
  }

  static isHeatOrRaceOver(ctx?: FormatContext, hd?: DriverHeatData): boolean {
    if (!ctx) return false;
    if (ctx.isRaceOver && ctx.isRaceOver()) return true;
    const raceState =
      ctx.raceState !== undefined
        ? ctx.raceState
        : ctx.getRaceState
          ? ctx.getRaceState()
          : undefined;
    if (
      raceState === RaceState.HEAT_OVER ||
      raceState === RaceState.RACE_OVER ||
      raceState === (RaceState as any).HEAT_OVER ||
      raceState === (RaceState as any).RACE_OVER
    ) {
      return true;
    }
    if (hd && (hd.isFinished || (hd as any).finished)) {
      return true;
    }
    if (
      hd &&
      ctx.isDriverFinished &&
      ctx.isDriverFinished(
        hd,
        ctx.getRace()?.heat_scoring ?? (ctx.getRace() as any)?.heatScoring,
      )
    ) {
      return true;
    }
    if (ctx.areAllDriversFinished && ctx.areAllDriversFinished()) {
      return true;
    }
    return false;
  }

  static isPointsRace(race?: any): boolean {
    if (!race) return false;
    const method =
      race?.overall_scoring?.rankingMethod ??
      race?.overall_scoring?.ranking_method ??
      race?.overallScoring?.rankingMethod ??
      race?.overallScoring?.ranking_method;
    return (
      method === OverallRanking.OR_POINTS || method === "POINTS" || method === 4
    );
  }

  static getPropertyValue(
    heatDriver: DriverHeatData,
    propertyPath: string,
    settings?: any,
    anchor?: string,
    ctx?: FormatContext,
    parent?: any,
  ): any {
    if (!propertyPath) return undefined;
    const baseKey = propertyPath.split(".")[0].split("_")[0];
    const effectiveSettings = settings ?? ctx?.laneViewWidgetSettings;
    if (
      RacedayLayoutUtils.isTrackCallColumnKey(baseKey) &&
      RacedayLayoutUtils.isNonDriverColumnWidget(effectiveSettings)
    ) {
      if (baseKey === "trackCalls") {
        const heat =
          ctx?.getCurrentHeat?.() ?? parent?.heat ?? parent?.currentHeat;
        return heat?.trackCalls ?? (heat as any)?.track_calls ?? 0;
      }
      const race = ctx?.getRace?.() ?? parent?.race;
      return race?.total_track_calls ?? (race as any)?.totalTrackCalls ?? 0;
    }
    if (!heatDriver) return undefined;
    if (baseKey === "points" || baseKey === "heatPoints") {
      return (
        (heatDriver as any)?.points ?? (heatDriver as any)?.heat_points ?? 0
      );
    }
    const participant = ctx?.getParticipant
      ? ctx.getParticipant(heatDriver)
      : (heatDriver.participant ??
        (heatDriver as any).actualDriver?.participant);
    const overallVal = RacedayOverallFormatUtils.extractOverallPropertyValue(
      participant,
      heatDriver,
      baseKey,
      settings,
      anchor,
    );
    if (overallVal !== undefined) {
      return overallVal;
    }
    if (baseKey === "averageScore") {
      return RacedayAverageScoreUtils.calculateAverageScore(
        heatDriver,
        settings,
        anchor,
        ctx,
        parent,
      );
    }
    if (baseKey === "driftIndicator") {
      return heatDriver.isLastLapDrift;
    }
    if (baseKey === "minLapTimeIndicator") {
      return heatDriver.isMinLapTime;
    }
    if (RacedayLayoutUtils.isLastLapTimeIndicatorProperty(baseKey)) {
      return "";
    }
    if (baseKey === "techFlag") return "";
    if (baseKey === "gap") {
      const config =
        anchor && anchor !== "center-center" && settings?.insetsConfig?.[anchor]
          ? settings.insetsConfig[anchor]
          : settings;
      const target = config?.gapTarget || "leader";
      const mode = config?.gapMode || "always_time";
      if (target === "position") {
        if (mode === "always_laps") return heatDriver.gapPositionLaps;
        if (mode === "laps_and_time") return heatDriver.gapPositionF1;
        return heatDriver.gapPosition;
      } else {
        if (mode === "always_laps") return heatDriver.gapLeaderLaps;
        if (mode === "laps_and_time") return heatDriver.gapLeaderF1;
        return heatDriver.gapLeader;
      }
    }
    const parts = propertyPath.split(".").map((part) => part.split("_")[0]);
    let value: any = heatDriver;
    for (const part of parts) {
      if (value === undefined || value === null) return undefined;
      value = value[part];
    }
    return value;
  }

  static extractOverallPropertyValue(
    p: any,
    heatDriver: any,
    baseKey: string,
    settings?: any,
    anchor?: string,
  ): any {
    return RacedayOverallFormatUtils.extractOverallPropertyValue(
      p,
      heatDriver,
      baseKey,
      settings,
      anchor,
    );
  }

  static resolveTimerFormatOptions(
    colKey: string,
    settings: any,
    isInset?: boolean,
    insetDecimals?: number,
    propertyKey?: string,
  ): TimerFormatOptions | undefined {
    return resolveRacedayTimerFormatOptions(
      colKey,
      settings,
      isInset,
      insetDecimals,
      propertyKey,
    );
  }

  static formatValue(
    propertyName: string,
    value: any,
    hd: DriverHeatData,
    column: ColumnDefinition | undefined,
    ctx: FormatContext,
    anchor?: string,
  ): string {
    if (!propertyName) return "";
    const baseKey = propertyName.split("_")[0];
    if (
      RacedayLayoutUtils.isTrackCallColumnKey(baseKey) &&
      RacedayLayoutUtils.isNonDriverColumnWidget(ctx?.laneViewWidgetSettings)
    ) {
      if (baseKey === "trackCalls") {
        const heat = ctx?.getCurrentHeat?.();
        const calls =
          value ?? heat?.trackCalls ?? (heat as any)?.track_calls ?? 0;
        return String(calls);
      }
      const race = ctx?.getRace?.();
      const totalCalls =
        value ?? race?.total_track_calls ?? (race as any)?.totalTrackCalls ?? 0;
      return String(totalCalls);
    }
    const isInset = Boolean(anchor && anchor !== "center-center");
    const colKey = column?.propertyName || baseKey;

    const { timeDecimals, lapDecimals, timePlaceholder, lapPlaceholder } =
      this.resolveDecimalsAndPlaceholders(
        colKey,
        baseKey,
        column,
        ctx,
        isInset,
      );

    if (
      baseKey.startsWith("overall") ||
      baseKey === "totalLaps" ||
      baseKey === "raceTotalLaps" ||
      baseKey === "heatsRaced" ||
      baseKey === "heatsRemaining"
    ) {
      const overallStr = RacedayOverallFormatUtils.formatOverallValue(
        baseKey,
        value,
        hd,
        ctx,
        timePlaceholder,
        lapPlaceholder,
        timeDecimals,
        lapDecimals,
        colKey,
        isInset,
        column,
        anchor,
      );
      if (overallStr !== null) return overallStr;
    }

    if (this.isEmptyDriver(hd)) {
      const emptyStr = this.formatEmptyDriverValue(
        baseKey,
        propertyName,
        isInset,
        timePlaceholder,
        lapPlaceholder,
        ctx,
        anchor,
      );
      if (emptyStr !== null) return emptyStr;
    }

    return this.formatNonOverallValue(
      baseKey,
      propertyName,
      value,
      hd,
      column,
      ctx,
      timeDecimals,
      lapDecimals,
      timePlaceholder,
      lapPlaceholder,
      colKey,
      isInset,
      anchor,
    );
  }

  private static resolveDecimalsAndPlaceholders(
    colKey: string,
    baseKey: string,
    column: ColumnDefinition | undefined,
    ctx: FormatContext,
    isInset: boolean,
  ): {
    timeDecimals: number;
    lapDecimals: number;
    timePlaceholder: string;
    lapPlaceholder: string;
  } {
    const customColDecimals =
      ctx.laneViewWidgetSettings?.columnDecimals ||
      ctx.laneViewWidgetSettings?.columnDecimalPlaces;
    const colDecimalOverride = customColDecimals
      ? (customColDecimals[column?.propertyName ?? ""] ??
        customColDecimals[colKey] ??
        customColDecimals[baseKey] ??
        (baseKey.startsWith("ghostPacing")
          ? Object.entries(customColDecimals).find(([k]) =>
              k.startsWith("ghostPacing"),
            )?.[1]
          : undefined))
      : undefined;
    const colSubsecondDec =
      ctx.laneViewWidgetSettings?.columnTimeSubsecondDecimals?.[
        column?.propertyName ?? ""
      ] ??
      ctx.laneViewWidgetSettings?.columnTimeSubsecondDecimals?.[colKey] ??
      ctx.laneViewWidgetSettings?.columnTimeSubsecondDecimals?.[baseKey];
    const effColDecimal = colDecimalOverride ?? colSubsecondDec;

    const timeDecimals = isInset
      ? ctx.laneViewWidgetSettings?.insetTimeDecimalPlaces !== undefined
        ? Number(ctx.laneViewWidgetSettings.insetTimeDecimalPlaces)
        : 3
      : effColDecimal !== undefined &&
          effColDecimal !== null &&
          effColDecimal !== ""
        ? Number(effColDecimal)
        : ctx.laneViewWidgetSettings?.timeDecimalPlaces !== undefined
          ? Number(ctx.laneViewWidgetSettings.timeDecimalPlaces)
          : 3;

    const lapDecimals = isInset
      ? ctx.laneViewWidgetSettings?.insetLapDecimalPlaces !== undefined
        ? Number(ctx.laneViewWidgetSettings.insetLapDecimalPlaces)
        : 2
      : colDecimalOverride !== undefined &&
          colDecimalOverride !== null &&
          colDecimalOverride !== ""
        ? Number(colDecimalOverride)
        : ctx.laneViewWidgetSettings?.lapDecimalPlaces !== undefined
          ? Number(ctx.laneViewWidgetSettings.lapDecimalPlaces)
          : 2;

    const timePlaceholder =
      timeDecimals > 0 ? "--." + "-".repeat(timeDecimals) : "--";
    const lapPlaceholder =
      lapDecimals > 0 ? "--." + "-".repeat(lapDecimals) : "--";

    return { timeDecimals, lapDecimals, timePlaceholder, lapPlaceholder };
  }

  private static formatEmptyDriverValue(
    baseKey: string,
    propertyName: string,
    isInset: boolean,
    timePlaceholder: string,
    lapPlaceholder?: string,
    ctx?: FormatContext,
    anchor?: string,
  ): string | null {
    if (baseKey === "seed") return "";
    if (
      baseKey === "rankHeat" ||
      baseKey === "rankOverall" ||
      baseKey === "rankGroup" ||
      baseKey === "lapsLed" ||
      baseKey === "trackCalls" ||
      baseKey === "points" ||
      baseKey === "heatPoints" ||
      baseKey === "crashes" ||
      baseKey === "crashPenalty" ||
      baseKey === "physicalLapCount" ||
      baseKey === "recordLapTime" ||
      baseKey === "bestRaceLapTime" ||
      baseKey === "heatsRaced" ||
      baseKey === "heatsRemaining" ||
      baseKey === "averageScore" ||
      baseKey.startsWith("ghostPacing")
    ) {
      return "--";
    }
    if (baseKey === "gap" || baseKey === "overallGap") {
      const s = ctx?.laneViewWidgetSettings;
      const config =
        anchor && anchor !== "center-center" && s?.insetsConfig?.[anchor]
          ? s.insetsConfig[anchor]
          : s;
      if (config?.gapMode === "always_laps") {
        return lapPlaceholder ?? "--";
      }
      return timePlaceholder;
    }
    if (
      baseKey === "gapLeader" ||
      baseKey === "gapPosition" ||
      baseKey === "gapLeaderF1" ||
      baseKey === "gapPositionF1" ||
      baseKey === "standardDeviation" ||
      baseKey === "averageTop5" ||
      baseKey === "averageTop10" ||
      baseKey === "averageTop15" ||
      baseKey === "top2Consecutive" ||
      baseKey === "top3Consecutive"
    ) {
      return timePlaceholder;
    }
    if (baseKey === "consistencyScore") return "--.-%";
    if (
      isInset &&
      (baseKey === "flag" ||
        (baseKey.startsWith("imageset") &&
          propertyName.toLowerCase().includes("driverstate")))
    ) {
      return "";
    }
    return null;
  }

  private static formatNonOverallValue(
    baseKey: string,
    propertyName: string,
    value: any,
    hd: DriverHeatData,
    column: ColumnDefinition | undefined,
    ctx: FormatContext,
    timeDecimals: number,
    lapDecimals: number,
    timePlaceholder: string,
    lapPlaceholder: string,
    colKey: string,
    isInset: boolean,
    anchor?: string,
  ): string {
    if (baseKey === "recordLapTime") {
      return this.formatRecordLapTime(hd, ctx, timeDecimals, timePlaceholder);
    }
    if (baseKey === "driftIndicator" || baseKey === "minLapTimeIndicator") {
      return this.formatBadgeIndicatorByKey(baseKey, hd, value, ctx, anchor);
    }
    if (RacedayLayoutUtils.isLastLapTimeIndicatorProperty(baseKey)) return "";
    if (baseKey === "techFlag") return "";
    if (baseKey === "averageScore") {
      return this.formatAverageScoreColumn(
        value,
        hd,
        column,
        ctx,
        timeDecimals,
        lapDecimals,
        timePlaceholder,
        lapPlaceholder,
        colKey,
        isInset,
        anchor,
      );
    }
    if (baseKey === "bestRaceLapTime") {
      return this.formatBestRaceLapTime(hd, ctx, timeDecimals, timePlaceholder);
    }
    if (this.isTimingBaseKey(baseKey)) {
      return this.formatTimingValue(
        baseKey,
        value,
        colKey,
        ctx,
        isInset,
        timeDecimals,
        timePlaceholder,
      );
    }
    if (baseKey === "consistencyScore") {
      return this.formatConsistencyScore(value, hd);
    }
    if (baseKey.startsWith("gap")) {
      return this.formatGapValue(
        baseKey,
        value,
        hd,
        ctx,
        timeDecimals,
        lapDecimals,
        timePlaceholder,
        lapPlaceholder,
        anchor,
      );
    }
    if (baseKey === "lapCount" || baseKey === "heatTotalLaps") {
      return this.formatLapCountValue(
        value,
        hd,
        ctx,
        lapDecimals,
        lapPlaceholder,
      );
    }
    if (baseKey === "physicalLapCount") {
      return this.formatPhysicalLapCount(value, hd);
    }

    return this.formatEntityOrStatusValue(
      baseKey,
      propertyName,
      value,
      hd,
      column,
      ctx,
      timeDecimals,
      timePlaceholder,
    );
  }

  private static formatBadgeIndicatorByKey(
    baseKey: string,
    hd: DriverHeatData,
    value: any,
    ctx: FormatContext,
    anchor?: string,
  ): string {
    const isMinLap = baseKey === "minLapTimeIndicator";
    return this.formatBadgeIndicator(
      Boolean(isMinLap ? hd?.isMinLapTime : hd?.isLastLapDrift),
      value,
      ctx,
      anchor,
      isMinLap ? "minLapTimeText" : "driftText",
      isMinLap ? "RD_MIN_LAP_TIME" : "RD_DRIFT_LAP",
      isMinLap ? "MIN LAP" : "DRIFT",
    );
  }

  private static formatAverageScoreColumn(
    value: any,
    hd: DriverHeatData,
    column: ColumnDefinition | undefined,
    ctx: FormatContext,
    timeDecimals: number,
    lapDecimals: number,
    timePlaceholder: string,
    lapPlaceholder: string,
    colKey: string,
    isInset: boolean,
    anchor?: string,
  ): string {
    const calcValue =
      value === null || value === undefined
        ? RacedayAverageScoreUtils.calculateAverageScore(
            hd,
            ctx?.laneViewWidgetSettings,
            anchor,
            ctx,
          )
        : value;
    return RacedayAverageScoreUtils.formatAverageScore(
      calcValue,
      hd,
      column,
      ctx,
      timeDecimals,
      lapDecimals,
      timePlaceholder,
      lapPlaceholder,
      colKey,
      isInset,
      anchor,
    );
  }

  private static isTimingBaseKey(baseKey: string): boolean {
    return (
      baseKey.includes("LapTime") ||
      baseKey === "reactionTime" ||
      baseKey === "totalTime" ||
      baseKey === "standardDeviation" ||
      baseKey === "averageTop5" ||
      baseKey === "averageTop10" ||
      baseKey === "averageTop15" ||
      baseKey === "top2Consecutive" ||
      baseKey === "top3Consecutive"
    );
  }

  private static formatRecordLapTime(
    hd: DriverHeatData,
    ctx: FormatContext,
    timeDecimals: number,
    timePlaceholder: string,
  ): string {
    const entry = ctx.getLaneRecordEntry
      ? ctx.getLaneRecordEntry(hd?.laneIndex ?? 0)
      : undefined;
    if (entry && entry.value > 0) {
      const timeStr = entry.value.toFixed(timeDecimals);
      const nickname = entry.holderNickname || entry.holderName || "---";
      let dateStr = "---";
      if (entry.date) {
        let ms = 0;
        if (typeof entry.date === "number") ms = entry.date;
        else if (entry.date.toNumber) ms = entry.date.toNumber();
        else if (typeof entry.date === "string") ms = parseInt(entry.date, 10);
        else ms = Number(entry.date);

        if (ms > 0 && !isNaN(ms)) {
          dateStr = ctx.formatDate
            ? ctx.formatDate(ms)
            : new Intl.DateTimeFormat("en-US", { dateStyle: "short" }).format(
                new Date(ms),
              );
        }
      }
      return `${timeStr} (${nickname}, ${dateStr})`;
    }
    return `${timePlaceholder} (---, ---)`;
  }

  private static formatBadgeIndicator(
    driverActive: boolean,
    value: any,
    ctx: FormatContext,
    anchor: string | undefined,
    textProp: "driftText" | "minLapTimeText",
    translateKey: string,
    fallbackText: string,
  ): string {
    const inEditor =
      (typeof ctx?.isUIEditorMode === "function"
        ? ctx.isUIEditorMode()
        : Boolean(ctx?.isUIEditorMode)) || Boolean(ctx?.isLayoutCustomizing);
    const isActive = inEditor || driverActive || value === true;
    if (!isActive) return "";
    const cfg =
      anchor &&
      anchor !== "center-center" &&
      ctx?.laneViewWidgetSettings?.insetsConfig?.[anchor]
        ? ctx.laneViewWidgetSettings.insetsConfig[anchor]
        : ctx?.laneViewWidgetSettings;
    return cfg?.[textProp] || ctx?.translate?.(translateKey) || fallbackText;
  }

  private static formatConsistencyScore(
    value: any,
    hd: DriverHeatData,
  ): string {
    if (this.isEmptyDriver(hd) || value === null || value === undefined) {
      return "--.-%";
    }
    return value.toFixed(1) + "%";
  }

  private static formatBestRaceLapTime(
    hd: DriverHeatData,
    ctx: FormatContext,
    timeDecimals: number,
    timePlaceholder: string,
  ): string {
    const entry = ctx.getBestRaceLapEntry
      ? ctx.getBestRaceLapEntry(hd?.laneIndex ?? 0)
      : undefined;
    if (entry && entry.value > 0) {
      const timeStr = entry.value.toFixed(timeDecimals);
      const nickname = entry.holderNickname || entry.holderName || "---";
      let heatStr = "---";
      if (entry.heatNumber && entry.heatNumber > 0) {
        const heatPrefix = ctx.translate ? ctx.translate("RD_HEAT") : "Heat";
        heatStr = `${heatPrefix} ${entry.heatNumber}`;
      }
      return `${timeStr} (${nickname}, ${heatStr})`;
    }
    return `${timePlaceholder} (---, ---)`;
  }

  private static formatTimingValue(
    baseKey: string,
    value: any,
    colKey: string,
    ctx: FormatContext,
    isInset: boolean,
    timeDecimals: number,
    timePlaceholder: string,
  ): string {
    const isStdDev = baseKey === "standardDeviation";
    const isValid =
      value !== null &&
      value !== undefined &&
      (isStdDev ? value >= 0 : value > 0);
    if (isValid && baseKey === "totalTime") {
      const timerOpts = this.resolveTimerFormatOptions(
        colKey,
        ctx.laneViewWidgetSettings,
        isInset,
        timeDecimals,
        baseKey,
      );
      if (timerOpts) return formatTimerDisplay(value, timerOpts);
    }
    return isValid ? value.toFixed(timeDecimals) : timePlaceholder;
  }

  private static formatGapValue(
    baseKey: string,
    value: any,
    hd: DriverHeatData,
    ctx: FormatContext,
    timeDecimals: number,
    lapDecimals: number,
    timePlaceholder: string,
    lapPlaceholder: string,
    anchor?: string,
  ): string {
    return RacedayGapFormatUtils.formatHeatGapValue(
      baseKey,
      value,
      hd,
      ctx,
      timeDecimals,
      lapDecimals,
      timePlaceholder,
      lapPlaceholder,
      anchor,
    );
  }

  private static formatLapCountValue(
    value: any,
    hd: DriverHeatData,
    ctx: FormatContext,
    lapDecimals: number,
    lapPlaceholder: string,
  ): string {
    const hasReactionTime = this.hasCrossedStartLine(hd);
    const hasRealLap = hd.lapTimes && hd.lapTimes.length > 0;
    const isOver = this.isHeatOrRaceOver(ctx, hd);
    const hasAdjustment =
      (hd.userLaps !== undefined && hd.userLaps !== 0) ||
      (isOver &&
        hd.autoCalculatedLaps !== undefined &&
        hd.autoCalculatedLaps !== 0) ||
      (hd.penaltyLaps !== undefined && hd.penaltyLaps !== 0) ||
      (hd.adjustedLapCount !== undefined && hd.adjustedLapCount !== 0);

    if (
      value === null ||
      value === undefined ||
      (!hasReactionTime && !hasRealLap && !hasAdjustment)
    ) {
      return lapPlaceholder;
    }
    let lapVal = Number(value);
    if (!isOver && (hd.autoCalculatedLaps || 0) > 0) {
      lapVal =
        Math.round((lapVal - hd.autoCalculatedLaps + Number.EPSILON) * 1e6) /
        1e6;
    }
    return Number(lapVal).toFixed(lapDecimals);
  }

  private static formatPhysicalLapCount(
    value: any,
    hd: DriverHeatData,
  ): string {
    const hasReactionTime = this.hasCrossedStartLine(hd);
    const hasRealLap = hd.lapTimes && hd.lapTimes.length > 0;
    if (
      value === null ||
      value === undefined ||
      (!hasReactionTime && !hasRealLap)
    ) {
      return "--";
    }
    return value.toString();
  }

  private static formatEntityOrStatusValue(
    baseKey: string,
    propertyName: string,
    value: any,
    hd: DriverHeatData,
    column: ColumnDefinition | undefined,
    ctx: FormatContext,
    timeDecimals: number,
    timePlaceholder: string,
  ): string {
    if (baseKey === "lapsLed") {
      if (this.isEmptyDriver(hd)) return "--";
      return String(value ?? hd?.lapsLed ?? (hd as any)?.laps_led ?? 0);
    }
    if (baseKey === "trackCalls") {
      if (this.isEmptyDriver(hd)) return "--";
      return String(value ?? hd?.trackCalls ?? (hd as any)?.track_calls ?? 0);
    }
    if (baseKey === "points" || baseKey === "heatPoints") {
      if (this.isEmptyDriver(hd)) return "--";
      const race = ctx?.getRace ? ctx.getRace() : undefined;
      if (race && !this.isPointsRace(race)) {
        return "--";
      }
      return String(value ?? hd?.points ?? (hd as any)?.heat_points ?? 0);
    }
    if (baseKey === "crashes") {
      if (this.isEmptyDriver(hd)) return "--";
      return String(value ?? hd?.crashes ?? 0);
    }
    if (baseKey === "crashPenalty") {
      if (this.isEmptyDriver(hd)) return "--";
      const penaltyLaps = hd?.penaltyLaps ?? 0;
      const penaltyTime = hd?.penaltyTime ?? 0;
      if (penaltyLaps > 0 && penaltyTime > 0) {
        return `-${penaltyLaps}L / -${penaltyTime.toFixed(1)}s`;
      } else if (penaltyLaps > 0) {
        return `-${penaltyLaps}L`;
      } else if (penaltyTime > 0) {
        return `-${penaltyTime.toFixed(1)}s`;
      }
      return "0";
    }
    if (baseKey === "laneNumber") return String((hd?.laneIndex ?? 0) + 1);
    if (baseKey === "stepUpStatus" || baseKey === "step-up-status") {
      if (this.isEmptyDriver(hd)) return "";
      const status =
        value ?? hd?.stepUpStatus ?? hd?.participant?.stepUpStatus ?? "";
      return this.formatStepUpStatus(status, ctx);
    }
    const driverVal = RacedayDriverFormatUtils.formatDriverOrTeamValue(
      baseKey,
      propertyName,
      value,
      hd,
      column,
      ctx,
      timeDecimals,
    );
    if (driverVal !== undefined) {
      return driverVal;
    }
    if (baseKey.startsWith("fuel") || baseKey === "participant.fuelLevel") {
      return RacedayTelemetryFormatUtils.formatFuelLevels(
        baseKey,
        value,
        hd,
        ctx,
      );
    }
    if (baseKey === "flag") {
      return RacedayFlagFormatUtils.formatFlagValue(value, hd, column, ctx);
    }
    if (baseKey === "segmentTime") {
      return RacedayTelemetryFormatUtils.formatSegmentTime(
        propertyName,
        hd,
        column,
        timeDecimals,
        timePlaceholder,
      );
    }
    if (baseKey === "mph" || baseKey === "kph" || baseKey === "fph") {
      return RacedayTelemetryFormatUtils.formatSpeed(baseKey, hd, ctx);
    }
    if (baseKey.startsWith("imageset") || baseKey === "fuel-gauge-builtin") {
      return ctx.getImageSetUrl(hd, propertyName);
    }
    if (baseKey === "qrCode") {
      return ctx.getLaneQrCodeUrl ? ctx.getLaneQrCodeUrl(hd.laneIndex) : "";
    }
    if (baseKey === "driverViewQrCode") {
      if (this.isEmptyDriver(hd)) return "";
      return ctx.getDriverViewQrCodeUrl ? ctx.getDriverViewQrCodeUrl(hd) : "";
    }
    return value?.toString() ?? "";
  }

  static formatColumnValue(
    heatDriver: DriverHeatData,
    column: ColumnDefinition | undefined,
    propertyName: string | undefined,
    ctx: FormatContext,
    anchor?: string,
  ): string {
    const prop = propertyName || column?.propertyName || "";
    if (column && prop === column.propertyName && column.formatter) {
      return column.formatter(
        RacedayFormatUtils.getPropertyValue(
          heatDriver,
          prop,
          ctx.laneViewWidgetSettings,
          anchor,
          ctx,
        ),
        heatDriver,
        column,
        anchor,
      );
    }
    const value = RacedayFormatUtils.getPropertyValue(
      heatDriver,
      prop,
      ctx.laneViewWidgetSettings,
      anchor,
      ctx,
    );
    return RacedayFormatUtils.formatValue(
      prop,
      value,
      heatDriver,
      column,
      ctx,
      anchor,
    );
  }

  static formatStepUpStatus(status: any, ctx?: FormatContext): string {
    if (!status || typeof status !== "string") return "";
    if (status === "Active") {
      return ctx?.translate
        ? ctx.translate("RD_STEP_UP_STATUS_ACTIVE")
        : "Active";
    }
    if (status === "Stepping up") {
      return ctx?.translate
        ? ctx.translate("RD_STEP_UP_STATUS_STEPPING_UP")
        : "Stepping up";
    }
    if (status === "Eliminated") {
      return ctx?.translate
        ? ctx.translate("RD_STEP_UP_STATUS_ELIMINATED")
        : "Eliminated";
    }
    if (status === "Pending") {
      return ctx?.translate
        ? ctx.translate("RD_STEP_UP_STATUS_PENDING")
        : "Pending";
    }
    return status;
  }
}
