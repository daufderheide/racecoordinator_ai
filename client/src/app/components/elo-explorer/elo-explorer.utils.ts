import {
  EloAuditRow,
  EloExplorerResponse,
  EloExplorerScope,
  EloRaceLedger,
} from "@app/services/elo-explorer.service";
import { GuideStep } from "@app/services/help.service";

import type { EloRulesDraft } from "./elo-rules-modal/elo-rules-modal.component";
import type { SimulatorLineupEntry } from "./elo-simulator/elo-simulator.component";

export const ELO_EXPLORER_CONFIG_STORAGE_KEY = "rcai.eloExplorer.config";

export type ExplorerTab = "leaderboard" | "driver" | "race" | "simulator";
export type ExplorerSortColumn =
  | "position"
  | "name"
  | "rating"
  | "net_change"
  | "peak_rating"
  | "races"
  | "wins";

export interface EloExplorerSavedConfig {
  scope?: EloExplorerScope;
  demoMode?: boolean;
  selectedRaceId?: string;
  selectedSeasonId?: string;
  entryKind?: "all" | "driver" | "team";
  activeMonths?: number;
  ignoreReset?: boolean;
  searchTerm?: string;
  activeTab?: ExplorerTab;
  sortColumn?: ExplorerSortColumn;
  sortDirection?: "ascending" | "descending";
  selectedDriverKey?: string;
  compareDriverKey?: string;
  expandedDriverRaceIds?: string[];
  ledgerFilter?: "all" | "counted" | "excluded";
  selectedHistoryId?: string;
  expandedLedgerEntries?: string[];
  rulesPreviewOverride?: EloRulesDraft | null;
  simulatorLineup?: SimulatorLineupEntry[] | null;
  leaderboardGraphKeys?: string[] | null;
}

