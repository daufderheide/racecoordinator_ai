import { ROTATION_KEYS } from "@app/components/race-editor/race-editor-summary.helper";
import { calculateSeasonStandings } from "@app/components/season-editor/season-editor.utils";
import { Season } from "@app/models/season";

import {
  OverviewCard,
  OverviewChip,
  OverviewFilter,
  OverviewSort,
} from "./entity-overview.component";

/**
 * The overview cards of the Track, Race format, Event and Season editors,
 * built from the lists those editors already load.
 */

/** Translates a key (the editor's TranslationService). */
export type OverviewTranslate = (
  key: string,
  params?: Record<string, unknown>,
) => string;

interface LaneLike {
  foreground_color?: string;
  background_color?: string;
}

interface TrackLike {
  entity_id: string;
  name: string;
  track_scale?: number;
  lanes?: LaneLike[];
  arduino_configs?: unknown[];
  trackmate_configs?: unknown[];
  phidget_configs?: unknown[];
  ds_configs?: unknown[];
  bart_configs?: unknown[];
}

interface EventLike {
  entity_id?: string;
  name: string;
  auto_advance_time?: number;
  races?: unknown[];
}

/** The hardware a track can have, in the order the Track editor shows it. */
export const TRACK_HARDWARE: {
  id: string;
  field: keyof TrackLike;
  labelKey?: string;
  label?: string;
}[] = [
  { id: "arduino", field: "arduino_configs", labelKey: "TE_HW_ARDUINO" },
  { id: "trackmate", field: "trackmate_configs", labelKey: "TE_HW_TRACKMATE" },
  { id: "phidget", field: "phidget_configs", labelKey: "TE_HW_PHIDGET" },
  { id: "ds", field: "ds_configs", labelKey: "TE_HW_DS" },
  { id: "bart", field: "bart_configs", label: "BART" },
];

export const TRACK_SORTS: OverviewSort[] = [
  { id: "name", labelKey: "OV_SORT_NAME" },
  { id: "lanes", labelKey: "OV_SORT_MOST_LANES" },
];

export const RACE_SORTS: OverviewSort[] = [
  { id: "name", labelKey: "OV_SORT_NAME" },
];

export const EVENT_SORTS: OverviewSort[] = [
  { id: "name", labelKey: "OV_SORT_NAME" },
  { id: "races", labelKey: "OV_SORT_MOST_RACES" },
];

export const SEASON_SORTS: OverviewSort[] = [
  { id: "name", labelKey: "OV_SORT_NAME" },
  { id: "races", labelKey: "OV_SORT_MOST_RACES" },
  { id: "last", labelKey: "OV_SORT_LAST_RACED" },
];

const hardwareLabel = (
  hw: (typeof TRACK_HARDWARE)[number],
  t: OverviewTranslate,
): string => (hw.labelKey ? t(hw.labelKey) : hw.label || hw.id);

const countOf = (list: unknown): number =>
  Array.isArray(list) ? list.length : 0;

/** "1/32" for a track scale of 1/32; "" when not set. */
export function trackScaleLabel(scale: number | undefined): string {
  if (!scale || scale <= 0 || scale > 1) return "";
  return `1/${Math.round(1 / scale)}`;
}

/** Which hardware a track has (ids from TRACK_HARDWARE). */
export function trackHardware(track: TrackLike): string[] {
  return TRACK_HARDWARE.filter((hw) => countOf(track[hw.field]) > 0).map(
    (hw) => hw.id,
  );
}

export function trackCards(
  tracks: TrackLike[],
  t: OverviewTranslate,
): OverviewCard[] {
  return tracks.map((track) => {
    const lanes = track.lanes || [];
    const chips: OverviewChip[] = TRACK_HARDWARE.filter(
      (hw) => countOf(track[hw.field]) > 0,
    ).map((hw) => {
      const n = countOf(track[hw.field]);
      const label = hardwareLabel(hw, t);
      return { text: n > 1 ? `${n}× ${label}` : label };
    });
    return {
      id: track.entity_id,
      name: track.name,
      sub: trackScaleLabel(track.track_scale),
      image: "",
      icon: "route",
      dots: lanes.map((l, i) => ({
        color: l.background_color || "#64748b",
        textColor: l.foreground_color || undefined,
        text: String(i + 1),
      })),
      chips: chips.length ? chips : [{ text: t("OV_NO_HARDWARE") }],
      stats: [{ labelKey: "OV_STAT_LANES", value: String(lanes.length) }],
      filterKeys: trackHardware(track),
      sortValues: { name: track.name, lanes: lanes.length },
    };
  });
}

