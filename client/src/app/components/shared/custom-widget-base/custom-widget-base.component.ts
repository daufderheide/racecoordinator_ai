import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  input,
} from "@angular/core";
import { RacedayFormatUtils } from "@app/components/raceday/utils/raceday-format.utils";
import { DataService } from "@app/data.service";
import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { AuthService } from "@app/services/auth.service";
import { HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { PrintService } from "@app/services/print.service";
import { RaceService } from "@app/services/race.service";
import { RaceFlagService } from "@app/services/race-flag.service";
import { RacePredictionService } from "@app/services/race-prediction.service";
import { SettingsService } from "@app/services/settings.service";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";
import { interpolate } from "@app/utils/audio";
import { isRacingState } from "@app/utils/race-state.utils";

@Component({
  template: "",
  standalone: true,
})
export class CustomWidgetBaseComponent {
  widget = input<AbsoluteWidgetNode>();
  parent = input<any>();
  isCustomizing = input<boolean>(false);

  // Injected services
  public raceService = inject(RaceService);
  public dataService = inject(DataService);
  public translationService = inject(TranslationService);
  public themeService = inject(ThemeService);
  public raceFlagService = inject(RaceFlagService);
  public logger = inject(LoggerService);
  public settingsService = inject(SettingsService);
  public printService = inject(PrintService);
  public authService = inject(AuthService);
  public helpService = inject(HelpService);
  public predictionService = inject(RacePredictionService);
  public elementRef = inject(ElementRef);
  public cdr = inject(ChangeDetectorRef);

  // Live state helpers delegating to parent Raceday instance
  get race() {
    return this.parent()?.race;
  }

  get raceName(): string {
    return this.race?.name || "";
  }

  get heat() {
    return this.parent()?.heat;
  }

  get track() {
    return this.parent()?.track;
  }

  get trackName(): string {
    return this.track?.name || "";
  }

  get numTrackSections(): number {
    return this.track?.num_track_sections ?? 0;
  }

  get laneCount(): number {
    return this.track?.lanes?.length ?? 0;
  }

  get startTime(): string {
    return this.race?.startTime || "";
  }

  get participants(): RaceParticipant[] {
    return this.parent()?.participants || [];
  }

  get driverStandings(): any[] {
    const parentObj = this.parent();
    const parts: RaceParticipant[] = this.participants;
    const heatDataList: DriverHeatData[] =
      parentObj?.sortedHeatDrivers || parentObj?.heat?.heatDrivers || [];

    if (parts && parts.length > 0) {
      return parts
        .filter((p: any) => p && p.driver && !Driver.isEmpty(p.driver))
        .map((p: any) => this.mapParticipantStanding(p, heatDataList));
    }

    if (heatDataList && heatDataList.length > 0) {
      return heatDataList
        .filter((hd: any) => hd && hd.driver && !Driver.isEmpty(hd.driver))
        .map((hd: any) => this.mapHeatDriverStanding(hd));
    }

    if (parentObj?.driverStandings && parentObj.driverStandings.length > 0) {
      return parentObj.driverStandings;
    }

    return [];
  }

  private mapParticipantStanding(p: any, heatDataList: DriverHeatData[]): any {
    const matchingHd = heatDataList.find(
      (hd: any) =>
        hd?.driver?.entity_id === p.driver?.entity_id ||
        hd?.driver?.name === p.driver?.name ||
        hd?.participant?.objectId === p.objectId,
    );
    const bestLap =
      p.bestLapTime && p.bestLapTime > 0
        ? p.bestLapTime
        : matchingHd?.bestLapTime || 0;
    const lastLap = matchingHd?.lastLapTime || 0;
    const laps =
      p.totalLaps !== undefined && p.totalLaps !== null
        ? p.totalLaps
        : matchingHd?.lapCount || 0;
    const totalTime = p.totalTime || matchingHd?.totalTime || 0;
    const avgLap =
      p.averageLapTime && p.averageLapTime > 0
        ? p.averageLapTime
        : matchingHd?.averageLapTime ||
          (laps > 0 && totalTime > 0 ? totalTime / laps : 0);
    const gapLeader =
      p.gapLeader !== undefined && p.gapLeader !== 0
        ? p.gapLeader
        : matchingHd?.gapLeader || 0;
    const gapPosition =
      p.gapPosition !== undefined && p.gapPosition !== 0
        ? p.gapPosition
        : matchingHd?.gapPosition || 0;
    const medianLap =
      p.medianLapTime && p.medianLapTime > 0
        ? p.medianLapTime
        : matchingHd?.medianLapTime || 0;

    return {
      name: p.team?.name || p.driver?.nickname || p.driver?.name || "Driver",
      driver: p.driver,
      rank: p.rank || 0,
      rankValue: p.rankValue || 0,
      totalLaps: laps,
      lapCount: laps,
      totalTime: totalTime,
      bestLapTime: bestLap,
      lastLapTime: lastLap,
      averageLapTime: avgLap,
      medianLapTime: medianLap,
      gapLeader: gapLeader,
      gapPosition: gapPosition,
      lane:
        (matchingHd as any)?.laneIndex !== undefined
          ? (matchingHd as any).laneIndex + 1
          : (matchingHd as any)?.lane,
      laneIndex: (matchingHd as any)?.laneIndex,
      laneLaps: p.laneLaps || [],
      positionPoints: p.positionPoints || 0,
      overallBonusPoints: p.overallBonusPoints || 0,
      heatPositionPoints: p.heatPositionPoints || 0,
      heatBonusPoints: p.heatBonusPoints || 0,
      totalPoints: p.totalPoints || 0,
      participant: p,
      heatData: matchingHd,
      autoCalculatedLaps: matchingHd?.autoCalculatedLaps || 0,
      adjustedLapCount: matchingHd?.adjustedLapCount ?? laps,
    };
  }

  private mapHeatDriverStanding(hd: any): any {
    const laps = hd.lapCount || 0;
    const totalTime = hd.totalTime || 0;
    const avgLap =
      hd.averageLapTime || (laps > 0 && totalTime > 0 ? totalTime / laps : 0);
    return {
      name:
        hd.participant?.team?.name ||
        hd.driver?.nickname ||
        hd.driver?.name ||
        "Driver",
      driver: hd.driver,
      rank: hd.rank || 0,
      rankValue: hd.lapCount || 0,
      totalLaps: laps,
      lapCount: laps,
      adjustedLapCount: hd.adjustedLapCount ?? laps,
      autoCalculatedLaps: hd.autoCalculatedLaps || 0,
      totalTime: totalTime,
      bestLapTime: hd.bestLapTime || 0,
      lastLapTime: hd.lastLapTime || 0,
      averageLapTime: avgLap,
      medianLapTime: hd.medianLapTime || 0,
      gapLeader: hd.gapLeader || 0,
      gapPosition: hd.gapPosition || 0,
      lane: (hd.laneIndex ?? 0) + 1,
      laneIndex: hd.laneIndex,
      heatData: hd,
    };
  }

  get heatDrivers(): any[] {
    const parentObj = this.parent();
    const hds: DriverHeatData[] =
      parentObj?.sortedHeatDrivers ||
      parentObj?.heat?.heatDrivers ||
      parentObj?.heatDrivers ||
      [];
    return hds
      .filter((hd: any) => hd && hd.driver && !Driver.isEmpty(hd.driver))
      .map((hd: any) => {
        const laps = hd.lapCount || 0;
        const totalTime = hd.totalTime || 0;
        const avgLap =
          hd.averageLapTime ||
          (laps > 0 && totalTime > 0 ? totalTime / laps : 0);
        return {
          name:
            hd.participant?.team?.name ||
            hd.driver?.nickname ||
            hd.driver?.name ||
            "Driver",
          driver: hd.driver,
          actualDriver: hd.actualDriver || hd.driver,
          lane: (hd.laneIndex ?? 0) + 1,
          laneIndex: hd.laneIndex,
          rank: hd.rank || 0,
          totalLaps: laps,
          lapCount: laps,
          adjustedLapCount: hd.adjustedLapCount ?? laps,
          autoCalculatedLaps: hd.autoCalculatedLaps || 0,
          totalTime: totalTime,
          bestLapTime: hd.bestLapTime || 0,
          lastLapTime: hd.lastLapTime || 0,
          averageLapTime: avgLap,
          medianLapTime: hd.medianLapTime || 0,
          gapLeader: hd.gapLeader || 0,
          gapPosition: hd.gapPosition || 0,
          reactionTime: hd.reactionTime || 0,
          falseStarts: hd.falseStarts || 0,
          heatData: hd,
        };
      });
  }

  get heats() {
    return this.parent()?.heats || [];
  }

  get totalHeats() {
    return this.parent()?.totalHeats || 0;
  }

  get leaderboardEntries() {
    return this.parent()?.leaderboardEntries || [];
  }

  get groupLeaderboardEntries() {
    return this.parent()?.groupLeaderboardEntries || [];
  }

  get seasonStandings() {
    return this.parent()?.seasonStandings;
  }

  get formattedTime() {
    return this.parent()?.formattedTime || "00:00.000";
  }

  get autoStatusLabel() {
    return this.parent()?.autoStatusLabel || "";
  }

  get isWarmup() {
    return this.parent()?.isWarmup || false;
  }

  get isCooldown() {
    return this.parent()?.isCooldown || false;
  }

  get currentFlagUrl() {
    return this.parent()?.getCurrentFlagUrl
      ? this.parent().getCurrentFlagUrl()
      : "";
  }

  get customSettings(): Record<string, any> {
    return this.widget()?.customSettings || {};
  }

  getSetting<T = any>(key: string, defaultValue?: T): T {
    const settings = this.customSettings;
    if (settings && settings[key] !== undefined) {
      return settings[key] as T;
    }
    return defaultValue as T;
  }

  interpolate(text: string, customContext?: any): string {
    const leader = this.driverStandings?.[0];
    const defaultContext = {
      race: {
        name: this.raceName,
        trackName: this.trackName,
        totalHeats: this.totalHeats,
        formattedTime: this.formattedTime,
        status: this.autoStatusLabel,
        startTime: this.startTime,
        getNumTrackSections: this.numTrackSections,
        getLaneCount: this.laneCount,
        laneCount: this.laneCount,
        track: {
          name: this.trackName,
          getNumTrackSections: this.numTrackSections,
          getLaneCount: this.laneCount,
          laneCount: this.laneCount,
        },
      },
      track: {
        name: this.trackName,
        getNumTrackSections: this.numTrackSections,
        getLaneCount: this.laneCount,
        laneCount: this.laneCount,
      },
      heat: this.heat,
      driver: leader,
      standings: this.driverStandings,
      heatDrivers: this.heatDrivers,
      ...customContext,
    };
    return interpolate(text, defaultContext);
  }

  getLaneColor(
    driverOrIndex: any,
    property: "background_color" | "foreground_color" = "background_color",
  ): string {
    const parent = this.parent();
    const d = driverOrIndex?.heatData || driverOrIndex;
    if (d && typeof d === "object" && parent?.getLaneColor) {
      const col = parent.getLaneColor(d, property);
      if (col) return col;
    }
    let laneIdx =
      typeof driverOrIndex === "number"
        ? driverOrIndex
        : (driverOrIndex?.laneIndex ?? -1);

    if (laneIdx < 0 && d && typeof d === "object") {
      const heatDrivers =
        parent?.sortedHeatDrivers ||
        parent?.heatDrivers ||
        parent?.heat?.heatDrivers ||
        [];
      const entityId =
        d.driver?.entity_id ||
        d.actualDriver?.entity_id ||
        d.entityId ||
        d.driverId ||
        d.objectId;
      if (entityId) {
        const foundHd = heatDrivers.find(
          (hd: any) =>
            hd.driver?.entity_id === entityId ||
            hd.actualDriver?.entity_id === entityId ||
            hd.objectId === entityId,
        );
        if (foundHd && foundHd.laneIndex !== undefined) {
          laneIdx = foundHd.laneIndex;
        }
      }
      if (
        laneIdx < 0 &&
        driverOrIndex?.lane != null &&
        driverOrIndex.laneIndex !== undefined
      ) {
        laneIdx = driverOrIndex.lane - 1;
      }
    }

    const track =
      this.track ||
      parent?.track ||
      parent?.race?.track ||
      this.raceService?.getRace()?.track;
    if (laneIdx >= 0 && track?.lanes?.[laneIdx]) {
      const lane = track.lanes[laneIdx];
      if (property === "foreground_color") {
        if (lane.foreground_color) return lane.foreground_color;
      } else {
        const val = lane.background_color || lane.color;
        if (val) return val;
      }
    }
    const defaultBgs = [
      "#ef4444",
      "#3b82f6",
      "#22c55e",
      "#eab308",
      "#a855f7",
      "#ec4899",
      "#14b8a6",
      "#f97316",
    ];
    const defaultFgs = [
      "#ffffff",
      "#ffffff",
      "#ffffff",
      "#000000",
      "#ffffff",
      "#ffffff",
      "#000000",
      "#ffffff",
    ];
    if (laneIdx >= 0) {
      const idx = laneIdx % defaultBgs.length;
      return property === "foreground_color"
        ? defaultFgs[idx]
        : defaultBgs[idx];
    }
    return "";
  }

  isEmptyDriver(driver: any): boolean {
    if (!driver) return true;
    const d = driver.driver || driver;
    return Driver.isEmpty(d);
  }

  isHeatRacing(): boolean {
    const parent = this.parent();
    const parentState = parent?.raceState ?? parent?.parent?.raceState;
    if (parentState !== undefined && parentState !== RaceState.UNKNOWN_STATE) {
      return isRacingState(parentState);
    }
    const raceState =
      (this.race as any)?.state ?? (this.race as any)?.raceState;
    if (raceState !== undefined && raceState !== RaceState.UNKNOWN_STATE) {
      return isRacingState(raceState);
    }
    const flag = this.raceFlagService?.getFlagType?.();
    return flag === "flag.racing";
  }

  isHeatPaused(): boolean {
    const parent = this.parent();
    const parentState = parent?.raceState ?? parent?.parent?.raceState;
    if (parentState !== undefined && parentState !== RaceState.UNKNOWN_STATE) {
      return parentState === RaceState.PAUSED;
    }
    const raceState =
      (this.race as any)?.state ?? (this.race as any)?.raceState;
    if (raceState !== undefined && raceState !== RaceState.UNKNOWN_STATE) {
      return raceState === RaceState.PAUSED;
    }
    const flag = this.raceFlagService?.getFlagType?.();
    return flag === "flag.heat_paused";
  }

  isRaceOver(): boolean {
    const parent = this.parent();
    const parentState = parent?.raceState ?? parent?.parent?.raceState;
    if (parentState !== undefined && parentState !== RaceState.UNKNOWN_STATE) {
      return parentState === RaceState.RACE_OVER;
    }
    const raceState =
      (this.race as any)?.state ?? (this.race as any)?.raceState;
    if (raceState !== undefined && raceState !== RaceState.UNKNOWN_STATE) {
      return raceState === RaceState.RACE_OVER;
    }
    if (typeof parent?.isRaceOver === "function") {
      return Boolean(parent.isRaceOver());
    }
    const flag = this.raceFlagService?.getFlagType?.();
    return flag === "flag.race_over";
  }

  isAllowFinishLap(): boolean {
    const race = this.race;
    if (!race || !RacedayFormatUtils.isAllowFinish(race)) {
      return false;
    }
    const flag = this.raceFlagService?.getFlagType?.();
    if (flag === "flag.heat_finishing") {
      return true;
    }
    const rawDrivers =
      this.parent()?.sortedHeatDrivers ||
      this.parent()?.heat?.heatDrivers ||
      this.parent()?.heatDrivers ||
      [];
    const drivers =
      this.heatDrivers.length > 0
        ? this.heatDrivers
        : rawDrivers.filter((d: any) => !this.isEmptyDriver(d));
    if (drivers && drivers.length > 0) {
      const anyFinished = drivers.some((d: any) => this.isDriverFinished(d));
      const allFinished = drivers.every((d: any) => this.isDriverFinished(d));
      if (anyFinished && !allFinished) {
        return true;
      }
    }
    const scoring: any = race.heat_scoring ?? (race as any).heatScoring;
    const finishMethod = scoring?.finishMethod ?? scoring?.finish_method;
    if (finishMethod === "Timed" || finishMethod === 2) {
      const remaining =
        this.parent()?.heatTimeRemaining ?? this.parent()?.timeRemaining;
      if (remaining !== undefined && remaining <= 0) {
        return true;
      }
    }
    return false;
  }

  isDriverFinished(driver: any): boolean {
    if (!driver) return false;
    if (driver.isFinished !== undefined) return Boolean(driver.isFinished);
    const hd = driver.heatData || driver;
    if (hd.isFinished !== undefined) return Boolean(hd.isFinished);
    const p = driver.participant || driver;
    if (p?.isFinished !== undefined) return Boolean(p.isFinished);
    return false;
  }
}
