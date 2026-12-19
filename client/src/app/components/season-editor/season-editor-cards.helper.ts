import {
  CardNavGroup,
  EditorCardNav,
} from "@app/components/shared/editor-section-nav/editor-card-nav";
import {
  buildEditorNavOptions,
  EditorOptionDef,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import {
  Season,
  SeasonRaceRecord,
  SeasonStandingItem,
} from "@app/models/season";
import { TranslationService } from "@app/services/translation.service";

export const SEASON_SETTINGS_CARD = "season-settings-card";
export const SEASON_STANDINGS_CARD = "season-standings-card";
export const SEASON_RACES_CARD = "season-races-card";

/** The section menu of the Season Editor: one band, Season, with three cards. */
export const SEASON_CARD_NAV_GROUPS: CardNavGroup[] = [
  {
    id: "season",
    labelKey: "SE_GROUP_SEASON",
    sections: [
      { id: SEASON_SETTINGS_CARD, titleKey: "SE_CARD_SETTINGS" },
      { id: SEASON_STANDINGS_CARD, titleKey: "SE_CARD_STANDINGS" },
      { id: SEASON_RACES_CARD, titleKey: "SM_RACES" },
    ],
  },
];

const SEASON_OPTION_DEFS: EditorOptionDef[] = [
  {
    id: "season-drops",
    sectionId: SEASON_SETTINGS_CARD,
    labelKey: "SE_LABEL_DROPS",
    hintKey: "SE_CARD_SETTINGS",
  },
  {
    id: "btn-add-race",
    sectionId: SEASON_STANDINGS_CARD,
    labelKey: "SE_BTN_ADD_RACE",
    hintKey: "SE_CARD_STANDINGS",
  },
  {
    id: "season-editor-standings",
    sectionId: SEASON_STANDINGS_CARD,
    labelKey: "SE_CARD_STANDINGS",
    hintKey: "SE_CARD_STANDINGS",
    keywordKeys: ["SM_DRIVER", "SM_NET_POINTS", "SM_ELO_RATING"],
  },
  {
    id: "season-editor-breakdown",
    sectionId: SEASON_RACES_CARD,
    labelKey: "SM_RACES",
    hintKey: "SM_RACES",
  },
];

/** Searchable options across the Season Editor's cards. */
export function seasonNavOptions(t: TranslationService): EditorNavOption[] {
  return buildEditorNavOptions(SEASON_OPTION_DEFS, t);
}

/** The Season Editor's section menu and which of its cards are open. */
export function createSeasonCardNav(t: TranslationService): EditorCardNav {
  return new EditorCardNav({
    groups: SEASON_CARD_NAV_GROUPS,
    container: ".season-sections-wrapper",
    storageKey: "season_editor_cards",
    translation: t,
    options: () => seasonNavOptions(t),
  });
}

/** "Every race counts", "Drop each driver's worst race" or "Drop each driver's 2 worst races". */
export function seasonSettingsSummary(
  t: TranslationService,
  season: Season,
): string {
  const drops = Math.max(0, Math.floor(Number(season?.drops) || 0));
  if (drops === 0) return t.translate("SE_SUMMARY_NO_DROPS");
  if (drops === 1) return t.translate("SE_SUMMARY_DROP_ONE");
  return t.translate("SE_SUMMARY_DROPS", { count: drops });
}

/** "12 drivers · leader Jamie, 86 points" or "No races run yet". */
export function seasonStandingsSummary(
  t: TranslationService,
  standings: SeasonStandingItem[],
): string {
  const leader = standings[0];
  if (!leader) return t.translate("SE_SUMMARY_NO_RACES");
  const points = Math.round((Number(leader.net_points) || 0) * 100) / 100;
  const key =
    standings.length === 1
      ? "SE_SUMMARY_STANDINGS_ONE"
      : "SE_SUMMARY_STANDINGS";
  return t.translate(key, {
    count: standings.length,
    leader: leader.driver_name,
    points,
  });
}

/** "6 races run · 1 demo race" (the demo part only when there are demo races). */
export function seasonRacesSummary(
  t: TranslationService,
  season: Season,
): string {
  const races = season?.races ?? [];
  if (races.length === 0) return t.translate("SE_SUMMARY_NO_RACES");
  const run = t.translate(
    races.length === 1 ? "SE_SUMMARY_RACE_ONE" : "SE_SUMMARY_RACES",
    { count: races.length },
  );
  const demos = races.filter((r) => Boolean(r.is_demo)).length;
  if (demos === 0) return run;
  const demo = t.translate(
    demos === 1 ? "SE_SUMMARY_DEMO_ONE" : "SE_SUMMARY_DEMOS",
    { count: demos },
  );
  return `${run} · ${demo}`;
}

/** The key a race row of the Races card is remembered open under. */
export function raceExpanderKey(race: SeasonRaceRecord, idx: number): string {
  return `${race.race_id || "race"}_${race.timestamp || ""}_${idx}`;
}

/** Opens a race row of the Races card, or closes it when open. */
export function toggleRaceRow(
  open: Set<string>,
  raceOrId: SeasonRaceRecord | string,
  idx?: number,
): void {
  const key =
    typeof raceOrId === "string"
      ? raceOrId
      : raceExpanderKey(raceOrId, idx ?? 0);
  if (open.has(key)) {
    open.delete(key);
  } else {
    open.add(key);
  }
}

/** Whether a race row of the Races card is open (by its key, or by its race id). */
export function isRaceRowOpen(
  open: Set<string>,
  raceOrId: SeasonRaceRecord | string,
  idx?: number,
): boolean {
  if (typeof raceOrId === "string") return open.has(raceOrId);
  return (
    open.has(raceExpanderKey(raceOrId, idx ?? 0)) ||
    (Boolean(raceOrId.race_id) && open.has(raceOrId.race_id))
  );
}
