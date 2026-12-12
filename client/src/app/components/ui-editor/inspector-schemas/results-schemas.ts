import { InspectorSchema } from "@app/components/ui-editor/inspector-kit/inspector-schema";

import { frameFolder, layoutFolder } from "./common";

function expandWithContentSchema(
  widgetType: string,
  icon: string,
): InspectorSchema {
  return {
    widgetType,
    icon,
    folders: [
      {
        id: "content",
        groups: [
          {
            fields: [
              {
                id: "expandWithContent",
                type: "switch",
                key: "expandWithContent",
                labelKey: "UE_INSPECTOR_EXPAND_WITH_CONTENT",
                default: false,
              },
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
    ],
  };
}

export const RESULTS_SCHEMAS: Record<string, InspectorSchema> = {
  "race-line-graph": {
    widgetType: "race-line-graph",
    icon: "show_chart",
    folders: [
      {
        id: "content",
        groups: [
          {
            fields: [
              {
                id: "driverSource",
                type: "segment",
                key: "driverSource",
                labelKey: "UE_INSPECTOR_BAR_DRIVER_SOURCE",
                options: [
                  { value: "all", labelKey: "UE_INSPECTOR_ALL_DRIVERS" },
                  { value: "lane", labelKey: "UE_INSPECTOR_LANE_SOURCE" },
                ],
                searchTerms: "driver source all lane single graph",
              },
              {
                id: "targetIndex",
                type: "stepper",
                key: "targetIndex",
                labelKey: "UE_INSPECTOR_TARGET_LANE",
                min: 0,
                max: 31,
                step: 1,
                visibleWhen: (s) => s["driverSource"] === "lane",
              },
              {
                id: "heatSource",
                type: "segment",
                key: "heatSource",
                labelKey: "UE_GRID_HEAT_SOURCE",
                options: [
                  {
                    value: "selected",
                    labelKey: "UE_GRID_HEAT_SOURCE_SELECTED",
                  },
                  { value: "current", labelKey: "UE_GRID_HEAT_SOURCE_CURRENT" },
                ],
                visibleWhen: (s) => s["graphScope"] === "heat",
              },
              {
                id: "graphScope",
                type: "segment",
                key: "graphScope",
                labelKey: "UE_INSPECTOR_GRAPH_SCOPE",
                options: [
                  { value: "heat", labelKey: "UE_TOOLBOX_GROUP_HEAT_DATA" },
                  { value: "race", labelKey: "UE_TOOLBOX_GROUP_OVERALL_DATA" },
                ],
                searchTerms: "scope heat race graph timeline",
              },
              {
                id: "graphMetric",
                type: "segment",
                key: "graphMetric",
                labelKey: "UE_INSPECTOR_GRAPH_METRIC",
                options: [
                  { value: "lapTimes", labelKey: "RD_GRAPH_LAP_TIMES" },
                  { value: "rankingHistory", labelKey: "RD_GRAPH_POSITIONS" },
                ],
                searchTerms: "metric lap times ranking positions history",
              },
              {
                id: "showLegend",
                type: "switch",
                key: "showLegend",
                labelKey: "UE_INSPECTOR_GRAPH_SHOW_LEGEND",
                default: true,
              },
              {
                id: "showGridLines",
                type: "switch",
                key: "showGridLines",
                labelKey: "UE_INSPECTOR_GRAPH_SHOW_GRID",
                default: true,
              },
              {
                id: "showPoints",
                type: "switch",
                key: "showPoints",
                labelKey: "UE_INSPECTOR_GRAPH_SHOW_POINTS",
                default: true,
              },
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
    ],
  },
  "lap-bar-chart": {
    widgetType: "lap-bar-chart",
    icon: "bar_chart",
    folders: [
      {
        id: "content",
        groups: [
          {
            fields: [
              {
                id: "driverSource",
                type: "segment",
                key: "driverSource",
                labelKey: "UE_INSPECTOR_BAR_DRIVER_SOURCE",
                options: [
                  { value: "hostDriver", labelKey: "RD_WIN_DRIVER_RESULTS" },
                  { value: "lane", labelKey: "UE_INSPECTOR_LANE_SOURCE" },
                  { value: "leader", labelKey: "UE_INSPECTOR_LEADER" },
                ],
                searchTerms: "driver source host lane leader bar chart",
              },
              {
                id: "targetIndex",
                type: "stepper",
                key: "targetIndex",
                labelKey: "UE_INSPECTOR_TARGET_LANE",
                min: 0,
                max: 31,
                step: 1,
                visibleWhen: (s) => s["driverSource"] === "lane",
              },
              {
                id: "heatSource",
                type: "segment",
                key: "heatSource",
                labelKey: "UE_GRID_HEAT_SOURCE",
                options: [
                  {
                    value: "selected",
                    labelKey: "UE_GRID_HEAT_SOURCE_SELECTED",
                  },
                  { value: "current", labelKey: "UE_GRID_HEAT_SOURCE_CURRENT" },
                ],
                visibleWhen: (s) => s["graphScope"] === "heat",
              },
              {
                id: "graphScope",
                type: "segment",
                key: "graphScope",
                labelKey: "UE_INSPECTOR_GRAPH_SCOPE",
                options: [
                  { value: "heat", labelKey: "UE_TOOLBOX_GROUP_HEAT_DATA" },
                  { value: "race", labelKey: "UE_TOOLBOX_GROUP_OVERALL_DATA" },
                ],
              },
              {
                id: "showAverageLine",
                type: "switch",
                key: "showAverageLine",
                labelKey: "UE_INSPECTOR_BAR_SHOW_AVG",
                default: true,
              },
              {
                id: "showBestHighlight",
                type: "switch",
                key: "showBestHighlight",
                labelKey: "UE_INSPECTOR_BAR_SHOW_BEST",
                default: true,
              },
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
    ],
  },
  "lap-history-list": {
    widgetType: "lap-history-list",
    icon: "format_list_numbered",
    folders: [
      {
        id: "content",
        groups: [
          {
            fields: [
              {
                id: "driverSource",
                type: "segment",
                key: "driverSource",
                labelKey: "UE_INSPECTOR_BAR_DRIVER_SOURCE",
                options: [
                  { value: "hostDriver", labelKey: "RD_WIN_DRIVER_RESULTS" },
                  { value: "lane", labelKey: "UE_INSPECTOR_LANE_SOURCE" },
                ],
              },
              {
                id: "targetIndex",
                type: "stepper",
                key: "targetIndex",
                labelKey: "UE_INSPECTOR_TARGET_LANE",
                min: 0,
                max: 31,
                step: 1,
                visibleWhen: (s) => s["driverSource"] === "lane",
              },
              {
                id: "heatSource",
                type: "segment",
                key: "heatSource",
                labelKey: "UE_GRID_HEAT_SOURCE",
                options: [
                  {
                    value: "selected",
                    labelKey: "UE_GRID_HEAT_SOURCE_SELECTED",
                  },
                  { value: "current", labelKey: "UE_GRID_HEAT_SOURCE_CURRENT" },
                ],
              },
              {
                id: "showTitle",
                type: "switch",
                key: "showTitle",
                labelKey: "UE_INSPECTOR_UPCOMING_SHOW_TITLE",
                default: true,
              },
              {
                id: "showSegments",
                type: "switch",
                key: "showSegments",
                labelKey: "UE_INSPECTOR_LAP_HISTORY_SEGMENTS",
                default: true,
              },
              {
                id: "showDriverName",
                type: "switch",
                key: "showDriverName",
                labelKey: "UE_INSPECTOR_LAP_HISTORY_DRIVER",
                default: true,
              },
              {
                id: "showBestBadge",
                type: "switch",
                key: "showBestBadge",
                labelKey: "UE_INSPECTOR_LAP_HISTORY_BEST",
                default: true,
              },
              {
                id: "showDriftBadge",
                type: "switch",
                key: "showDriftBadge",
                labelKey: "UE_INSPECTOR_LAP_HISTORY_DRIFT",
                default: true,
              },
              {
                id: "expandWithContent",
                type: "switch",
                key: "expandWithContent",
                labelKey: "UE_INSPECTOR_EXPAND_WITH_CONTENT",
                default: false,
              },
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
    ],
  },
  "elo-history-graph": {
    widgetType: "elo-history-graph",
    icon: "timeline",
    folders: [frameFolder(), layoutFolder()],
  },
  "heat-selector": {
    widgetType: "heat-selector",
    icon: "tune",
    folders: [frameFolder(), layoutFolder()],
  },
  "elo-filter-bar": {
    widgetType: "elo-filter-bar",
    icon: "filter_list",
    folders: [frameFolder(), layoutFolder()],
  },
  "status-banner": {
    widgetType: "status-banner",
    icon: "info",
    folders: [
      {
        id: "content",
        groups: [
          {
            fields: [
              {
                id: "bannerSource",
                type: "segment",
                key: "bannerSource",
                labelKey: "UE_INSPECTOR_BANNER_SOURCE",
                options: [
                  {
                    value: "pastRaceReview",
                    labelKey: "RD_BANNER_PAST_RACE_OPT",
                  },
                  { value: "custom", labelKey: "UE_INSPECTOR_LABEL_TEXT" },
                ],
              },
              {
                id: "customText",
                type: "text",
                key: "customText",
                labelKey: "UE_INSPECTOR_LABEL_TEXT",
                visibleWhen: (s) => s["bannerSource"] === "custom",
              },
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
    ],
  },
  "season-race-breakdown": expandWithContentSchema(
    "season-race-breakdown",
    "list_alt",
  ),
  "season-summary-header": {
    widgetType: "season-summary-header",
    icon: "view_headline",
    folders: [frameFolder(), layoutFolder()],
  },
  "elo-matchups": expandWithContentSchema("elo-matchups", "compare_arrows"),
  "elo-table": {
    widgetType: "elo-table",
    icon: "leaderboard",
    folders: [
      {
        id: "content",
        groups: [
          {
            fields: [
              {
                id: "showPreRaceRating",
                type: "switch",
                key: "showPreRaceRating",
                labelKey: "RD_ELO_PRE_RACE",
                default: true,
              },
              {
                id: "showLiveRating",
                type: "switch",
                key: "showLiveRating",
                labelKey: "RD_ELO_RATING",
                default: true,
              },
              {
                id: "showDelta",
                type: "switch",
                key: "showDelta",
                labelKey: "RD_ELO_LIVE_DELTA",
                default: true,
              },
              {
                id: "showRaces",
                type: "switch",
                key: "showRaces",
                labelKey: "RD_COL_RACES_RUN",
                default: true,
              },
              {
                id: "showWins",
                type: "switch",
                key: "showWins",
                labelKey: "RD_ELO_WINS",
                default: true,
              },
              {
                id: "showExpectedRank",
                type: "switch",
                key: "showExpectedRank",
                labelKey: "RD_ELO_EXPECTED_RANK",
                default: true,
              },
              {
                id: "expandWithContent",
                type: "switch",
                key: "expandWithContent",
                labelKey: "UE_INSPECTOR_EXPAND_WITH_CONTENT",
                default: false,
              },
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
    ],
  },
  "prediction-table": {
    widgetType: "prediction-table",
    icon: "analytics",
    folders: [
      {
        id: "content",
        groups: [
          {
            fields: [
              {
                id: "showProjectedLaps",
                type: "switch",
                key: "showProjectedLaps",
                labelKey: "RD_COL_PROJ_LAPS",
                default: true,
              },
              {
                id: "showProjectedTime",
                type: "switch",
                key: "showProjectedTime",
                labelKey: "RD_COL_TOTAL_TIME",
                default: true,
              },
              {
                id: "showWinProb",
                type: "switch",
                key: "showWinProb",
                labelKey: "RD_COL_WIN_PROB",
                default: true,
              },
              {
                id: "showPodiumProb",
                type: "switch",
                key: "showPodiumProb",
                labelKey: "RD_PRED_PODIUM_PROB",
                default: true,
              },
              {
                id: "showActualRank",
                type: "switch",
                key: "showActualRank",
                labelKey: "RD_COL_RANK_OVERALL",
                default: true,
              },
              {
                id: "expandWithContent",
                type: "switch",
                key: "expandWithContent",
                labelKey: "UE_INSPECTOR_EXPAND_WITH_CONTENT",
                default: false,
              },
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
    ],
  },
  "track-records": {
    widgetType: "track-records",
    icon: "emoji_events",
    folders: [
      {
        id: "content",
        groups: [
          {
            fields: [
              {
                id: "showGlobalRecords",
                type: "switch",
                key: "showGlobalRecords",
                labelKey: "UE_INSPECTOR_TRACK_RECORDS_GLOBAL",
                default: true,
              },
              {
                id: "showLaneRecords",
                type: "switch",
                key: "showLaneRecords",
                labelKey: "UE_INSPECTOR_TRACK_RECORDS_LANE",
                default: true,
              },
              {
                id: "showDates",
                type: "switch",
                key: "showDates",
                labelKey: "UE_INSPECTOR_TRACK_RECORDS_DATES",
                default: true,
              },
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
    ],
  },
  "heat-expanders": expandWithContentSchema("heat-expanders", "view_agenda"),
  "driver-profile": {
    widgetType: "driver-profile",
    icon: "account_circle",
    folders: [frameFolder(), layoutFolder()],
  },
  "driver-stats": expandWithContentSchema("driver-stats", "analytics"),
  "driver-overall-standing": expandWithContentSchema(
    "driver-overall-standing",
    "leaderboard",
  ),
  "driver-heat-participations": expandWithContentSchema(
    "driver-heat-participations",
    "view_agenda",
  ),
};
