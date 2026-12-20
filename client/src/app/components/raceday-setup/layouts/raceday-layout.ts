import {
  getItemRaceId,
  hasWarmup,
  isHandsFree,
} from "@app/components/raceday-setup/raceday-setup-formatting.helper";
import {
  filterParticipants,
  Participant,
} from "@app/components/raceday-setup/raceday-setup-participant.helper";
import { getParticipantLabels } from "@app/components/raceday-setup/raceday-setup-participant.helper";
import { Driver } from "@app/models/driver";
import { DriverLabel } from "@app/models/driver-label";
import { Event as RaceEvent } from "@app/models/event";
import { Lane } from "@app/models/lane";
import { Race } from "@app/models/race";
import { Season, SeasonStandingItem } from "@app/models/season";
import { Track } from "@app/models/track";
import { LiveDriverRating } from "@app/services/elo-rankings.service";
import { PredictionSnapshot } from "@app/services/race-prediction.service";
import { TranslationService } from "@app/services/translation.service";

/** Lane colours when a track has none set (neon, in the RC AI style). */
const FALLBACK_LANE_COLORS = [
  "#ff3b5c",
  "#e2e8f0",
  "#38bdf8",
  "#facc15",
  "#4ade80",
  "#fb923c",
  "#c084fc",
  "#94a3b8",
];

/**
 * What the layouts need from the Race Day page. It is the page itself; the
 * layouts call its methods so every layout behaves exactly the same.
 */
export interface RacedayLayoutHost {
  selectedParticipants: Participant[];
  unselectedParticipants: Participant[];
  races: Race[];
  quickStartRaces: Race[];
  selectedRace?: Race;
  seasons: Season[];
  selectedSeason?: Season;
  seasonStandings: SeasonStandingItem[];
  eloRankings: LiveDriverRating[] | null;
  /** First heat and lane by seed (1 = top of the list), once known. */
  firstHeats?: Record<number, { heat: number; lane: number }>;
  /** Total number of heats from the server for the current lineup and race. */
  heatCount?: number;
  preRacePrediction?: PredictionSnapshot | null;
  preRacePredictionLoading?: boolean;
  setPreRaceProjectionsActive?(active: boolean): void;
  refreshPreRaceProjections?(): void;
  tracks: Track[];
  isRaceRunning: boolean;
  isEventMode: boolean;
  events?: RaceEvent[];
  selectedEvent?: RaceEvent;
  selectEvent?(event: RaceEvent): void;
  getRaceName?(raceId: string): string;
  getEventDriverLimitWarning?(): string | null;
  editParticipant?(p?: Participant | null): void;
  removeAllParticipants?(): void;
  randomizeParticipants?(): void;
  addAllParticipants?(): void;
  sortByRanking?(): void;
  openRacingRosterDialog?(): void;
  allDrivers?: Driver[];
  driverLabels?: DriverLabel[];
  selectedAvailableLabelIds?: string[];
  availableLabelMatchMode?: "any" | "all";
  onAvailableLabelFilterChange?(ids: string[] | string): void;
  toggleAvailableLabelMatchMode?(): void;
  toggleParticipantSelection(
    p: Participant,
    isSelected: boolean,
    keepFocusOn?: HTMLInputElement,
  ): void;
  getParticipantAvatarUrl(p: Participant): string;
  getLocalizedName(p: Participant): string;
  getLocalizedNickname(p: Participant): string;
  getParticipantLabels?(p: Participant): DriverLabel[];
  carSummary(p: Participant): string;
  openCarPick(p: Participant, event?: Event): void;
  selectRace(race: Race): void;
  selectSeason(season?: Season): void;
  startRace(isDemo: boolean): void;
  joinRace(): void;
  promptEndRace(): void;
  editSelectedRace(): void;
  editSelectedSeason(): void;
  openEloExplorer(): void;
  getTrackName(race: any): string;
  getHeatRotationTypeDisplay(type: string | undefined): string;
  getHeatRankingDisplay(race: any): string;
  getFinishValueDisplay(race: any): string;
  isPracticeRace(race: any): boolean;
  saveSettings(): void;
  showCarPick(): boolean;
  moveParticipant(from: number, to: number): void;
  swapParticipants(a: number, b: number): void;
}

/** Drivers matching a search, by name or nickname. */
export function matchesSearch(
  host: RacedayLayoutHost,
  p: Participant,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return `${host.getLocalizedName(p)} ${host.getLocalizedNickname(p)}`
    .toLowerCase()
    .includes(q);
}

/**
 * The drivers that can still be added: those not racing, matching the
 * search and the label filter (the same label filter Classic uses).
 */
