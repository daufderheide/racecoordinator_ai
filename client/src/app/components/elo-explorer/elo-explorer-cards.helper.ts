import { EditorSavedItem } from "@app/components/shared/editor-saved-list/editor-saved-list.component";
import { CardNavGroup } from "@app/components/shared/editor-section-nav/editor-card-nav";
import {
  EloAuditRow,
  EloExplorerResponse,
  EloHeadToHeadRecord,
} from "@app/services/elo-explorer.service";

/** Translates a key, with optional {{params}}. */
export type EloTranslate = (
  key: string,
  params?: Record<string, string>,
) => string;

/** Formats a timestamp as a short day and month, such as "12 Dec". */
export type EloShortDate = (timestamp: number) => string;

/** The cards of the ELO Explorer, per tab; the tab bar takes the place of the section menu. */
export const ELO_EXPLORER_CARD_GROUPS: CardNavGroup[] = [
  {
    id: "elo-leaderboard-group",
    labelKey: "ELO_EXPLORER_TAB_LEADERBOARD",
    sections: [
      { id: "elo-leaderboard-card", titleKey: "ELO_EXPLORER_TAB_LEADERBOARD" },
      {
        id: "elo-leaderboard-history-card",
        titleKey: "ELO_EXPLORER_CARD_HISTORY",
      },
    ],
  },
  {
    id: "elo-driver-group",
    labelKey: "ELO_EXPLORER_TAB_DRIVER",
    sections: [
      { id: "elo-driver-rating-card", titleKey: "ELO_EXPLORER_CARD_RATING" },
      { id: "elo-driver-history-card", titleKey: "ELO_EXPLORER_CARD_HISTORY" },
      { id: "elo-driver-ledger-card", titleKey: "ELO_EXPLORER_CARD_LEDGER" },
      { id: "elo-driver-h2h-card", titleKey: "ELO_EXPLORER_CARD_H2H" },
    ],
  },
  {
    id: "elo-simulator-group",
    labelKey: "ELO_EXPLORER_TAB_SIMULATOR",
    sections: [
      { id: "elo-simulator-card", titleKey: "ELO_EXPLORER_TAB_SIMULATOR" },
    ],
  },
];

/** A whole number with its sign: "+22", "-7", "0". */
function signedWhole(val: number): string {
  const r = Math.round(val);
  return `${r > 0 ? "+" : ""}${r}`;
}

/** The left column's "Ranked Drivers" list: "#1 Robin", with the rating as the tag. */
export function rankedDriverItems(rows: EloAuditRow[]): EditorSavedItem[] {
  return [...rows]
    .sort((a, b) => a.position - b.position)
    .map((r) => ({
      id: `${r.kind}:${r.id}`,
      name: `#${r.position} ${r.name}`,
      tagKey: String(Math.round(r.rating)),
    }));
}

/** "24 ranked · 18 of 20 races counted". */
export function leaderboardSummary(
  res: EloExplorerResponse | null,
  t: EloTranslate,
): string {
  if (!res) return "";
  return t("ELO_EXPLORER_SUM_LEADERBOARD", {
    count: String(res.rankings?.length || 0),
    counted: String(res.counted_races_count || 0),
    total: String(res.total_races_count || 0),
  });
}

/** "1612 · rank 1 of 24 · peak 1620". */
export function ratingSummary(
  driver: EloAuditRow | null,
  total: number,
  t: EloTranslate,
): string {
  if (!driver) return "";
  return t("ELO_EXPLORER_SUM_RATING", {
    rating: String(Math.round(driver.rating)),
    rank: String(driver.position),
    total: String(total),
    peak: String(Math.round(driver.peak_rating)),
  });
}

/** "Robin vs Sam" while comparing, otherwise the driver's name. */
export function historySummary(
  driver: EloAuditRow | null,
  rival: EloAuditRow | null,
  t: EloTranslate,
): string {
  if (!driver) return "";
  if (!rival) return driver.name;
  return t("ELO_EXPLORER_SUM_HISTORY_VS", {
    name: driver.name,
    other: rival.name,
  });
}

/** "18 races · last +22 on 12 Dec". */
export function ledgerSummary(
  driver: EloAuditRow | null,
  t: EloTranslate,
  shortDate: EloShortDate,
): string {
  const history = driver?.history || [];
  if (history.length === 0) return t("ELO_EXPLORER_SUM_LEDGER_NONE");
  const last = history[history.length - 1];
  const params = {
    count: String(history.length),
    delta: signedWhole(last.delta),
    date: shortDate(last.timestamp),
  };
  return history.length === 1
    ? t("ELO_EXPLORER_SUM_LEDGER_ONE", params)
    : t("ELO_EXPLORER_SUM_LEDGER", params);
}

/** The rival with the best record: most wins over losses, then most wins. */
export function bestHeadToHead(
  records: EloHeadToHeadRecord[],
): EloHeadToHeadRecord | null {
  let best: EloHeadToHeadRecord | null = null;
  for (const r of records || []) {
    if (
      !best ||
      r.wins - r.losses > best.wins - best.losses ||
      (r.wins - r.losses === best.wins - best.losses && r.wins > best.wins)
    ) {
      best = r;
    }
  }
  return best;
}

/** "Best record against Robin, 6-1" (draws added only when there are any). */
export function headToHeadSummary(
  driver: EloAuditRow | null,
  t: EloTranslate,
): string {
  const best = bestHeadToHead(driver?.h2h_records || []);
  if (!best) return t("ELO_EXPLORER_SUM_H2H_NONE");
  const record =
    `${best.wins}-${best.losses}` + (best.draws > 0 ? `-${best.draws}` : "");
  return t("ELO_EXPLORER_SUM_H2H", { name: best.opponent_name, record });
}

/** "4 in the lineup", or that it is empty. */
export function simulatorSummary(lineupCount: number, t: EloTranslate): string {
  return lineupCount > 0
    ? t("ELO_EXPLORER_SUM_SIM", { count: String(lineupCount) })
    : t("ELO_EXPLORER_SUM_SIM_EMPTY");
}
