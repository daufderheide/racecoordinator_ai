import { WidgetType } from "@app/models/settings";

export const RC_AI_TOOLBOX_SUBGROUPS: {
  id: string;
  nameKey: string;
  icon: string;
  widgets: { type: WidgetType; icon: string; labelKey: string }[];
}[] = [
  {
    id: "actions",
    nameKey: "UE_TOOLBOX_SUBGROUP_ACTIONS",
    icon: "folder",
    widgets: [
      {
        type: "action-add-lap",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_ADD_LAP",
      },
      { type: "action-back", icon: "", labelKey: "UE_WIDGET_TYPE_ACTION_BACK" },
      {
        type: "action-close",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_CLOSE",
      },
      {
        type: "action-defer-heat",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_DEFER_HEAT",
      },
      {
        type: "action-export-csv",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_EXPORT_CSV",
      },
      {
        type: "action-export-pdf",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_EXPORT_PDF",
      },
      {
        type: "action-export-xls",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_EXPORT_XLS",
      },
      {
        type: "action-forward",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_FORWARD",
      },
      {
        type: "action-master-power-off",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_MASTER_POWER_OFF",
      },
      {
        type: "action-master-power-on",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_MASTER_POWER_ON",
      },
      {
        type: "action-modify-heats",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_MODIFY_HEATS",
      },
      {
        type: "action-next-heat",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_NEXT_HEAT",
      },
      {
        type: "action-open-heat-results",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_HEAT_RESULTS",
      },
      {
        type: "action-open-prediction-results",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_PREDICTION_RESULTS",
      },
      {
        type: "action-open-elo-rankings",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_ELO_RANKINGS",
      },
      {
        type: "action-open-driver-results",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_DRIVER_RESULTS",
      },
      {
        type: "action-open-elo-explorer",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_ELO_EXPLORER",
      },
      {
        type: "action-open-trajectory",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_TRAJECTORY",
      },
      {
        type: "action-refresh-elo",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_REFRESH_ELO",
      },
      {
        type: "action-refresh-predictions",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_REFRESH_PREDICTIONS",
      },
      {
        type: "action-race-again",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_RACE_AGAIN",
      },
      {
        type: "action-open-race-results",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_RACE_RESULTS",
      },
      {
        type: "action-open-season-results",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_SEASON_RESULTS",
      },
      {
        type: "action-pause",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_PAUSE",
      },
      {
        type: "action-restart-heat",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_RESTART_HEAT",
      },
      {
        type: "action-skip-heat",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_SKIP_HEAT",
      },
      {
        type: "action-skip-race",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_SKIP_RACE",
      },
      {
        type: "action-start-resume",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_ACTION_START_RESUME",
      },
    ],
  },
  {
    id: "standings-heats",
    nameKey: "UE_TOOLBOX_SUBGROUP_STANDINGS_HEATS",
    icon: "folder",
    widgets: [
      { type: "countdown", icon: "", labelKey: "UE_WIDGET_TYPE_COUNTDOWN" },
      { type: "grid", icon: "", labelKey: "UE_WIDGET_TYPE_GRID" },
      {
        type: "group-leaderboard",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_GROUP_LEADERBOARD",
      },
      { type: "heat-list", icon: "", labelKey: "UE_WIDGET_TYPE_HEAT_LIST" },
      {
        type: "heat-expanders",
        icon: "view_agenda",
        labelKey: "UE_WIDGET_TYPE_HEAT_EXPANDERS",
      },
      {
        type: "driver-stats",
        icon: "analytics",
        labelKey: "UE_WIDGET_TYPE_DRIVER_RESULTS_STATS",
      },
      {
        type: "driver-overall-standing",
        icon: "leaderboard",
        labelKey: "UE_WIDGET_TYPE_DRIVER_RESULTS_STANDING",
      },
      {
        type: "driver-heat-participations",
        icon: "view_agenda",
        labelKey: "UE_WIDGET_TYPE_DRIVER_RESULTS_HEATS",
      },
      { type: "leaderboard", icon: "", labelKey: "UE_WIDGET_TYPE_LEADERBOARD" },
      { type: "next-heat", icon: "", labelKey: "UE_WIDGET_TYPE_NEXT_HEAT" },
      { type: "on-deck", icon: "", labelKey: "UE_WIDGET_TYPE_ON_DECK" },
      { type: "records", icon: "", labelKey: "UE_WIDGET_TYPE_RECORDS" },
      {
        type: "track-records",
        icon: "emoji_events",
        labelKey: "UE_WIDGET_TYPE_TRACK_RECORDS",
      },
      {
        type: "season-leaderboard",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_SEASON_LEADERBOARD",
      },
      {
        type: "season-race-leaderboard",
        icon: "",
        labelKey: "UE_WIDGET_TYPE_SEASON_RACE_LEADERBOARD",
      },
      {
        type: "step-up-status",
        icon: "trending_up",
        labelKey: "UE_WIDGET_TYPE_STEP_UP_STATUS",
      },
    ],
  },
  {
    id: "titles-info",
    nameKey: "UE_TOOLBOX_SUBGROUP_TITLES_INFO",
    icon: "folder",
    widgets: [
      { type: "event-name", icon: "", labelKey: "UE_WIDGET_TYPE_EVENT_NAME" },
      {
        type: "driver-profile",
        icon: "account_circle",
        labelKey: "UE_WIDGET_TYPE_DRIVER_PROFILE",
      },
      { type: "flag", icon: "", labelKey: "UE_WIDGET_TYPE_FLAG" },
      { type: "heat-info", icon: "", labelKey: "UE_WIDGET_TYPE_HEAT_INFO" },
      { type: "race-name", icon: "", labelKey: "UE_WIDGET_TYPE_RACE_NAME" },
      { type: "season-name", icon: "", labelKey: "UE_WIDGET_TYPE_SEASON_NAME" },
      { type: "timer", icon: "", labelKey: "UE_WIDGET_TYPE_TIMER" },
      { type: "clock", icon: "schedule", labelKey: "UE_WIDGET_TYPE_CLOCK" },
      { type: "track-name", icon: "", labelKey: "UE_WIDGET_TYPE_TRACK_NAME" },
      { type: "label", icon: "", labelKey: "UE_WIDGET_TYPE_LABEL" },
    ],
  },
  {
    id: "media-chrome",
    nameKey: "UE_TOOLBOX_SUBGROUP_MEDIA_CHROME",
    icon: "folder",
    widgets: [
      { type: "branding", icon: "", labelKey: "UE_WIDGET_TYPE_BRANDING" },
      { type: "image", icon: "", labelKey: "UE_WIDGET_TYPE_IMAGE" },
      { type: "menu-bar", icon: "", labelKey: "UE_WIDGET_TYPE_MENU_BAR" },
      { type: "qr", icon: "", labelKey: "UE_WIDGET_TYPE_QR" },
    ],
  },
  {
    id: "graphs-analytics",
    nameKey: "UE_TOOLBOX_SUBGROUP_GRAPHS_ANALYTICS",
    icon: "folder",
    widgets: [
      {
        type: "race-line-graph",
        icon: "show_chart",
        labelKey: "UE_WIDGET_TYPE_RACE_LINE_GRAPH",
      },
      {
        type: "lap-bar-chart",
        icon: "bar_chart",
        labelKey: "UE_WIDGET_TYPE_LAP_BAR_CHART",
      },
      {
        type: "lap-history-list",
        icon: "format_list_numbered",
        labelKey: "UE_WIDGET_TYPE_LAP_HISTORY_LIST",
      },
      {
        type: "elo-history-graph",
        icon: "timeline",
        labelKey: "UE_WIDGET_TYPE_ELO_HISTORY_GRAPH",
      },
      {
        type: "heat-selector",
        icon: "tune",
        labelKey: "UE_WIDGET_TYPE_HEAT_SELECTOR",
      },
      {
        type: "elo-filter-bar",
        icon: "filter_list",
        labelKey: "UE_WIDGET_TYPE_ELO_FILTER_BAR",
      },
      {
        type: "status-banner",
        icon: "info",
        labelKey: "UE_WIDGET_TYPE_STATUS_BANNER",
      },
      {
        type: "season-race-breakdown",
        icon: "list_alt",
        labelKey: "UE_WIDGET_TYPE_SEASON_RACE_BREAKDOWN",
      },
      {
        type: "season-summary-header",
        icon: "view_headline",
        labelKey: "UE_WIDGET_TYPE_SEASON_SUMMARY_HEADER",
      },
      {
        type: "elo-matchups",
        icon: "compare_arrows",
        labelKey: "UE_WIDGET_TYPE_ELO_MATCHUPS",
      },
      {
        type: "elo-table",
        icon: "leaderboard",
        labelKey: "UE_WIDGET_TYPE_ELO_TABLE",
      },
      {
        type: "prediction-table",
        icon: "analytics",
        labelKey: "UE_WIDGET_TYPE_PREDICTION_TABLE",
      },
    ],
  },
];

