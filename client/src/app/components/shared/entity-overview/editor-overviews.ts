export { EntityOverviewComponent } from "./entity-overview.component";
import { EditorOverview } from "./editor-overview";
import {
  CAR_SORTS,
  carCards,
  classFilters,
  DRIVER_SORTS,
  driverCards,
  labelFilters,
  overviewSignature,
  TEAM_SORTS,
  teamCards,
} from "./overview-cards.helper";
import {
  EVENT_SORTS,
  eventCards,
  eventSignature,
  hardwareFilters,
  OverviewTranslate,
  RACE_SORTS,
  raceCards,
  raceSignature,
  raceTrackFilters,
  SEASON_SORTS,
  seasonCards,
  seasonSignature,
  TRACK_SORTS,
  trackCards,
  trackSignature,
} from "./setup-overview-cards.helper";

/** Overview for the Driver editor (call from a field initializer). */
export function driverOverview(host: any): EditorOverview {
  return new EditorOverview(
    {
      select: (id) => host.onSelectDriverById(id),
      add: () => host.onAddNewDriver(),
      cards: (o) =>
        driverCards(
          host.allDrivers || [],
          host.allLabels || [],
          o.ratings,
          host.dataService?.serverUrl || "",
        ),
      signature: () => overviewSignature(host.allDrivers || []),
      changed: () => host.cdr?.markForCheck(),
      filters: () => labelFilters(host.allLabels || []),
      sorts: DRIVER_SORTS,
    },
    { ratings: true },
  );
}

/** Overview for the Team editor. */
export function teamOverview(host: any): EditorOverview {
  return new EditorOverview(
    {
      select: (id) => host.onSelectTeamById(id),
      add: () => host.onAddNewTeam(),
      cards: (o) =>
        teamCards(
          host.allTeams || [],
          host.allDrivers || [],
          host.allLabels || [],
          o.ratings,
          host.dataService?.serverUrl || "",
        ),
      signature: () =>
        `${overviewSignature(host.allTeams || [])}#${host.allDrivers?.length || 0}`,
      changed: () => host.cdr?.markForCheck(),
      filters: () => labelFilters(host.allLabels || []),
      sorts: TEAM_SORTS,
    },
    { ratings: true },
  );
}

/** Overview for the Slotcar editor. */
export function carOverview(host: any): EditorOverview {
  return new EditorOverview(
    {
      select: (id) => host.onSelectCarById(id),
      add: () => host.onAddNewCar(),
      cards: (o) =>
        carCards(
          host.allCars || [],
          o.carStats,
          host.dataService?.serverUrl || "",
        ),
      signature: () => overviewSignature(host.allCars || []),
      changed: () => host.cdr?.markForCheck(),
      filters: () => classFilters(host.allCars || []),
      sorts: CAR_SORTS,
    },
    { carStats: true },
  );
}

/** The editor's translations (keys as they are when it has none, e.g. in tests). */
function translator(host: any): OverviewTranslate {
  return (key, params) =>
    host.translationService?.translate?.(key, params) ?? key;
}

/**
 * Part of every signature: changes when the translations arrive or the
 * language changes, so the cards' words follow.
 */
const words = (host: any) => translator(host)("OV_NO_RACES_YET");

/** Overview for the Track editor. */
export function trackOverview(host: any): EditorOverview {
  return new EditorOverview({
    select: (id) => host.onSelectTrackById(id),
    add: () => host.onAddNewTrack(),
    cards: () => trackCards(host.allTracks || [], translator(host)),
    signature: () => `${trackSignature(host.allTracks || [])}#${words(host)}`,
    filters: () => hardwareFilters(host.allTracks || [], translator(host)),
    sorts: TRACK_SORTS,
  });
}

/** Overview for the Race formats editor. */
export function raceOverview(host: any): EditorOverview {
  return new EditorOverview({
    select: (id) => host.onSelectRaceById(id),
    add: () => host.onAddNewRace(),
    cards: () =>
      raceCards(host.allRaces || [], host.tracks || [], translator(host)),
    signature: () =>
      `${raceSignature(host.allRaces || [], host.tracks || [])}#${words(host)}`,
    filters: () => raceTrackFilters(host.allRaces || [], host.tracks || []),
    sorts: RACE_SORTS,
  });
}

/** Overview for the Event editor. */
export function eventOverview(host: any): EditorOverview {
  return new EditorOverview({
    select: (id) => host.onSelectEventById(id),
    add: () => host.onAddNewEvent(),
    cards: () =>
      eventCards(
        host.existingEvents || [],
        host.availableRaces || [],
        translator(host),
      ),
    signature: () =>
      `${eventSignature(host.existingEvents || [], host.availableRaces || [])}#${words(host)}`,
    sorts: EVENT_SORTS,
  });
}

/** Overview for the Season editor. */
export function seasonOverview(host: any): EditorOverview {
  return new EditorOverview({
    select: (id) => host.onSelectSeasonById(id),
    add: () => host.onAddNewSeason(),
    cards: () => seasonCards(host.existingSeasons || [], translator(host)),
    signature: () =>
      `${seasonSignature(host.existingSeasons || [])}#${words(host)}`,
    sorts: SEASON_SORTS,
  });
}
