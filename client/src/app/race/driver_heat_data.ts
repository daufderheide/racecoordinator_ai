import { Car } from "@app/models/car";
import { Driver } from "@app/models/driver";
import { LapType } from "@app/proto/antigravity";

import { RaceParticipant } from "./race_participant";

export interface LapDetail {
  time: number;
  driverId: string;
  isDrift: boolean;
  countTowardsRecords?: boolean;
  segments?: number[];
}

/**
 * Data for a driver in a specific heat.
 */
export class DriverHeatData {
  readonly laneIndex: number;
  readonly objectId: string;
  readonly participant: RaceParticipant;
  readonly actualDriver?: Driver;
  /** The slotcar in this heat (#1210): the copy the server saved with the heat. */
  car?: Car;

  private laps!: number[];
  private _currentLapSegments: number[] = [];
  private _lapsWithDetails: LapDetail[] = [];

  // These are all updated by the addLapTime method.
  private _bestLapTime!: number;
  private _lastLapTime!: number;
  private _averageLapTime!: number;
  private _medianLapTime!: number;
  private _reactionTime: number = 0;
  private _gapLeader: number = 0;
  private _gapPosition: number = 0;
  private _gapLeaderF1: number = 0;
  private _gapPositionF1: number = 0;
  private _gapLeaderLaps: number = 0;
  private _gapPositionLaps: number = 0;
  private _lapsDownLeader: number = 0;
  private _lapsDownPosition: number = 0;
  public penaltyLaps: number = 0;
  public penaltyTime: number = 0;
  public crashes: number = 0;
  public isDisqualified: boolean = false;
  public dqScorePercentage: number = 100.0;
  public userLaps: number = 0;
  public userTime: number = 0;
  public dnfTime: number = 0;
  public autoCalculatedLaps: number = 0;
  private _adjustedLapCount: number | null = null;
  private _totalTime: number | null = null;
  private _stepUpStatus?: string;
  public isRefueling: boolean = false;
  public canRefuel: boolean = false;
  public currentLocation: number = -1;
  public rank: number = 0;
  public flag: number = 0;
  public lapsLed: number = 0;
  public falseStarts: number = 0;
  public isFinished: boolean = false;
  public isMinLapTime: boolean = false;
  public isFalseStart: boolean = false;
  public trackCalls: number = 0;
  public points: number = 0;
  public initialFuelLevel: number = 0;
  public consistencyScore: number | null = null;
  public standardDeviation: number | null = null;
  public averageTop5: number | null = null;
  public averageTop10: number | null = null;
  public averageTop15: number | null = null;
  public top2Consecutive: number | null = null;
  public top3Consecutive: number | null = null;

  constructor(
    objectId: string,
    participant: RaceParticipant,
    laneIndex: number,
    actualDriver?: Driver,
  ) {
    this.objectId = objectId;
    this.participant = participant;
    this.laneIndex = laneIndex;
    this.actualDriver = actualDriver;
    this.reset();
  }

  get driver(): Driver {
    return this.actualDriver ?? this.participant?.driver;
  }

  get stepUpStatus(): string {
    return this._stepUpStatus ?? this.participant?.stepUpStatus ?? "";
  }

  set stepUpStatus(value: string) {
    this._stepUpStatus = value;
  }

  get hasSegments(): boolean {
    return (
      (this.userLaps !== undefined && this.userLaps !== 0) ||
      (this.autoCalculatedLaps !== undefined && this.autoCalculatedLaps !== 0)
    );
  }