export const TOOLBOX_SUBGROUP_FALLBACK_LABELS: Record<string, string> = {
  UE_TOOLBOX_SUBGROUP_ACTIONS: "Actions",
  UE_TOOLBOX_GROUP_HEAT_DATA: "Heat Data",
  UE_TOOLBOX_GROUP_LANE_COLUMNS: "Heat Data",
  UE_TOOLBOX_GROUP_OVERALL_DATA: "Overall Race Data",
  UE_TOOLBOX_SUBGROUP_MEDIA_CHROME: "Media & Graphics",
  UE_TOOLBOX_SUBGROUP_STANDINGS_HEATS: "Standings & Heats",
  UE_TOOLBOX_SUBGROUP_TITLES_INFO: "Titles & Info",
  UE_TOOLBOX_SUBGROUP_GRAPHS_ANALYTICS: "Graphs & Analytics",
  UE_COL_GROUP_ANALYSIS: "Driver Analysis & Consistency",
  UE_COL_GROUP_DRIVER_TEAM: "Driver & Team",
  UE_COL_GROUP_GAPS: "Gaps & Intervals",
  UE_COL_GROUP_LAP_TIMES: "Lap Times & Records",
  UE_COL_GROUP_LAPS_STANDINGS: "Laps & Standings",
  UE_COL_GROUP_MEDIA_CUSTOM: "QR Codes & Media",
  UE_COL_GROUP_OVERALL_ANALYSIS: "Overall Analysis & Consistency",
  UE_COL_GROUP_OVERALL_GAPS: "Overall Gaps & Intervals",
  UE_COL_GROUP_OVERALL_LAP_TIMES: "Overall Lap Times & Records",
  UE_COL_GROUP_OVERALL_PACING: "Overall Pacing",
  UE_COL_GROUP_OVERALL_STANDINGS: "Overall Standings & Laps",
  UE_COL_GROUP_PACING: "Pacing",
  UE_COL_GROUP_PREDICTIONS: "Predictions",
  UE_COL_GROUP_TELEMETRY: "Telemetry, Fuel & Speed",
};
