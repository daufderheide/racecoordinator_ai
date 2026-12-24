import { Driver } from "@app/models/driver";
import { IHeat } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { RaceParticipant } from "@app/race/race_participant";

import { CarConverter } from "./car.converter";
import { ConverterCache } from "./converter_cache";
import { DriverConverter } from "./driver.converter";
import { RaceParticipantConverter } from "./race_participant.converter";

export class HeatConverter {
  private static participantCache = new ConverterCache<RaceParticipant>();
  private static heatCache = new ConverterCache<Heat>();

  static clearCache() {
    this.participantCache.clear();
    this.heatCache.clear();
  }

  static invalidateHeat(objectId?: string) {
    if (objectId) {
      this.heatCache.remove(objectId);
    } else {
      this.clearCache();
    }
  }

  private static parseHeatDriver(
    dProto: any,
    index: number,
  ): DriverHeatData | null {
    if (!dProto.driver) return null;

    const participant = RaceParticipantConverter.fromProto(dProto.driver);
    if (!participant) {
      console.warn(
        `HeatConverter: Failed to resolve participant for heat driver ${dProto.objectId}`,
      );
      return null;
    }

    let actualDriver: Driver | undefined;
    if (dProto.actualDriver) {
      const parsed = DriverConverter.fromProto(dProto.actualDriver);
      if (parsed && !parsed.isEmpty()) {
        actualDriver = parsed;
      }
    }

    const hd = new DriverHeatData(
      dProto.objectId || (dProto as any).object_id || "",
      participant,
      index,
      actualDriver,
    );

    this.populateScalarProperties(hd, dProto);
    hd.car = CarConverter.fromProto(dProto.car);
    this.populateAnalysisMetrics(hd, dProto);
    this.populateLapsAndSegments(hd, dProto);
    hd.isMinLapTime = !!(
      dProto.isMinLapTime ?? (dProto as any).is_min_lap_time
    );
    hd.isFalseStart = !!(dProto.isFalseStart ?? (dProto as any).is_false_start);

    return hd;
  }

  private static populateScalarProperties(
    hd: DriverHeatData,
    dProto: any,
  ): void {
    hd.gapLeader = dProto.gapLeader ?? 0;
    hd.gapPosition = dProto.gapPosition ?? 0;
    hd.gapLeaderF1 = dProto.gapLeaderF1 ?? 0;
    hd.gapPositionF1 = dProto.gapPositionF1 ?? 0;
    hd.gapLeaderLaps = dProto.gapLeaderLaps ?? 0;
    hd.gapPositionLaps = dProto.gapPositionLaps ?? 0;
    hd.lapsDownLeader = dProto.lapsDownLeader || 0;
    hd.lapsDownPosition = dProto.lapsDownPosition || 0;
    hd.penaltyLaps = dProto.penaltyLaps || 0;
    hd.penaltyTime = dProto.penaltyTime ?? (dProto as any).penalty_time ?? 0;
    hd.crashes = dProto.crashes ?? 0;
    hd.isDisqualified = !!(
      dProto.isDisqualified ?? (dProto as any).is_disqualified
    );
    hd.dqScorePercentage =
      dProto.dqScorePercentage ?? (dProto as any).dq_score_percentage ?? 100.0;
    hd.userLaps = dProto.userLaps || 0;
    hd.userTime = dProto.userTime ?? (dProto as any).user_time ?? 0;
    hd.dnfTime = dProto.dnfTime ?? (dProto as any).dnf_time ?? 0;
    hd.autoCalculatedLaps = dProto.autoCalculatedLaps || 0;
    const rawTotalTime = dProto.totalTime ?? (dProto as any).total_time;
    if (
      rawTotalTime !== undefined &&
      rawTotalTime !== null &&
      rawTotalTime > 0
    ) {
      hd.totalTime = rawTotalTime;
    } else {
      hd.totalTime = null;
    }

    const penalty =
      hd.penaltyLaps > 0 ? hd.penaltyLaps : Math.abs(hd.penaltyLaps);
    const rawLapsCount = dProto.laps ? dProto.laps.length : 0;
    const formulaLaps =
      rawLapsCount -
      penalty +
      (hd.userLaps || 0) +
      (hd.autoCalculatedLaps || 0);
    const rawAdjusted = dProto.adjustedLapCount;
    if (
      rawAdjusted !== undefined &&
      rawAdjusted !== null &&
      (rawAdjusted !== 0 || formulaLaps === 0)
    ) {
      hd.adjustedLapCount = rawAdjusted;
    } else {
      hd.adjustedLapCount = null;
    }
    hd.reactionTime = dProto.reactionTime ?? (dProto as any).reaction_time ?? 0;
    hd.falseStarts = dProto.falseStarts ?? (dProto as any).false_starts ?? 0;
    hd.isRefueling = !!dProto.isRefueling;
    hd.canRefuel = !!dProto.canRefuel;
    hd.currentLocation = dProto.currentLocation ?? -1;
    hd.flag = dProto.flag || 0;
    hd.lapsLed = dProto.lapsLed || 0;
    hd.isFinished = !!(dProto.isFinished ?? (dProto as any).is_finished);
    hd.trackCalls = dProto.trackCalls ?? (dProto as any).track_calls ?? 0;
    hd.points = dProto.points ?? (dProto as any).heat_points ?? 0;
    hd.initialFuelLevel =
      dProto.initialFuelLevel ?? (dProto as any).initial_fuel_level ?? 0;

    if (
      hd.participant &&
      (hd.participant.fuelLevel == null ||
        hd.participant.fuelLevel === undefined) &&
      hd.initialFuelLevel > 0
    ) {
      hd.participant.fuelLevel = hd.initialFuelLevel;
    }
  }

