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

/** How a participant's count in one lane compares with what an even spread needs. */
export type LaneBalanceLevel = "low" | "ok" | "high";

export interface LaneBalanceRow {
  participant: RaceParticipant;
  counts: number[];
  levels: LaneBalanceLevel[];
  even: boolean;
}

/** How many heats each participant runs in each lane. */
export function laneBalance(
  heats: Heat[],
  participants: RaceParticipant[],
  laneCount: number,
): { rows: LaneBalanceRow[]; even: boolean; uneven: number } {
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
    const total = counts.reduce((a, b) => a + b, 0);
    const expected = Math.max(1, Math.round(total / Math.max(1, laneCount)));
    const even =
      counts.length > 0 &&
      counts[0] > 0 &&
      counts.every((c) => c === counts[0]);
    const levels = counts.map(
      (c): LaneBalanceLevel =>
        c < expected ? "low" : c > expected ? "high" : "ok",
    );
    return { participant, counts, levels, even };
  });
  const uneven = rows.filter((r) => !r.even).length;
  const even = rows.length > 0 && laneCount > 0 && uneven === 0;
  return { rows, even, uneven };
}

/** Per participant: for every heat whether they race it and longest wait between races. */
export function restPattern(
  heats: Heat[],
  participants: RaceParticipant[],
): { participant: RaceParticipant; races: boolean[]; longestWait: number }[] {
  const perHeat = heats.map(
    (h) => new Set(heatParticipants(h).map(participantKey)),
  );
  return participants.map((participant) => {
    const key = participantKey(participant);
    const races = perHeat.map((set) => set.has(key));
    let longestWait = 0;
    let last = -1;
    races.forEach((raced, i) => {
      if (!raced) return;
      if (last >= 0) longestWait = Math.max(longestWait, i - last - 1);
      last = i;
    });
    return { participant, races, longestWait };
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