/** Filter chips for the hardware the tracks have. */
export function hardwareFilters(
  tracks: TrackLike[],
  t: OverviewTranslate,
): OverviewFilter[] {
  const used = new Set(tracks.flatMap((tr) => trackHardware(tr)));
  return TRACK_HARDWARE.filter((hw) => used.has(hw.id)).map((hw) => ({
    id: hw.id,
    label: hardwareLabel(hw, t),
  }));
}

/**
 * "25 laps" / "5 min" / "90 s": how a race format's heats end. A heat
 * with no limit (like the Practice format) runs until it is stopped.
 */
export function raceFinishRule(race: any, t: OverviewTranslate): string {
  const heat = race?.heat_scoring;
  const value = Number(heat?.finish_value) || 0;
  if (heat?.finish_method && value <= 0) {
    return t("OV_FINISH_UNTIL_STOPPED");
  }
  if (heat?.finish_method === "Lap") {
    return t("RE_SUM_FINISH_LAPS", { value });
  }
  if (heat?.finish_method === "Timed") {
    return value > 0 && value % 60 === 0
      ? t("OV_FINISH_MINUTES", { value: value / 60 })
      : t("RE_SUM_FINISH_TIMED", { value });
  }
  return "";
}

const raceTrackId = (race: any): string =>
  race?.track_entity_id || race?.track?.entity_id || "";

export function raceCards(
  races: any[],
  tracks: { entity_id: string; name: string }[],
  t: OverviewTranslate,
): OverviewCard[] {
  return races.map((race) => {
    const trackId = raceTrackId(race);
    const trackName =
      tracks.find((tr) => tr.entity_id === trackId)?.name ||
      race?.track?.name ||
      "";
    const rotation = race?.heat_rotation_type;
    const rotationText =
      rotation && ROTATION_KEYS[rotation] ? t(ROTATION_KEYS[rotation]) : "";
    const badges: [boolean, string][] = [
      [Boolean(race?.practice), "RE_PRACTICE"],
      [
        Boolean(
          race?.fuel_options?.enabled || race?.digital_fuel_options?.enabled,
        ),
        "OV_BADGE_FUEL",
      ],
      [Boolean(race?.group_options?.enabled), "OV_BADGE_GROUPS"],
    ];
    return {
      id: race.entity_id,
      name: race.name,
      sub: [raceFinishRule(race, t), rotationText].filter(Boolean).join(" · "),
      image: "",
      icon: "sports_score",
      chips: badges.filter(([on]) => on).map(([, key]) => ({ text: t(key) })),
      stats: trackName ? [{ labelKey: "OV_STAT_TRACK", value: trackName }] : [],
      filterKeys: trackId ? [trackId] : [],
      sortValues: { name: race.name },
    };
  });
}

/** Filter chips for the tracks the race formats use. */
export function raceTrackFilters(
  races: any[],
  tracks: { entity_id: string; name: string }[],
): OverviewFilter[] {
  const used = new Set(races.map(raceTrackId).filter(Boolean));
  return tracks
    .filter((tr) => used.has(tr.entity_id))
    .map((tr) => ({ id: tr.entity_id, label: tr.name }));
}

const eventRaceId = (item: any): string =>
  typeof item === "string" ? item : item?.raceId || item?.race_id || "";