export function poolOf(
  host: RacedayLayoutHost,
  search: string,
  t: TranslationService,
): Participant[] {
  const list = host.unselectedParticipants.filter((p) =>
    matchesSearch(host, p, search),
  );
  const labels = host.selectedAvailableLabelIds ?? [];
  if (labels.length === 0 || !host.allDrivers) return list;
  return filterParticipants(
    list,
    labels,
    host.availableLabelMatchMode ?? "any",
    "",
    host.allDrivers,
    t,
  );
}

/** A participant's id for tracking in lists. */
export function idOf(p: Participant): string {
  return (p as any)?.entity_id ?? (p as any)?.objectId ?? "";
}

type TrackHost = Pick<RacedayLayoutHost, "tracks" | "selectedRace"> &
  Partial<Pick<RacedayLayoutHost, "selectedEvent" | "races">>;

/**
 * The race that sets the track: the selected race, or with an event picked,
 * the event's first race.
 */
export function activeRace(host: TrackHost): Race | undefined {
  if (host.selectedRace) return host.selectedRace;
  const id = getItemRaceId(host.selectedEvent?.races?.[0]);
  return id ? host.races?.find((r) => r.entity_id === id) : undefined;
}

/** The selected race's (or event's first race's) track, if any. */
export function trackOf(host: TrackHost): Track | undefined {
  const id = (activeRace(host) as any)?.track_entity_id;
  return host.tracks.find((t) => t.entity_id === id);
}

/** How many lanes the selected race's track has (4 when unknown). */
export function laneCount(host: TrackHost): number {
  return trackOf(host)?.lanes?.length || 4;
}

/** A lane's colour: the track's own colour, else a neon one. */
export function laneColor(host: RacedayLayoutHost, index: number): string {
  const lane: Lane | undefined = trackOf(host)?.lanes?.[index];
  const c = lane?.background_color;
  if (c && c !== "#000000" && c.toLowerCase() !== "transparent") return c;
  return FALLBACK_LANE_COLORS[index % FALLBACK_LANE_COLORS.length];
}

/** The race pictures, by the format's place in the list. */
/** One picture per kind of race, so the cards show what each race is. */
export type RaceKind = "practice" | "fuel" | "time" | "laps";

export function raceKind(race: any): RaceKind {
  if (race?.practice) return "practice";
  if (race?.fuel_options?.enabled || race?.digital_fuel_options?.enabled) {
    return "fuel";
  }
  const method = String(race?.heat_scoring?.finish_method || "");
  return /time/i.test(method) ? "time" : "laps";
}

export function raceKindImage(race: any): string {
  return `assets/images/race-kinds/race-${raceKind(race)}.svg`;
}

/** The formats the picker shows: recent ones first, then the rest. */
export function raceChoices(host: RacedayLayoutHost, max = 99): Race[] {
  const seen = new Set<string>();
  const out: Race[] = [];
  for (const r of [...(host.quickStartRaces || []), ...(host.races || [])]) {
    if (!r?.entity_id || seen.has(r.entity_id)) continue;
    seen.add(r.entity_id);
    out.push(r);
  }
  return out.slice(0, max);
}

export interface RaceFact {
  icon: string;
  text: string;
}

/** "What happens" in plain words, from the selected race's settings. */
export function raceFacts(
  host: RacedayLayoutHost,
  t: TranslationService,
): RaceFact[] {
  if (host.isEventMode && host.selectedEvent) {
    return eventFacts(host, t);
  }
  const race: any = host.selectedRace;
  if (!race) return [];
  const facts: RaceFact[] = [];
  const lanes = laneCount(host);
  const drivers = host.selectedParticipants.length;
  if (drivers > 0) {
    const heats = host.heatCount ?? 0;
    facts.push({
      icon: "groups",
      text:
        heats > 0
          ? t.translate("RDL_FACT_MORE_DRIVERS", { drivers, lanes, heats })
          : t.translate("RDL_FACT_DRIVERS", { drivers, lanes }),
    });
  }
  const rotation = host.getHeatRotationTypeDisplay(race.heat_rotation_type);
  if (rotation) {
    facts.push({
      icon: "sync",
      text: t.translate("RDL_FACT_ROTATION", { rotation }),
    });
  }
  const method = String(race.heat_scoring?.finish_method || "");
  const value = host.getFinishValueDisplay(race);
  if (/lap/i.test(method)) {
    facts.push({
      icon: "flag",
      text: t.translate("RDL_FACT_FINISH_LAPS", { value }),
    });
  } else if (/time/i.test(method)) {
    facts.push({
      icon: "timer",
      text: t.translate("RDL_FACT_FINISH_TIME", { value }),
    });
  }
  if (host.isPracticeRace(race)) {
    facts.push({ icon: "school", text: t.translate("RDL_FACT_PRACTICE") });
  } else {
    const ranking = host.getHeatRankingDisplay(race);
    if (ranking) {
      facts.push({
        icon: "leaderboard",
        text: t.translate("RDL_FACT_RANKING", { ranking }),
      });
    }
  }
  facts.push({
    icon: "local_gas_station",
    text: t.translate(
      race.fuel_options?.enabled || race.digital_fuel_options?.enabled
        ? "RDL_FACT_FUEL"
        : "RDL_FACT_FUEL_OFF",
    ),
  });
  facts.push({
    icon: "back_hand",
    text: t.translate(
      isHandsFree(race) ? "RDL_FACT_HANDS_FREE_ON" : "RDL_FACT_HANDS_FREE_OFF",
    ),
  });
  facts.push({
    icon: "schedule",
    text: t.translate(
      hasWarmup(race) ? "RDL_FACT_WARMUP_ON" : "RDL_FACT_WARMUP_OFF",
    ),
  });
  facts.push(seasonFact(host, t));
  return facts;
}

