import { FinishMethod } from "@app/models/heat_scoring";
import { RACE_SLOT_KEYS, resolveRaceAudioConfig } from "@app/models/race-media";
import { HighlightLapStyle } from "@app/models/settings";
import { LapType } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { AudioAssociation, AudioPriority } from "@app/services/audio.service";
import {
  createTTSContext,
  dispatchLapAudio,
  getEffectiveDriver,
  isAudioConfigured,
  resolveLapAudio,
} from "@app/utils/audio";
import {
  arbitrateLapAudioCandidates,
  LapAudioCandidate,
} from "@app/utils/lap-audio-arbitrator";

import { RacedayActiveLayoutHelper } from "./raceday-active-layout.helper";
import { RacedayTimedAudioHelper } from "./raceday-timed-audio.helper";

export class RacedayLapAudioHelper {
  static getLapsThresholds(
    host: any,
    triggerMode: "remaining" | "elapsed" = "remaining",
  ): number[] {
    const config = resolveRaceAudioConfig(
      host.race || host.raceService?.getRace?.(),
      RACE_SLOT_KEYS.AUDIO_LAPS_LEFT,
    );
    if (config?.url) {
      const asset = (host.assets || []).find(
        (a: any) =>
          a.model?.entityId === config.url ||
          a.entity_id === config.url ||
          a._id === config.url ||
          a.name === config.url,
      );
      const entries = asset?.audioEntries || (asset as any)?.audio_entries;
      if (entries && entries.length > 0) {
        const filtered = entries.filter((e: any) => {
          const mode = e.triggerMode || e.trigger_mode || "remaining";
          return mode === triggerMode;
        });
        if (filtered.length > 0) {
          return filtered
            .map((e: any) =>
              Math.round(
                e.timeSeconds != null
                  ? e.timeSeconds
                  : e.time_seconds != null
                    ? e.time_seconds
                    : e.percentage,
              ),
            )
            .filter((t: number) => !isNaN(t) && t >= 0)
            .filter(
              (t: number, index: number, self: number[]) =>
                self.indexOf(t) === index,
            )
            .sort((a: number, b: number) =>
              triggerMode === "elapsed" ? a - b : b - a,
            );
        }
      }
    }
    return triggerMode === "remaining" ? [20, 10, 5, 1] : [];
  }

  static resolveLapsLeftCandidate(
    host: any,
    lap: any,
    driverData: DriverHeatData,
  ): LapAudioCandidate | null {
    const scoring = host.race?.heat_scoring;
    const fm: any = scoring?.finishMethod ?? (scoring as any)?.finish_method;
    const isLap = fm === FinishMethod.Lap || fm === "Lap" || fm === 1;
    if (!scoring || !isLap) return null;

    const totalLaps = scoring.finishValue ?? (scoring as any)?.finish_value;
    if (!totalLaps || totalLaps <= 0) return null;

    const lapNum = lap?.lapNumber ?? driverData?.lapCount ?? 0;
    if (lapNum <= host.leaderLaps) return null;

    const previousLeaderLaps = host.leaderLaps;
    const currentLeaderLaps = lapNum;
    const previousLapsLeft = totalLaps - previousLeaderLaps;
    const currentLapsLeft = totalLaps - currentLeaderLaps;

    const remainingCandidate =
      RacedayLapAudioHelper.checkRemainingLapsCandidate(
        host,
        totalLaps,
        previousLapsLeft,
        currentLapsLeft,
      );
    if (remainingCandidate) return remainingCandidate;

    return RacedayLapAudioHelper.checkElapsedLapsCandidate(
      host,
      previousLeaderLaps,
      currentLeaderLaps,
    );
  }