  reset(): void {
    this.laps = [];
    this._lapsWithDetails = [];

    this._bestLapTime = 0;
    this._lastLapTime = 0;
    this._averageLapTime = 0;
    this._medianLapTime = 0;
    this._reactionTime = 0;
    this._gapLeader = 0;
    this._gapPosition = 0;
    this._gapLeaderF1 = 0;
    this._gapPositionF1 = 0;
    this._gapLeaderLaps = 0;
    this._gapPositionLaps = 0;
    this._lapsDownLeader = 0;
    this._lapsDownPosition = 0;
    this._currentLapSegments = [];
    this.penaltyLaps = 0;
    this.penaltyTime = 0;
    this.crashes = 0;
    this.isDisqualified = false;
    this.dqScorePercentage = 100.0;
    this.userLaps = 0;
    this.userTime = 0;
    this.dnfTime = 0;
    this.autoCalculatedLaps = 0;
    this._stepUpStatus = undefined;
    this._adjustedLapCount = null;
    this._totalTime = null;
    this.isRefueling = false;
    this.canRefuel = false;
    this.currentLocation = -1;
    this.flag = 0;
    this.lapsLed = 0;
    this.falseStarts = 0;
    this.isFinished = false;
    this.isMinLapTime = false;
    this.isFalseStart = false;
    this.trackCalls = 0;
    this.points = 0;
    this.consistencyScore = null;
    this.standardDeviation = null;
    this.averageTop5 = null;
    this.averageTop10 = null;
    this.averageTop15 = null;
    this.top2Consecutive = null;
    this.top3Consecutive = null;
  }

  addLapTime(
    lapNumber: number,
    lapTime: number,
    averageLapTime: number,
    medianLapTime: number,
    bestLapTime: number,
    adjustedLapCount: number,
    driverId?: string,
    isDrift?: boolean,
    _type?: LapType,
    segments?: number[],
    countTowardsRecords: boolean = true,
    totalTime?: number,
  ): void {
    if (
      adjustedLapCount !== undefined &&
      adjustedLapCount !== null &&
      !isNaN(adjustedLapCount)
    ) {
      this._adjustedLapCount = adjustedLapCount;
    }
    if (
      lapNumber === undefined ||
      lapNumber === null ||
      isNaN(lapNumber) ||
      lapNumber <= 0
    ) {
      return;
    }
    const lapIndex = lapNumber - 1;

    // Fill missing laps with 0
    while (this.laps.length < lapIndex) {
      this.laps.push(0);
      this._lapsWithDetails.push({
        time: 0,
        driverId: "",
        isDrift: false,
        countTowardsRecords: true,
      });
    }

    // Store or update the lap time
    if (this.laps.length <= lapIndex) {
      this.laps.push(lapTime);
      this._lapsWithDetails.push({
        time: lapTime,
        driverId: driverId || "",
        isDrift: !!isDrift,
        countTowardsRecords: countTowardsRecords !== false,
        segments: segments ? [...segments] : undefined,
      });
    } else {
      this.laps[lapIndex] = lapTime;
      this._lapsWithDetails[lapIndex] = {
        time: lapTime,
        driverId: driverId || "",
        isDrift: !!isDrift,
        countTowardsRecords: countTowardsRecords !== false,
        segments: segments ? [...segments] : undefined,
      };
    }

    // When a lap is handled, clear current segments, min lap time, and false start indicators for the next lap
    this._currentLapSegments = [];
    this.isMinLapTime = false;
    this.isFalseStart = false;

    this._bestLapTime = bestLapTime;
    this._averageLapTime = averageLapTime;
    this._medianLapTime = medianLapTime;

    // Only update lastLapTime if we just updated the latest lap
    if (lapIndex === this.laps.length - 1) {
      this._lastLapTime = lapTime;
    }

    if (
      totalTime !== undefined &&
      totalTime !== null &&
      !isNaN(totalTime) &&
      totalTime > 0
    ) {
      this._totalTime = totalTime;
    } else {
      this._totalTime = null;
    }
  }

  updateLapRecordStatus(lapIndex: number, countTowardsRecords: boolean): void {
    if (this._lapsWithDetails && this._lapsWithDetails[lapIndex]) {
      this._lapsWithDetails[lapIndex].countTowardsRecords = countTowardsRecords;
    }
  }

  get bestLapTime(): number {
    return this._bestLapTime;
  }

  get lastLapTime(): number {
    return this._lastLapTime;
  }

  get averageLapTime(): number {
    return this._averageLapTime;
  }

  get medianLapTime(): number {
    return this._medianLapTime;
  }

  set reactionTime(value: number) {
    this._reactionTime = value;
  }

