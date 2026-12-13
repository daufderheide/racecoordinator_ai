import { createMockEditorData } from "@app/components/raceday/utils/raceday-mock.utils";
import { Driver } from "@app/models/driver";
import { HeatRanking } from "@app/models/heat_scoring";
import { OverallRanking } from "@app/models/overall_scoring";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Heat } from "@app/race/heat";

export interface DriverOverallStandingsRow {
  rank: number;
  driver: Driver;
  score: number;
  laps: number;
  averageLapTime: number;
  medianLapTime: number;
  bestLapTime: number;
  totalTime: number;
  gap1st: number | null;
  gapAhead: number | null;
  avatarUrl: string;
}

export class DriverResultsLookupHelper {
  static getEditorMockData(): ReturnType<typeof createMockEditorData> {
    return createMockEditorData();
  }

  static resolveDriverId(parent: any): string {
    const direct = parent?.activeDriverId || parent?.driverId;
    if (direct) return direct;
    const first = parent?.participants?.[0];
    return (
      first?.team?.entity_id ||
      first?.driver?.entity_id ||
      first?.objectId ||
      ""
    );
  }

  static resolveCanonicalDriverId(
    participants: RaceParticipant[],
    heats: Heat[],
    driverId: string,
  ): string {
    if (!driverId) return "";
    const p = this.resolveParticipant(participants, driverId);
    if (p?.team?.entity_id) return p.team.entity_id;
    if (p?.driver?.entity_id) return p.driver.entity_id;
    const model = this.resolveDriverModel(participants, heats, driverId);
    if (model?.entity_id) return model.entity_id;
    return driverId;
  }

  static resolveParticipant(
    participants: RaceParticipant[],
    driverId: string,
  ): RaceParticipant | undefined {
    if (!driverId || !Array.isArray(participants)) return undefined;
    return participants.find(
      (curr) =>
        curr?.objectId === driverId ||
        curr?.driver?.entity_id === driverId ||
        curr?.team?.entity_id === driverId,
    );
  }

  static resolveDriverModel(
    participants: RaceParticipant[],
    heats: Heat[],
    driverId: string,
  ): Driver | any | undefined {
    const p = this.resolveParticipant(participants, driverId);
    if (p) {
      return p.team && (p.team.entity_id === driverId || !p.driver)
        ? p.team
        : p.driver;
    }
    for (const heat of heats || []) {
      const hd = heat?.heatDrivers?.find(
        (curr) =>
          curr?.participant?.driver?.entity_id === driverId ||
          curr?.participant?.team?.entity_id === driverId ||
          curr?.actualDriver?.entity_id === driverId,
      );
      if (hd?.participant) {
        return hd.participant.team?.entity_id === driverId
          ? hd.participant.team
          : hd.participant.driver;
      }
    }
    return undefined;
  }

  static isFastestLapRace(race?: Race): boolean {
    const overallMethod = race?.overall_scoring?.rankingMethod;
    const heatRanking = race?.heat_scoring?.heatRanking;
    return (
      overallMethod === OverallRanking.OR_FASTEST_LAP ||
      (overallMethod as any) === "FASTEST_LAP" ||
      heatRanking === HeatRanking.HR_FASTEST_LAP ||
      (heatRanking as any) === "FASTEST_LAP"
    );
  }

  static resolveOverallRow(
    participants: RaceParticipant[],
    race: Race | undefined,
    driverId: string,
  ): DriverOverallStandingsRow | undefined {
    if (
      !driverId ||
      !Array.isArray(participants) ||
      participants.length === 0
    ) {
      return undefined;
    }
    const valid = participants.filter(
      (p) => p && ((p.driver && !Driver.isEmpty(p.driver)) || p.team),
    );
    if (valid.length === 0) return undefined;

    const sorted = [...valid].sort((a, b) => {
      if (a.rank !== b.rank) {
        if (a.rank === 0) return 1;
        if (b.rank === 0) return -1;
        return a.rank - b.rank;
      }
      if (b.rankValue !== a.rankValue) return b.rankValue - a.rankValue;
      if (b.totalLaps !== a.totalLaps) return b.totalLaps - a.totalLaps;
      return a.totalTime - b.totalTime;
    });

    const isFastestLap = this.isFastestLapRace(race);
    const idx = sorted.findIndex(
      (curr) =>
        curr.objectId === driverId ||
        curr.driver?.entity_id === driverId ||
        curr.team?.entity_id === driverId,
    );
    if (idx < 0) return undefined;

    const curr = sorted[idx];
    let gap1st: number | null = idx === 0 ? null : (curr.gapLeader ?? null);
    let gapAhead: number | null = idx === 0 ? null : (curr.gapPosition ?? null);

    if (gap1st === undefined || isNaN(gap1st as number)) gap1st = null;
    if (gapAhead === undefined || isNaN(gapAhead as number)) gapAhead = null;
    if (idx > 0 && isFastestLap) {
      if (curr.bestLapTime <= 0 || sorted[0].bestLapTime <= 0) gap1st = null;
      if (curr.bestLapTime <= 0 || sorted[idx - 1].bestLapTime <= 0) {
        gapAhead = null;
      }
    }

    return {
      rank: curr.rank || idx + 1,
      driver: (curr.team || curr.driver) as Driver,
      score: curr.rankValue || 0,
      laps: curr.totalLaps || 0,
      averageLapTime: curr.averageLapTime || 0,
      medianLapTime: curr.medianLapTime || 0,
      bestLapTime: curr.bestLapTime || 0,
      totalTime: curr.totalTime || 0,
      gap1st,
      gapAhead,
      avatarUrl: curr.driver?.avatarUrl || "",
    };
  }

  static resolveLiveEntityIds(
    driverId: string,
    driver: any,
    participants: RaceParticipant[],
    heats: Heat[],
  ): Set<string> {
    const ids = new Set<string>();
    const addIf = (val: unknown) => {
      if (typeof val === "string" && val.length > 0) ids.add(val);
    };
    addIf(driverId);
    addIf(driver?.entity_id);
    addIf(driver?.id);
    addIf(driver?.objectId);

    const p = this.resolveParticipant(participants, driverId);
    if (p) {
      addIf(p.objectId);
      addIf(p.driver?.entity_id);
      addIf((p.driver as any)?.id);
      addIf(p.team?.entity_id);
      addIf((p.team as any)?.id);
    }

    for (const heat of heats || []) {
      for (const hd of heat?.heatDrivers || []) {
        const hdAny = hd as any;
        const candidates = [
          hd.objectId,
          hd.participant?.objectId,
          hd.participant?.driver?.entity_id,
          (hd.participant?.driver as any)?.id,
          hd.participant?.team?.entity_id,
          (hd.participant?.team as any)?.id,
          hdAny.driver?.entity_id,
          hdAny.driver?.id,
          hd.actualDriver?.entity_id,
          (hd.actualDriver as any)?.id,
        ];
        if (candidates.some((c) => c && ids.has(c))) {
          candidates.forEach(addIf);
        }
      }
    }
    return ids;
  }

  static formatGap(gap: number | null): string {
    if (gap === null || isNaN(gap)) return "--.---";
    if (gap === 0) return "0.000";
    const sign = gap > 0 ? "+" : "";
    return `${sign}${gap.toFixed(3)}`;
  }
}