  private static checkRemainingLapsCandidate(
    host: any,
    totalLaps: number,
    previousLapsLeft: number,
    currentLapsLeft: number,
  ): LapAudioCandidate | null {
    const thresholds = RacedayLapAudioHelper.getLapsThresholds(
      host,
      "remaining",
    );
    for (const threshold of thresholds) {
      if (
        previousLapsLeft > threshold &&
        currentLapsLeft <= threshold &&
        !host.playedLapsLeft.has(threshold)
      ) {
        host.playedLapsLeft.add(threshold);
        if (Math.abs(threshold - totalLaps) < 0.1) continue;

        const entry = RacedayTimedAudioHelper.getAudioFromSetEntry(
          host,
          RACE_SLOT_KEYS.AUDIO_LAPS_LEFT,
          threshold,
          "remaining",
        );
        if (entry) {
          const isUrgent = threshold <= 1;
          const priority: AudioPriority = isUrgent ? "urgent" : "normal";
          return {
            id: "laps_left",
            config: entry.config,
            priority,
            context: undefined,
            resolvedUrl: entry.playableUrl,
            association: { widgetType: "timer" },
            isVoice: true,
          };
        }
      }
    }
    return null;
  }

  private static checkElapsedLapsCandidate(
    host: any,
    previousLeaderLaps: number,
    currentLeaderLaps: number,
  ): LapAudioCandidate | null {
    const thresholds = RacedayLapAudioHelper.getLapsThresholds(host, "elapsed");
    for (const threshold of thresholds) {
      if (
        previousLeaderLaps < threshold &&
        currentLeaderLaps >= threshold &&
        !host.playedLapsElapsed.has(threshold)
      ) {
        host.playedLapsElapsed.add(threshold);
        if (threshold <= 0) continue;

        const entry = RacedayTimedAudioHelper.getAudioFromSetEntry(
          host,
          RACE_SLOT_KEYS.AUDIO_LAPS_LEFT,
          threshold,
          "elapsed",
        );
        if (entry) {
          return {
            id: "laps_elapsed",
            config: entry.config,
            priority: "normal",
            context: undefined,
            resolvedUrl: entry.playableUrl,
            association: { widgetType: "timer" },
            isVoice: true,
          };
        }
      }
    }
    return null;
  }

  static resolveHalfwayCandidate(
    host: any,
    lap: any,
    driverData?: DriverHeatData,
  ): LapAudioCandidate | null {
    const scoring = host.race?.heat_scoring;
    const fm: any = scoring?.finishMethod ?? (scoring as any)?.finish_method;
    const isLap = fm === FinishMethod.Lap || fm === "Lap" || fm === 1;
    if (!scoring || !isLap || host.playedHalfway) return null;

    const totalLaps = scoring.finishValue;
    if (!totalLaps || totalLaps <= 1) return null;

    const halfwayLaps = totalLaps / 2;
    const lapNum = lap?.lapNumber ?? driverData?.lapCount ?? 0;
    if (lapNum > host.leaderLaps && lapNum >= halfwayLaps) {
      host.playedHalfway = true;
      const config = resolveRaceAudioConfig(
        host.race || host.raceService?.getRace?.(),
        RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
      );
      if (config && config.type === "none") return null;

      const playableUrl = config?.url
        ? RacedayTimedAudioHelper.resolveAssetPlayableUrl(host, config.url)
        : undefined;
      return {
        id: "halfway",
        config: config || { type: "preset" },
        priority: "normal",
        context: undefined,
        resolvedUrl: playableUrl,
        association: { widgetType: "timer" },
        isVoice: true,
      };
    }
    return null;
  }

  static resolveLapMilestoneCandidate(
    host: any,
    lap: any,
    driver: any,
    isBestLap: boolean,
    ttsContext: any,
    association: AudioAssociation,
  ): LapAudioCandidate | null {
    if (!driver) return null;
    const activeOverrides =
      RacedayActiveLayoutHelper.resolveDriverAudioOverrides(host);
    const specialAudio = resolveLapAudio(
      driver,
      lap.recordTier,
      isBestLap,
      lap.isNewRaceLeader,
      lap.isNewHeatLeader,
      lap.isDrift,
      activeOverrides,
    );

    if (specialAudio && isAudioConfigured(specialAudio.config)) {
      return {
        id: "milestone",
        config: specialAudio.config,
        priority: specialAudio.priority,
        context: ttsContext,
        resolvedUrl: undefined,
        association,
        isVoice: specialAudio.isVoice,
      };
    }
    return null;
  }

