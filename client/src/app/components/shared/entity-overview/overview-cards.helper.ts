import { CarStatRow } from "@app/models/car-stats";
import { DriverLabel } from "@app/models/driver-label";
import { LiveDriverRating } from "@app/services/elo-rankings.service";

import {
  OverviewCard,
  OverviewFilter,
  OverviewSort,
} from "./entity-overview.component";

interface Named {
  entity_id: string;
  name: string;
  avatarUrl?: string;
}

interface DriverLike extends Named {
  nickname?: string;
  labelIds?: string[];
}

interface TeamLike extends Named {
  driverIds: string[];
  labelIds?: string[];
}

interface CarLike extends Named {
  brand?: string;
  carClass?: string;
  scale?: string;
  motor?: string;
  tyres?: string;
}

/** An avatar or picture path as a full URL. */
export function resolveImage(
  url: string | undefined,
  serverUrl: string,
): string {
  if (!url) return "";
  if (/^(https?:|data:|blob:)/.test(url)) return url;
  return `${serverUrl || ""}${url.startsWith("/") ? "" : "/"}${url}`;
}

const ratingOf = (ratings: LiveDriverRating[], kind: string, id: string) =>
  ratings.find((r) => r.kind === kind && r.id === id);

const labelChips = (ids: string[] | undefined, labels: DriverLabel[]) =>
  (ids || [])
    .map((id) => labels.find((l) => l.entity_id === id))
    .filter((l): l is DriverLabel => !!l)
    .map((l) => ({ text: l.name, color: l.color }));

export const DRIVER_SORTS: OverviewSort[] = [
  { id: "name", labelKey: "OV_SORT_NAME" },
  { id: "elo", labelKey: "OV_SORT_ELO" },
  { id: "last", labelKey: "OV_SORT_LAST_RACED" },
];

export const TEAM_SORTS: OverviewSort[] = [
  { id: "name", labelKey: "OV_SORT_NAME" },
  { id: "elo", labelKey: "OV_SORT_ELO" },
];

export const CAR_SORTS: OverviewSort[] = [
  { id: "name", labelKey: "OV_SORT_NAME" },
  { id: "races", labelKey: "OV_SORT_MOST_RACED" },
  { id: "best", labelKey: "OV_SORT_BEST_LAP", asc: true },
];

export function labelFilters(labels: DriverLabel[]): OverviewFilter[] {
  return labels.map((l) => ({
    id: l.entity_id,
    label: l.name,
    color: l.color,
  }));
}

export function classFilters(cars: CarLike[]): OverviewFilter[] {
  const classes = [
    ...new Set(cars.map((c) => c.carClass).filter((c): c is string => !!c)),
  ];
  return classes.sort().map((c) => ({ id: c, label: c }));
}

export function driverCards(
  drivers: DriverLike[],
  labels: DriverLabel[],
  ratings: LiveDriverRating[],
  serverUrl: string,
): OverviewCard[] {
  return drivers.map((d) => {
    const r = ratingOf(ratings, "driver", d.entity_id);
    return {
      id: d.entity_id,
      name: d.name,
      sub: d.nickname || "",
      image: resolveImage(d.avatarUrl, serverUrl),
      chips: labelChips(d.labelIds, labels),
      stats: r
        ? [
            {
              labelKey: "OV_STAT_ELO",
              value: String(Math.round(r.live_rating)),
            },
            { labelKey: "OV_STAT_RACES", value: String(r.races) },
            { labelKey: "OV_STAT_WINS", value: String(r.wins) },
          ]
        : [],
      rank: r?.live_position,
      filterKeys: d.labelIds || [],
      sortValues: {
        name: d.name,
        elo: r ? r.live_rating : -1,
        last: r?.last_raced || 0,
      },
    };
  });
}

export function teamCards(
  teams: TeamLike[],
  drivers: DriverLike[],
  labels: DriverLabel[],
  ratings: LiveDriverRating[],
  serverUrl: string,
): OverviewCard[] {
  return teams.map((t) => {
    const r = ratingOf(ratings, "team", t.entity_id);
    const members = t.driverIds
      .map((id) => drivers.find((d) => d.entity_id === id))
      .filter((d): d is DriverLike => !!d);
    return {
      id: t.entity_id,
      name: t.name,
      sub: members.map((m) => m.name).join(", "),
      image: resolveImage(t.avatarUrl, serverUrl),
      members: members
        .slice(0, 6)
        .map((m) => resolveImage(m.avatarUrl, serverUrl)),
      chips: labelChips(t.labelIds, labels),
      stats: r
        ? [
            {
              labelKey: "OV_STAT_ELO",
              value: String(Math.round(r.live_rating)),
            },
            { labelKey: "OV_STAT_RACES", value: String(r.races) },
          ]
        : [],
      rank: r?.live_position,
      filterKeys: t.labelIds || [],
      sortValues: { name: t.name, elo: r ? r.live_rating : -1 },
    };
  });
}

export function carCards(
  cars: CarLike[],
  stats: CarStatRow[],
  serverUrl: string,
): OverviewCard[] {
  return cars.map((c) => {
    const s = stats.find(
      (row) => row.key === c.entity_id || row.label === c.name,
    );
    const best = s && s.best_lap_time > 0 ? s.best_lap_time : 0;
    return {
      id: c.entity_id,
      name: c.name,
      sub: [c.brand, c.carClass, c.scale].filter(Boolean).join(" · "),
      image: resolveImage(c.avatarUrl, serverUrl),
      chips: [c.motor, c.tyres]
        .filter((x): x is string => !!x)
        .map((text) => ({ text })),
      stats: s
        ? [
            { labelKey: "OV_STAT_RACES", value: String(s.races) },
            { labelKey: "OV_STAT_BEST", value: best ? best.toFixed(3) : "—" },
          ]
        : [],
      filterKeys: c.carClass ? [c.carClass] : [],
      sortValues: {
        name: c.name,
        races: s?.races ?? 0,
        best: best || Number.MAX_SAFE_INTEGER,
      },
    };
  });
}

/** A key that changes when the list (names, pictures, labels) changes. */
export function overviewSignature(
  list: {
    entity_id: string;
    name: string;
    avatarUrl?: string;
    labelIds?: string[];
  }[],
): string {
  return list
    .map(
      (x) =>
        `${x.entity_id}:${x.name}:${x.avatarUrl || ""}:${(x.labelIds || []).join(",")}`,
    )
    .join("|");
}
