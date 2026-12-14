import { DriverHeatData } from "@app/race/driver_heat_data";

/**
 * Resolves the initial heat and driver index when the Adjust Lap Sections/Time
 * dialog opens in full menu mode.
 */
export function resolveInitialMenuSelection(
  allHeats: any[],
  clickedHd: DriverHeatData | null,
  currentHeatNum: number,
): { heatIndex: number; laneIndex: number } {
  if (clickedHd) {
    let lastRacedHeatIdx = -1;
    let lastRacedDriverIdx = -1;
    let firstHeatIdx = -1;
    let firstDriverIdx = -1;

    for (let hIdx = 0; hIdx < allHeats.length; hIdx++) {
      const heat = allHeats[hIdx];
      const rawDrivers = heat?.heatDrivers || heat?.drivers || [];
      const dIdx = rawDrivers.findIndex((d: any) =>
        doesDriverMatch(d, clickedHd),
      );
      if (dIdx < 0) continue;

      if (firstHeatIdx < 0) {
        firstHeatIdx = hIdx;
        firstDriverIdx = dIdx;
      }

      if (hasDriverRacedInHeat(heat, rawDrivers[dIdx])) {
        lastRacedHeatIdx = hIdx;
        lastRacedDriverIdx = dIdx;
      }
    }

    if (lastRacedHeatIdx >= 0) {
      return { heatIndex: lastRacedHeatIdx, laneIndex: lastRacedDriverIdx };
    }
    if (firstHeatIdx >= 0) {
      return { heatIndex: firstHeatIdx, laneIndex: firstDriverIdx };
    }
  }

  const currentIdx = allHeats.findIndex((h) => h.heatNumber === currentHeatNum);
  return { heatIndex: currentIdx >= 0 ? currentIdx : 0, laneIndex: 0 };
}

/**
 * Checks whether a driver has raced in the given heat (including started heats
 * or heats with recorded activity).
 */
export function hasDriverRacedInHeat(heat: any, d: any): boolean {
  if (heat?.started) {
    return true;
  }
  if (!d) return false;
  return Boolean(
    d.isFinished ||
    (d.lapCount ?? 0) > 0 ||
    (d.adjustedLapCount ?? 0) > 0 ||
    (d.totalTime ?? 0) > 0 ||
    (d.userLaps ?? 0) !== 0 ||
    (d.userTime ?? 0) !== 0 ||
    (d.crashes ?? 0) > 0 ||
    (d.falseStarts ?? 0) > 0 ||
    (d.laps?.length ?? 0) > 0 ||
    (d.lapTimes?.length ?? 0) > 0,
  );
}

/**
 * Matches a heat driver entry against the clicked DriverHeatData using entity IDs.
 */
export function doesDriverMatch(candidate: any, target: any): boolean {
  if (!candidate || !target) return false;

  const cParticipantId = candidate.participant?.objectId;
  const tParticipantId = target.participant?.objectId;
  if (cParticipantId && tParticipantId) {
    return cParticipantId === tParticipantId;
  }

  if (cParticipantId && target.objectId && cParticipantId === target.objectId) {
    return true;
  }
  if (
    tParticipantId &&
    candidate.objectId &&
    tParticipantId === candidate.objectId
  ) {
    return true;
  }
  if (
    candidate.objectId &&
    target.objectId &&
    candidate.objectId === target.objectId
  ) {
    return true;
  }

  const cTeamId =
    candidate.participant?.team?.entity_id ||
    candidate.team?.entity_id ||
    candidate.driver?.team?.entity_id;
  const tTeamId =
    target.participant?.team?.entity_id ||
    target.team?.entity_id ||
    target.driver?.team?.entity_id;
  if (cTeamId && tTeamId) {
    return cTeamId === tTeamId;
  }

  const cDriverId =
    candidate.participant?.driver?.entity_id ||
    candidate.participant?.driver?.id ||
    candidate.driver?.entity_id ||
    candidate.driver?.id ||
    candidate.actualDriver?.entity_id ||
    candidate.actualDriver?.id ||
    candidate.driverId;
  const tDriverId =
    target.participant?.driver?.entity_id ||
    target.participant?.driver?.id ||
    target.driver?.entity_id ||
    target.driver?.id ||
    target.actualDriver?.entity_id ||
    target.actualDriver?.id ||
    target.driverId;
  if (cDriverId && tDriverId) {
    return cDriverId === tDriverId;
  }

  return false;
}