  static dispatchLapCandidate(
    host: any,
    candidate: LapAudioCandidate,
    queue: boolean,
  ): boolean {
    if (candidate.id === "halfway") {
      if (queue) {
        return host.audioService?.queueCallout(
          candidate.config,
          candidate.priority,
          candidate.context,
          candidate.resolvedUrl,
          candidate.association,
        );
      }
      RacedayTimedAudioHelper.playRaceSound(
        host,
        RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
        candidate.context,
        candidate.association,
      );
      return true;
    }

    if (candidate.isVoice) {
      if (queue) {
        return host.audioService?.queueCallout(
          candidate.config,
          candidate.priority,
          candidate.context,
          candidate.resolvedUrl,
          candidate.association,
        );
      }
      const result = host.audioService?.playCallout(
        candidate.config,
        candidate.priority,
        candidate.context,
        candidate.resolvedUrl,
        candidate.association,
      );
      return result !== false;
    }

    host.audioService?.playSfx(candidate.config.url, candidate.association);
    return true;
  }

  static dispatchLapFallbackSfx(
    host: any,
    driver: any,
    isBestLap: boolean,
    ttsContext: any,
    association: AudioAssociation,
    specialAudioConfig?: any,
  ): void {
    if (!driver) return;
    const activeOverrides =
      RacedayActiveLayoutHelper.resolveDriverAudioOverrides(host);
    const effectiveDriver = getEffectiveDriver(driver, activeOverrides);

    let fallbackAudio: any;
    if (
      isBestLap &&
      isAudioConfigured(effectiveDriver.bestLapAudio) &&
      (!specialAudioConfig ||
        specialAudioConfig !== effectiveDriver.bestLapAudio)
    ) {
      fallbackAudio = effectiveDriver.bestLapAudio;
    } else {
      fallbackAudio = effectiveDriver.lapAudio;
    }

    if (
      (!specialAudioConfig || specialAudioConfig !== fallbackAudio) &&
      isAudioConfigured(fallbackAudio)
    ) {
      if (fallbackAudio.type === "tts") {
        if (host.audioService?.queueCallout) {
          host.audioService.queueCallout(
            fallbackAudio,
            isBestLap ? "normal" : "low",
            ttsContext,
            undefined,
            association,
          );
        } else {
          host.audioService?.playCallout(
            fallbackAudio,
            isBestLap ? "normal" : "low",
            ttsContext,
            undefined,
            association,
          );
        }
      } else {
        host.audioService?.playSfx(fallbackAudio.url, association);
      }
    }
  }