  private static populateAnalysisMetrics(
    hd: DriverHeatData,
    dProto: any,
  ): void {
    const rawLaps = dProto.laps || [];
    const hasLaps = rawLaps.length > 0;

    hd.consistencyScore = hasLaps
      ? (dProto.consistencyScore ?? (dProto as any).consistency_score ?? null)
      : null;
    hd.standardDeviation =
      rawLaps.length > 1
        ? (dProto.standardDeviation ??
          (dProto as any).standard_deviation ??
          null)
        : null;
    hd.averageTop5 = hasLaps
      ? ((dProto as any).averageTop5 ??
        dProto.averageTop_5 ??
        (dProto as any).average_top_5 ??
        null)
      : null;
    hd.averageTop10 = hasLaps
      ? ((dProto as any).averageTop10 ??
        dProto.averageTop_10 ??
        (dProto as any).average_top_10 ??
        null)
      : null;
    hd.averageTop15 = hasLaps
      ? ((dProto as any).averageTop15 ??
        dProto.averageTop_15 ??
        (dProto as any).average_top_15 ??
        null)
      : null;
    hd.top2Consecutive =
      rawLaps.length >= 2
        ? ((dProto as any).top2Consecutive ??
          dProto.top_2Consecutive ??
          (dProto as any).top_2_consecutive ??
          null)
        : null;
    hd.top3Consecutive =
      rawLaps.length >= 3
        ? ((dProto as any).top3Consecutive ??
          dProto.top_3Consecutive ??
          (dProto as any).top_3_consecutive ??
          null)
        : null;
  }

  private static populateLapsAndSegments(
    hd: DriverHeatData,
    dProto: any,
  ): void {
    if (dProto.laps) {
      dProto.laps.forEach((lap: any, i: number) => {
        const time =
          lap && typeof lap === "object"
            ? (lap.lapTime ?? lap.lap_time ?? 0)
            : lap;
        const driverId =
          lap && typeof lap === "object"
            ? (lap.driverId ?? lap.driver_id ?? "")
            : "";
        const isDrift =
          lap && typeof lap === "object"
            ? !!(lap.isDrift ?? lap.is_drift)
            : false;
        const segments =
          lap && typeof lap === "object" ? lap.segments || [] : [];
        const countTowardsRecords =
          lap && typeof lap === "object"
            ? (lap.countTowardsRecords ?? lap.count_towards_records ?? true)
            : true;

        const penalty = dProto.penaltyLaps
          ? dProto.penaltyLaps > 0
            ? dProto.penaltyLaps
            : Math.abs(dProto.penaltyLaps)
          : 0;
        const rawLapsCount = dProto.laps ? dProto.laps.length : 0;
        const formulaLaps =
          rawLapsCount -
          penalty +
          (dProto.userLaps || 0) +
          (dProto.autoCalculatedLaps || 0);
        const rawAdjusted = dProto.adjustedLapCount;
        const adjustedForLap =
          rawAdjusted !== undefined &&
          rawAdjusted !== null &&
          (rawAdjusted !== 0 || formulaLaps === 0)
            ? rawAdjusted
            : undefined;

        hd.addLapTime(
          i + 1,
          time,
          dProto.averageLapTime || 0,
          dProto.medianLapTime || 0,
          dProto.bestLapTime || 0,
          adjustedForLap,
          driverId,
          isDrift,
          undefined,
          segments,
          countTowardsRecords,
        );
      });
    }

    if (dProto.segments) {
      dProto.segments.forEach((seg: number, i: number) => {
        hd.addSegmentTime(i, seg);
      });
    }

    const rawTotalTime = dProto.totalTime ?? (dProto as any).total_time;
    if (
      rawTotalTime !== undefined &&
      rawTotalTime !== null &&
      rawTotalTime > 0
    ) {
      hd.totalTime = rawTotalTime;
    } else {
      hd.totalTime = null;
    }
  }

  static fromProto(proto: IHeat, heatNumber: number = -1): Heat {
    const objectId = proto.objectId;
    const isReference = !proto.heatDrivers || proto.heatDrivers.length === 0;

    return this.heatCache.process(objectId, isReference, () => {
      let heatDrivers: Array<DriverHeatData | null> = [];
      if (proto.heatDrivers) {
        heatDrivers = proto.heatDrivers.map((dProto, index) =>
          this.parseHeatDriver(dProto, index),
        );
      }
      const validHeatDrivers = heatDrivers.filter(
        (d): d is DriverHeatData => d !== null,
      );

      if (proto.standings && proto.standings.length > 0) {
        proto.standings.forEach((sid, idx) => {
          const d = validHeatDrivers.find(
            (hd) =>
              (hd.objectId && hd.objectId === sid) ||
              (hd.participant?.objectId && hd.participant.objectId === sid),
          );
          if (d) {
            d.rank = idx + 1;
          }
        });
      }

      const h = new Heat(
        objectId || "",
        heatNumber !== -1 ? heatNumber : proto.heatNumber || 0,
        validHeatDrivers,
        proto.standings || [],
        !!proto.started,
      );
      h.group = proto.group || 0;
      h.step = proto.step || 0;
      h.isStepUpBoundary = !!proto.isStepUpBoundary;
      h.masterTrackCalls =
        proto.masterTrackCalls ?? (proto as any).master_track_calls ?? 0;
      h.trackCalls = proto.trackCalls ?? (proto as any).track_calls ?? 0;
      return h;
    });
  }
}
