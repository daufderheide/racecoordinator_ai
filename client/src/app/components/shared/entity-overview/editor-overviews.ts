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