  static handleSpecialLapAudio(
    host: any,
    lap: any,
    driverData: DriverHeatData,
    driver: any,
    ttsContext: any,
    association: AudioAssociation,
  ): boolean {
    if (lap.type === LapType.FALSE_START) {
      const audio = driver?.falseStartAudio || driver?.penaltyAudio;
      if (
        audio?.type &&
        audio.type !== "none" &&
        ((audio.type === "tts" && audio.text?.trim()) ||
          (audio.type !== "tts" && audio.url?.trim()))
      ) {
        const playableUrl = audio.url
          ? RacedayTimedAudioHelper.resolveAssetPlayableUrl(host, audio.url)
          : undefined;
        host.audioService?.playCallout(
          audio,
          "urgent",
          ttsContext,
          playableUrl,
          association,
        );
      }
      host.handleLapHighlight(lap, driverData);
      return true;
    }

    if (lap.type === LapType.MIN_LAP_TIME) {
      if ((lap.lapTime ?? 0) > 0.25) {
        if (host.playRaceSound) {
          host.playRaceSound(RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME, ttsContext);
        } else {
          RacedayTimedAudioHelper.playRaceSound(
            host,
            RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME,
            ttsContext,
          );
        }
      }
      host.handleLapHighlight(lap, driverData);
      return true;
    }

    if (lap.isDrift) {
      const audio = driver?.driftLapAudio;
      if (
        audio?.type &&
        audio.type !== "none" &&
        ((audio.type === "tts" && audio.text?.trim()) ||
          (audio.type !== "tts" && audio.url?.trim()))
      ) {
        const playableUrl = audio.url
          ? RacedayTimedAudioHelper.resolveAssetPlayableUrl(host, audio.url)
          : undefined;
        host.audioService?.playCallout(
          audio,
          "urgent",
          ttsContext,
          playableUrl,
          { ...association, eventType: "drift_lap" },
        );
      }
      host.handleLapHighlight(lap, driverData);
      return true;
    }

    return false;
  }

  static handleLapAudio(
    host: any,
    lap: any,
    driverOrData: any,
    isBestLap: boolean,
    ttsContext: any,
    explicitDriverData?: DriverHeatData,
  ): void {
    const isDriverHeatData =
      driverOrData &&
      typeof driverOrData === "object" &&
      "laneIndex" in driverOrData;
    const driverData =
      explicitDriverData || (isDriverHeatData ? driverOrData : undefined);
    const driver = isDriverHeatData ? driverOrData.driver : driverOrData;
    const hd =
      driverData ||
      host.heat?.heatDrivers?.find(
        (d: any) =>
          d.objectId === lap.objectId ||
          d.driver?.entity_id === driver?.entity_id ||
          d.laneIndex === lap.lane,
      );
    const activeOverrides =
      RacedayActiveLayoutHelper.resolveDriverAudioOverrides(host);
    const effectiveDriver = getEffectiveDriver(driver, activeOverrides);

    const association: AudioAssociation = {
      widgetType: "lane-view",
      laneIndex: hd?.laneIndex,
      driverId:
        driver?.entity_id || (driver as any)?.id || (driver as any)?.objectId,
    };

    if (
      RacedayLapAudioHelper.handleLapSpecialDirectAudio(
        host,
        lap,
        effectiveDriver,
        ttsContext,
        association,
      )
    ) {
      return;
    }

    if (effectiveDriver) {
      dispatchLapAudio(
        host.audioService,
        effectiveDriver,
        lap.recordTier,
        isBestLap,
        lap.isNewRaceLeader,
        lap.isNewHeatLeader,
        ttsContext,
        association,
        lap.isDrift,
        activeOverrides,
      );
    }
  }

  private static handleLapSpecialDirectAudio(
    host: any,
    lap: any,
    effectiveDriver: any,
    ttsContext: any,
    association: AudioAssociation,
  ): boolean {
    if (lap.type === LapType.FALSE_START) {
      const audio =
        effectiveDriver?.falseStartAudio || effectiveDriver?.penaltyAudio;
      if (
        audio?.type &&
        audio.type !== "none" &&
        ((audio.type === "tts" && audio.text?.trim()) ||
          (audio.type !== "tts" && audio.url?.trim()))
      ) {
        const playableUrl = audio.url
          ? RacedayTimedAudioHelper.resolveAssetPlayableUrl(host, audio.url)
          : undefined;
        host.audioService?.playCallout(
          audio,
          "urgent",
          ttsContext,
          playableUrl,
          association,
        );
      }
      return true;
    }

    if (lap.type === LapType.MIN_LAP_TIME) {
      if ((lap.lapTime ?? 0) > 0.25) {
        if (host.playRaceSound) {
          host.playRaceSound(RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME, ttsContext);
        } else {
          RacedayTimedAudioHelper.playRaceSound(
            host,
            RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME,
            ttsContext,
          );
        }
      }
      return true;
    }

    if (lap.isDrift) {
      const audio = effectiveDriver?.driftLapAudio;
      if (
        audio?.type &&
        audio.type !== "none" &&
        ((audio.type === "tts" && audio.text?.trim()) ||
          (audio.type !== "tts" && audio.url?.trim()))
      ) {
        const playableUrl = audio.url
          ? RacedayTimedAudioHelper.resolveAssetPlayableUrl(host, audio.url)
          : undefined;
        host.audioService?.playCallout(
          audio,
          "urgent",
          ttsContext,
          playableUrl,
          { ...association, eventType: "drift_lap" },
        );
      }
      return true;
    }

    return false;
  }