export function eventCards(
  events: EventLike[],
  races: { entity_id: string; name: string }[],
  t: OverviewTranslate,
): OverviewCard[] {
  return events.map((ev) => {
    const items = ev.races || [];
    const names = items.map((item) => {
      const id = eventRaceId(item);
      return races.find((r) => r.entity_id === id)?.name || id;
    });
    const secs = Number(ev.auto_advance_time) || 0;
    const shown = names.slice(0, 3).join(", ");
    return {
      id: ev.entity_id || "",
      name: ev.name,
      sub: names.length
        ? names.length > 3
          ? `${shown}, …`
          : shown
        : t("OV_NO_RACES_YET"),
      image: "",
      icon: "event",
      chips: [
        {
          text:
            secs > 0
              ? t("OV_AUTO_ADVANCE", { seconds: secs })
              : t("OV_MANUAL_ADVANCE"),
        },
      ],
      stats: [{ labelKey: "OV_STAT_RACES", value: String(names.length) }],
      filterKeys: [],
      sortValues: { name: ev.name, races: names.length },
    };
  });
}

export function seasonCards(
  seasons: Season[],
  t: OverviewTranslate,
): OverviewCard[] {
  return seasons.map((s) => {
    const races = s.races || [];
    // calculateSeasonStandings sorts the races in place: give it a copy.
    const leader = races.length
      ? calculateSeasonStandings({ ...s, races: [...races] })[0]
      : undefined;
    const last = races.reduce((m, r) => Math.max(m, r.timestamp || 0), 0);
    let sub = t("OV_NO_RACES_YET");
    if (leader) {
      sub = t("OV_LEADER", {
        name: leader.driver_name,
        points: leader.net_points,
      });
    } else if (races.length) {
      sub = "";
    }
    return {
      id: s.entity_id || "",
      name: s.name,
      sub,
      image: "",
      icon: "emoji_events",
      chips: [],
      stats: [
        { labelKey: "OV_STAT_RACES", value: String(races.length) },
        { labelKey: "OV_STAT_DROPS", value: String(s.drops || 0) },
      ],
      filterKeys: [],
      sortValues: { name: s.name, races: races.length, last },
    };
  });
}

/** A key that changes when anything on the track cards changes. */
export function trackSignature(tracks: TrackLike[]): string {
  return tracks
    .map(
      (tr) =>
        `${tr.entity_id}:${tr.name}:${tr.track_scale ?? ""}:${(tr.lanes || [])
          .map((l) => `${l.background_color}/${l.foreground_color}`)
          .join(",")}:${trackHardware(tr)
          .map((id) => {
            const hw = TRACK_HARDWARE.find((h) => h.id === id)!;
            return `${id}${countOf(tr[hw.field])}`;
          })
          .join(",")}`,
    )
    .join("|");
}

/** A key that changes when anything on the race format cards changes. */
export function raceSignature(
  races: any[],
  tracks: { entity_id: string; name: string }[],
): string {
  const raceKey = races
    .map((r) =>
      [
        r.entity_id,
        r.name,
        raceTrackId(r),
        r.heat_rotation_type,
        r.heat_scoring?.finish_method,
        r.heat_scoring?.finish_value,
        r.practice ? 1 : 0,
        r.fuel_options?.enabled || r.digital_fuel_options?.enabled ? 1 : 0,
        r.group_options?.enabled ? 1 : 0,
      ].join(":"),
    )
    .join("|");
  return `${raceKey}#${tracks.map((tr) => `${tr.entity_id}:${tr.name}`).join(",")}`;
}

/** A key that changes when anything on the event cards changes. */
export function eventSignature(
  events: EventLike[],
  races: { entity_id: string; name: string }[],
): string {
  const eventKey = events
    .map(
      (e) =>
        `${e.entity_id}:${e.name}:${e.auto_advance_time || 0}:${(e.races || [])
          .map(eventRaceId)
          .join(",")}`,
    )
    .join("|");
  return `${eventKey}#${races.map((r) => `${r.entity_id}:${r.name}`).join(",")}`;
}

/** A key that changes when anything on the season cards changes. */
export function seasonSignature(seasons: Season[]): string {
  return seasons
    .map(
      (s) =>
        `${s.entity_id}:${s.name}:${s.drops}:${(s.races || [])
          .map((r) => `${r.race_id}@${r.timestamp}`)
          .join(",")}`,
    )
    .join("|");
}
