import { RaceParticipant } from "@app/models/race_participant";
import { Heat } from "@app/race/heat";

import {
  isPlaceholderParticipant,
  isStepUpParticipant,
} from "./modify-heats-modal.utils";

/**
 * Numbers for the heat grid's helper panels: who sits out a heat, how often
 * each driver runs each lane, and which heats each driver races.
 */

/** A participant's stable id (team or driver). */
export function participantKey(p: RaceParticipant | null | undefined): string {
  if (!p) return "";
  return (p as any).objectId || p.team?.entity_id || p.driver?.entity_id || "";
}

/** The real (not empty, not step-up) participants of a heat. */
export function heatParticipants(heat: Heat): RaceParticipant[] {
  return (heat.heatDrivers || [])
    .map((d) => d?.participant)
    .filter(
      (p): p is RaceParticipant =>
        !!p && !isPlaceholderParticipant(p) && !isStepUpParticipant(p),
    );
}

/** The racing participants that are not in this heat. */
export function sitsOut(
  heat: Heat,
  participants: RaceParticipant[],
): RaceParticipant[] {
  const inHeat = new Set(heatParticipants(heat).map(participantKey));
  return participants.filter((p) => !inHeat.has(participantKey(p)));
}

export interface LaneBalanceRow {
  participant: RaceParticipant;
  counts: number[];
}

/** How many heats each participant runs in each lane. */
export function laneBalance(
  heats: Heat[],
  participants: RaceParticipant[],
  laneCount: number,
): { rows: LaneBalanceRow[]; even: boolean } {
  const rows = participants.map((participant) => {
    const key = participantKey(participant);
    const counts = Array.from({ length: laneCount }, () => 0);
    for (const heat of heats) {
      for (const d of heat.heatDrivers || []) {
        if (
          d?.participant &&
          participantKey(d.participant) === key &&
          d.laneIndex >= 0 &&
          d.laneIndex < laneCount
        ) {
          counts[d.laneIndex]++;
        }
      }
    }
    return { participant, counts };
  });
  const values = rows.flatMap((r) => r.counts);
  const even = values.length > 0 && values.every((v) => v === values[0]);
  return { rows, even };
}

/** Per participant: for every heat whether they race it. */
export function restPattern(
  heats: Heat[],
  participants: RaceParticipant[],
): { participant: RaceParticipant; races: boolean[] }[] {
  const perHeat = heats.map(
    (h) => new Set(heatParticipants(h).map(participantKey)),
  );
  return participants.map((participant) => {
    const key = participantKey(participant);
    return { participant, races: perHeat.map((set) => set.has(key)) };
  });
}

/** What the grid's panels are read from: the modal's current state. */
export interface HeatGridState {
  heats: Heat[];
  participants: RaceParticipant[];
  lanes: number;
}

/** The heat grid's helper panels, worked out from the modal's state. */
export class HeatGridStats {
  constructor(private readonly state: () => HeatGridState) {}

  /** The real racers (no empty seats or step-up placeholders). */
  racers(): RaceParticipant[] {
    return this.state().participants.filter(
      (p) => !isPlaceholderParticipant(p) && !isStepUpParticipant(p),
    );
  }

  sitsOut(heat: Heat): RaceParticipant[] {
    return sitsOut(heat, this.racers());
  }

  balance(): ReturnType<typeof laneBalance> {
    const s = this.state();
    return laneBalance(s.heats, this.racers(), s.lanes);
  }

  rest(): ReturnType<typeof restPattern> {
    return restPattern(this.state().heats, this.racers());
  }
}