  public static handleLapEvent(
    host: any,
    lap: any,
    driverData: DriverHeatData,
  ): void {
    if (!host.isDestroyed) {
      host.livePredictionSubject.next();
    }

    const rawDriver =
      driverData?.actualDriver ||
      driverData?.participant?.driver ||
      (driverData?.driver as any)?.driver ||
      driverData?.driver;
    const activeOverrides =
      RacedayActiveLayoutHelper.resolveDriverAudioOverrides(host);
    const driver = getEffectiveDriver(rawDriver, activeOverrides);
    const isBestLap = lap.lapTime === lap.bestLapTime;
    const ttsContext = createTTSContext(driver as any, driverData as any);

    const hd =
      driverData ||
      host.heat?.heatDrivers?.find(
        (d: any) =>
          d.objectId === lap.objectId ||
          d.driver?.entity_id === driver?.entity_id ||
          d.laneIndex === lap.lane,
      );
    const association: AudioAssociation = {
      widgetType: "lane-view",
      laneIndex: hd?.laneIndex,
      driverId:
        driver?.entity_id || (driver as any)?.id || (driver as any)?.objectId,
    };

    if (
      host.handleSpecialLapAudio(
        lap,
        driverData,
        driver,
        ttsContext,
        association,
      )
    ) {
      return;
    }

    const candidates = RacedayLapAudioHelper.collectLapCandidates(
      host,
      lap,
      driverData,
      driver,
      isBestLap,
      ttsContext,
      association,
    );

    const lapNum = lap?.lapNumber ?? driverData?.lapCount ?? 0;
    if (lapNum > host.leaderLaps) {
      host.leaderLaps = lapNum;
    }

    const arbitration = arbitrateLapAudioCandidates(candidates);

    let played = false;
    if (arbitration.winner) {
      played = host.dispatchLapCandidate(arbitration.winner, false);
      for (const queued of arbitration.toQueue) {
        host.dispatchLapCandidate(queued, true);
      }
    }

    if (!played) {
      host.dispatchLapFallbackSfx(
        driver,
        isBestLap,
        ttsContext,
        association,
        arbitration.winner?.id === "milestone"
          ? arbitration.winner.config
          : undefined,
      );
    }

    host.handleLapHighlight(lap, driverData);
  }

  private static collectLapCandidates(
    host: any,
    lap: any,
    driverData: DriverHeatData,
    driver: any,
    isBestLap: boolean,
    ttsContext: any,
    association: AudioAssociation,
  ): (LapAudioCandidate | null)[] {
    const candidates: (LapAudioCandidate | null)[] = [];

    const milestoneCandidate = host.resolveLapMilestoneCandidate(
      lap,
      driver,
      isBestLap,
      ttsContext,
      association,
    );
    if (milestoneCandidate) {
      candidates.push(milestoneCandidate);
    }

    const lapsLeftCandidate = host.resolveLapsLeftCandidate(lap, driverData);
    if (lapsLeftCandidate) {
      candidates.push(lapsLeftCandidate);
    }

    const halfwayCandidate = host.resolveHalfwayCandidate(lap, driverData);
    if (halfwayCandidate) {
      candidates.push(halfwayCandidate);
    }

    return candidates;
  }