  get reactionTime(): number {
    return this._reactionTime;
  }

  get lapCount(): number {
    if (this._adjustedLapCount !== null) {
      return this._adjustedLapCount;
    }
    const penalty =
      this.penaltyLaps > 0 ? this.penaltyLaps : Math.abs(this.penaltyLaps);
    let base =
      this.laps.length - penalty + this.userLaps + this.autoCalculatedLaps;
    if (this.isDisqualified) {
      base = base * ((this.dqScorePercentage ?? 100.0) / 100.0);
    }
    return base;
  }

  get physicalLapCount(): number {
    return this.laps ? this.laps.length : 0;
  }

  get adjustedLapCount(): number {
    return this._adjustedLapCount ?? 0;
  }

  set adjustedLapCount(value: number | null) {
    this._adjustedLapCount =
      value !== null && value !== undefined && !isNaN(value) ? value : null;
  }

  getPhysicalTotalTime(): number {
    return this.laps ? this.laps.reduce((acc, curr) => acc + curr, 0) : 0;
  }

  get totalTime(): number {
    if (this._totalTime !== null && this._totalTime !== undefined) {
      return this._totalTime;
    }
    return (
      this.getPhysicalTotalTime() +
      (this.userTime || 0) +
      (this.penaltyTime || 0) +
      (this.dnfTime || 0)
    );
  }

  set totalTime(value: number | null | undefined) {
    this._totalTime =
      value !== null && value !== undefined && !isNaN(value) && value > 0
        ? value
        : null;
  }

  get lapTimes(): number[] {
    return [...this.laps];
  }

  get lapsWithDetails(): LapDetail[] {
    return [...this._lapsWithDetails];
  }

  get isLastLapDrift(): boolean {
    return this._lapsWithDetails.length > 0
      ? this._lapsWithDetails[this._lapsWithDetails.length - 1].isDrift
      : false;
  }

  get gapLeader(): number {
    return this._gapLeader;
  }

  set gapLeader(value: number) {
    this._gapLeader = value;
  }

  get gapPosition(): number {
    return this._gapPosition;
  }

  set gapPosition(value: number) {
    this._gapPosition = value;
  }

  get gapLeaderF1(): number {
    return this._gapLeaderF1;
  }

  set gapLeaderF1(value: number) {
    this._gapLeaderF1 = value;
  }

  get gapPositionF1(): number {
    return this._gapPositionF1;
  }

  set gapPositionF1(value: number) {
    this._gapPositionF1 = value;
  }

  get gapLeaderLaps(): number {
    return this._gapLeaderLaps;
  }

  set gapLeaderLaps(value: number) {
    this._gapLeaderLaps = value;
  }

  get gapPositionLaps(): number {
    return this._gapPositionLaps;
  }

  set gapPositionLaps(value: number) {
    this._gapPositionLaps = value;
  }

  get lapsDownLeader(): number {
    return this._lapsDownLeader;
  }

  set lapsDownLeader(value: number) {
    this._lapsDownLeader = value;
  }

  get lapsDownPosition(): number {
    return this._lapsDownPosition;
  }

  set lapsDownPosition(value: number) {
    this._lapsDownPosition = value;
  }

  addSegmentTime(index: number, segmentTime: number): void {
    // Ensure array is large enough
    while (this._currentLapSegments.length < index) {
      this._currentLapSegments.push(0);
    }

    if (this._currentLapSegments.length <= index) {
      this._currentLapSegments.push(segmentTime);
    } else {
      this._currentLapSegments[index] = segmentTime;
    }
  }

  get currentLapSegments(): number[] {
    return this._currentLapSegments;
  }

  get lastSegmentTime(): number {
    return this._currentLapSegments.length > 0
      ? this._currentLapSegments[this._currentLapSegments.length - 1]
      : 0;
  }

  get validLaps(): number[] {
    if (this._lapsWithDetails && this._lapsWithDetails.length > 0) {
      return this._lapsWithDetails.map((l) => l.time).filter((t) => t > 0);
    }
    return (this.laps || []).filter((t) => t > 0);
  }
}