export function loadEloExplorerConfig(): EloExplorerSavedConfig {
  if (typeof localStorage === "undefined") {
    return {};
  }
  try {
    const raw = localStorage.getItem(ELO_EXPLORER_CONFIG_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as EloExplorerSavedConfig;
  } catch {
    return {};
  }
}

export function saveEloExplorerConfig(config: EloExplorerSavedConfig): void {
  if (typeof localStorage === "undefined") {
    return;
  }
  try {
    localStorage.setItem(
      ELO_EXPLORER_CONFIG_STORAGE_KEY,
      JSON.stringify(config),
    );
  } catch {
    // Ignore storage quota or serialization errors.
  }
}

export function isValidRulesDraft(val: unknown): val is EloRulesDraft {
  if (!val || typeof val !== "object" || Array.isArray(val)) {
    return false;
  }
  const d = val as Partial<EloRulesDraft>;
  return (
    typeof d.k_factor === "number" &&
    Number.isFinite(d.k_factor) &&
    typeof d.start_rating === "number" &&
    Number.isFinite(d.start_rating) &&
    typeof d.provisional_races === "number" &&
    Number.isFinite(d.provisional_races) &&
    typeof d.provisional_multiplier === "number" &&
    Number.isFinite(d.provisional_multiplier) &&
    (d.teams_mode === "team" ||
      d.teams_mode === "share" ||
      d.teams_mode === "skip") &&
    (d.groups_mode === "group" || d.groups_mode === "overall")
  );
}

export function sanitizeSimulatorLineup(
  val: unknown,
): SimulatorLineupEntry[] | null {
  if (!Array.isArray(val)) {
    return null;
  }
  return val.filter(
    (entry): entry is SimulatorLineupEntry =>
      Boolean(entry) &&
      typeof entry === "object" &&
      typeof entry.key === "string" &&
      typeof entry.kind === "string" &&
      typeof entry.id === "string" &&
      typeof entry.name === "string" &&
      (entry.rating === null ||
        (typeof entry.rating === "number" && Number.isFinite(entry.rating))) &&
      (entry.provisional === null || typeof entry.provisional === "boolean"),
  );
}

export function sortAuditRows(
  rows: EloAuditRow[],
  column: ExplorerSortColumn,
  direction: "ascending" | "descending",
  searchTerm: string,
): EloAuditRow[] {
  const q = (searchTerm || "").trim().toLowerCase();
  const filtered = q
    ? rows.filter((r) => (r.name || "").toLowerCase().includes(q))
    : [...rows];
  const dir = direction === "ascending" ? 1 : -1;
  return filtered.sort((a, b) => {
    let cmp = 0;
    switch (column) {
      case "position":
        cmp = a.position - b.position;
        break;
      case "name":
        cmp = (a.name || "").localeCompare(b.name || "");
        break;
      case "rating":
        cmp = a.rating - b.rating;
        break;
      case "net_change":
        cmp = a.net_change - b.net_change;
        break;
      case "peak_rating":
        cmp = a.peak_rating - b.peak_rating;
        break;
      case "races":
        cmp = a.races - b.races;
        break;
      case "wins":
        cmp = a.wins - b.wins;
        break;
    }
    if (cmp !== 0) return cmp * dir;
    return a.position - b.position;
  });
}

export function buildExplorerCsv(data: EloExplorerResponse): string {
  const headers = [
    "Rank",
    "Name",
    "Kind",
    "Rating",
    "Starting",
    "Net Change",
    "Peak Rating",
    "Lowest Rating",
    "Races",
    "Wins",
    "Podiums",
    "Actual Matchup Wins",
    "Expected Matchup Wins",
    "Provisional",
  ];
  const escape = (val: string | number | boolean) => {
    const str = String(val ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [headers.join(",")];
  for (const row of data.rankings || []) {
    lines.push(
      [
        row.position,
        row.name,
        row.kind,
        row.rating.toFixed(1),
        row.starting_rating.toFixed(1),
        row.net_change.toFixed(1),
        row.peak_rating.toFixed(1),
        row.lowest_rating.toFixed(1),
        row.races,
        row.wins,
        row.podiums,
        row.actual_matchup_wins.toFixed(1),
        row.expected_matchup_wins.toFixed(1),
        row.provisional ? "Yes" : "No",
      ]
        .map(escape)
        .join(","),
    );
  }
  return lines.join("\n");
}

export function getLedgerStatusKey(status: EloRaceLedger["status"]): string {
  switch (status) {
    case "COUNTED":
      return "ELO_LEDGER_STATUS_COUNTED";
    case "EXCLUDED_BY_SETTING":
      return "ELO_LEDGER_STATUS_EXCLUDED";
    case "PRACTICE_EXCLUDED":
      return "ELO_LEDGER_STATUS_PRACTICE";
    case "BEFORE_RESET":
      return "ELO_LEDGER_STATUS_BEFORE_RESET";
    case "TOO_FEW_ENTRIES":
      return "ELO_LEDGER_STATUS_TOO_FEW";
    case "DUPLICATE_FINGERPRINT":
      return "ELO_LEDGER_STATUS_DUPLICATE";
  }
}

export function downloadJsonBundle(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function getEloExplorerHelpSteps(
  switchTab: (tab: ExplorerTab) => void,
): GuideStep[] {
  return [
    {
      selector: "#elo-scope-bar",
      title: "ELO_EXPLORER_HELP_SCOPE_TITLE",
      content: "ELO_EXPLORER_HELP_SCOPE_CONTENT",
      position: "bottom",
    },
    {
      selector: "#elo-tabs-bar",
      title: "ELO_EXPLORER_HELP_TABS_TITLE",
      content: "ELO_EXPLORER_HELP_TABS_CONTENT",
      position: "bottom",
      onEnter: () => switchTab("leaderboard"),
    },
    {
      selector: "#reset-btn",
      title: "ELO_EXPLORER_HELP_RESET_TITLE",
      content: "ELO_EXPLORER_HELP_RESET_CONTENT",
      position: "left",
    },
    {
      selector: "#elo-rules-trigger-btn",
      title: "ELO_EXPLORER_HELP_RULES_TITLE",
      content: "ELO_EXPLORER_HELP_RULES_CONTENT",
      position: "left",
    },
    {
      selector: "#elo-sync-trigger-btn",
      title: "ELO_EXPLORER_HELP_SYNC_TITLE",
      content: "ELO_EXPLORER_HELP_SYNC_CONTENT",
      position: "left",
    },
  ];
}