  public static handleLapHighlight(
    host: any,
    lap: any,
    driverData?: DriverHeatData,
  ): void {
    const idsToHighlight: string[] = [];
    if (lap?.objectId) idsToHighlight.push(lap.objectId);
    if (driverData?.objectId && !idsToHighlight.includes(driverData.objectId)) {
      idsToHighlight.push(driverData.objectId);
    }
    if (
      driverData?.participant?.objectId &&
      !idsToHighlight.includes(driverData.participant.objectId)
    ) {
      idsToHighlight.push(driverData.participant.objectId);
    }
    if (lap?.driverId && !idsToHighlight.includes(lap.driverId)) {
      idsToHighlight.push(lap.driverId);
    }
    if (idsToHighlight.length === 0) return;

    const laneWidgets =
      host.currentRacedayLayout?.widgets?.filter(
        (w: any) =>
          w.widgetType === "lane-view" ||
          w.widgetType === "lane-column" ||
          w.widgetType === "progress-gauge" ||
          w.widgetType === "flag" ||
          Boolean(w.widgetType?.startsWith("custom:")),
      ) || [];
    const settings = host.settingsService.getSettings();
    const fallbackEnabled = host.isPracticeLayout
      ? settings?.highlightPracticeRowOnLap !== false
      : settings?.highlightRowOnLap !== false;

    const shouldHighlight =
      laneWidgets.length > 0
        ? laneWidgets.some((w: any) => {
            if (!fallbackEnabled) return false;
            if (w.customSettings?.["highlightRowOnLap"] === false) return false;
            const style = w.customSettings?.["highlightLapStyle"];
            if (style === "none") return false;
            return true;
          })
        : fallbackEnabled;

    if (shouldHighlight) {
      RacedayLapAudioHelper.applyLapHighlightTimer(host, idsToHighlight);
    }
  }

  private static applyLapHighlightTimer(
    host: any,
    idsToHighlight: string[],
  ): void {
    for (const id of idsToHighlight) {
      const existingTimer = host.lapHighlightTimers.get(id);
      if (existingTimer) {
        clearTimeout(existingTimer);
        host.lapHighlightTimers.delete(id);
      }
      host.highlightedDrivers.add(id);
    }
    if (!host.isDestroyed) {
      host.cdr.markForCheck();
    }
    const timer = setTimeout(() => {
      for (const id of idsToHighlight) {
        host.lapHighlightTimers.delete(id);
        host.highlightedDrivers.delete(id);
      }
      if (!host.isDestroyed) {
        host.cdr.markForCheck();
      }
    }, 400);
    for (const id of idsToHighlight) {
      host.lapHighlightTimers.set(id, timer);
    }
  }

  public static getHighlightLapStyle(host: any): HighlightLapStyle {
    const laneWidgets =
      host.currentRacedayLayout?.widgets?.filter(
        (w: any) =>
          w.widgetType === "lane-view" ||
          w.widgetType === "lane-column" ||
          w.widgetType === "progress-gauge" ||
          w.widgetType === "flag" ||
          Boolean(w.widgetType?.startsWith("custom:")),
      ) || [];
    for (const w of laneWidgets) {
      const customStyle = w.customSettings?.["highlightLapStyle"];
      if (customStyle) {
        return customStyle;
      }
      if (w.customSettings?.["highlightRowOnLap"] === false) {
        return "none";
      }
      if (w.customSettings?.["highlightRowOnLap"] === true) {
        return "classic";
      }
    }
    const settings = host.settingsService?.getSettings();
    if (host.isPracticeLayout && settings?.highlightPracticeLapStyle) {
      return settings.highlightPracticeLapStyle;
    }
    return settings?.highlightLapStyle || "classic";
  }
}
