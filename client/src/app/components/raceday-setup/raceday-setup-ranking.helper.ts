import { catchError, of } from "rxjs";
import {
  LiveDriverRating,
  LiveRatingsResponse,
} from "@app/services/elo-rankings.service";

import { isDriver, Participant } from "./raceday-setup-participant.helper";

/** The key of a rating: drivers and teams have their own ids (#1252). */
export function ratingKey(kind: string, id: string): string {
  return `${kind === "team" ? "team" : "driver"}:${id}`;
}

/** The key of a racing-list entry, matching {@link ratingKey}. */
export function participantRatingKey(p: Participant): string {
  return ratingKey(isDriver(p) ? "driver" : "team", p.entity_id);
}

/**
 * Orders racers by their ELO rating, highest first (#1252). Racers without a
 * rating go last, in the order they were in.
 */
export function sortParticipantsByRating(
  participants: Participant[],
  ratings: Map<string, number>,
): Participant[] {
  return participants
    .map((p, index) => ({
      p,
      index,
      rating: ratings.get(participantRatingKey(p)),
    }))
    .sort((a, b) => {
      if (a.rating === undefined && b.rating === undefined)
        return a.index - b.index;
      if (a.rating === undefined) return 1;
      if (b.rating === undefined) return -1;
      return b.rating - a.rating || a.index - b.index;
    })
    .map((x) => x.p);
}

/**
 * The ELO ranking in Race Day Setup (#1252): always the real races, never the
 * demo ones. Shown in the card when no season is selected, and used by
 * "Sort by ranking".
 */
export class RacedaySetupRankingHelper {
  static load(host: any): void {
    const ratings$ = host.eloRankingsService?.getLiveRatings?.(false);
    if (!ratings$) {
      host.eloRankings = [];
      return;
    }
    ratings$
      .pipe(catchError(() => of(null)))
      .subscribe((data: LiveRatingsResponse | null) => {
        host.eloRankings = data?.rankings || [];
        host.cdr?.markForCheck?.();
      });
  }

  /** Each rating by {@link ratingKey}. */
  static ratings(host: any): Map<string, number> {
    const rows: LiveDriverRating[] = host.eloRankings || [];
    return new Map(rows.map((r) => [ratingKey(r.kind, r.id), r.live_rating]));
  }

  static sortByRanking(host: any): void {
    const ratings = RacedaySetupRankingHelper.ratings(host);
    if (ratings.size === 0) return;
    host.updateListWithRefresh(() => {
      host.selectedParticipants = sortParticipantsByRating(
        host.selectedParticipants,
        ratings,
      );
    });
  }
}