function seasonFact(host: RacedayLayoutHost, t: TranslationService): RaceFact {
  const season = host.selectedSeason;
  if (!season) {
    return {
      icon: "emoji_events",
      text: t.translate("RDL_FACT_SEASON_OFF"),
    };
  }
  const races = season.races?.length ?? 0;
  const drops = season.drops ?? 0;
  return {
    icon: "emoji_events",
    text:
      drops > 0
        ? t.translate("RDL_FACT_SEASON_WITH_DROPS", {
            name: season.name,
            races,
            drops,
          })
        : t.translate("RDL_FACT_SEASON", { name: season.name, races }),
  };
}

/** "What happens" for an event: its races in order, then the track. */
function eventFacts(
  host: RacedayLayoutHost,
  t: TranslationService,
): RaceFact[] {
  const ev = host.selectedEvent!;
  const items = ev.races || [];
  const facts: RaceFact[] = [
    {
      icon: "event",
      text: t.translate("RDL_FACT_EVENT", {
        name: ev.name,
        count: items.length,
      }),
    },
  ];
  items.forEach((item: any, i: number) => {
    const id = getItemRaceId(item);
    const name = host.getRaceName?.(id) || id;
    facts.push({
      icon: "flag",
      text: t.translate("RDL_FACT_EVENT_RACE", { n: i + 1, name }),
    });
  });
  if ((ev.auto_advance_time || 0) > 0) {
    facts.push({
      icon: "fast_forward",
      text: t.translate("RDL_FACT_AUTO_ADVANCE", {
        seconds: ev.auto_advance_time,
      }),
    });
  }
  const race = activeRace(host);
  if (race) {
    facts.push({
      icon: "route",
      text: t.translate("RDL_FACT_TRACK", {
        track: host.getTrackName(race),
        lanes: laneCount(host),
      }),
    });
  }
  facts.push(seasonFact(host, t));
  return facts;
}

/** Why Start is greyed out, or "" when it can start. */
export function startBlocker(
  host: RacedayLayoutHost,
  t: TranslationService,
): string {
  if (host.selectedParticipants.length === 0) {
    return t.translate("RDL_WHY_NO_DRIVERS");
  }
  if (host.isEventMode && !(host.selectedEvent?.races?.length ?? 0)) {
    return t.translate("RDL_EVENT_NO_RACES");
  }
  if (!host.isEventMode && !host.selectedRace) {
    return t.translate("RDL_PICK_A_RACE");
  }
  if (
    !host.isEventMode &&
    (host.selectedRace as any)?.compatibility?.can_run === false
  ) {
    return t.translate("RD_MSG_CANNOT_RUN_INCOMPATIBLE");
  }
  return "";
}

/** A driver's live ELO rating and place, if they have one. */
export function eloOf(
  host: RacedayLayoutHost,
  p: Participant,
): { rating: number; position: number } | null {
  const id = (p as any)?.entity_id;
  const row = host.eloRankings?.find((r) => r.id === id);
  return row
    ? { rating: Math.round(row.live_rating), position: row.live_position }
    : null;
}

/** A participant's resolved driver labels (matching Classic). */
export function labelsOf(
  host: RacedayLayoutHost,
  p: Participant,
): DriverLabel[] {
  if (host.getParticipantLabels) return host.getParticipantLabels(p);
  return getParticipantLabels(
    p,
    host.allDrivers ?? [],
    host.driverLabels ?? [],
  );
}

/** A plain person icon, for drivers and teams without a picture. */
export const FALLBACK_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#94a3b8" d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
  );

/** A participant's picture, or the person icon when there is none. */
export function avatarOf(host: RacedayLayoutHost, p: Participant): string {
  return host.getParticipantAvatarUrl(p) || FALLBACK_AVATAR;
}

/** Shows the person icon instead of a picture that fails to load. */
export function onAvatarError(event: Event): void {
  const img = event.target as HTMLImageElement | null;
  if (img && img.src !== FALLBACK_AVATAR) img.src = FALLBACK_AVATAR;
}
