export const RACE_TIMER_LABEL_SOURCE = "raceTimer";

export const RECORD_LABEL_FIELDS = [
  {
    key: "raceRecordLapNickname",
    labelKey: "RD_RECORD_RACE_LAP",
    kind: "holder",
  },
  { key: "raceRecordLapTime", labelKey: "RD_RECORD_RACE_LAP", kind: "lap" },
  {
    key: "raceRecordScoreNickname",
    labelKey: "RD_RECORD_RACE_SCORE",
    kind: "holder",
  },
  { key: "raceRecordScore", labelKey: "RD_RECORD_RACE_SCORE", kind: "score" },
  {
    key: "currentRaceBestNickname",
    labelKey: "RD_RECORD_CURRENT_RACE_BEST",
    kind: "holder",
  },
  {
    key: "currentRaceBestTime",
    labelKey: "RD_RECORD_CURRENT_RACE_BEST",
    kind: "lap",
  },
  { key: "heatBestNickname", labelKey: "RD_RECORD_HEAT_BEST", kind: "holder" },
  { key: "heatBestTime", labelKey: "RD_RECORD_HEAT_BEST", kind: "lap" },
] as const;

export const WINDOW_CONTEXT_LABEL_FIELDS = [
  {
    key: "selectedHeatLabel",
    labelKey: "RD_LABEL_SELECTED_HEAT",
    kind: "text",
  },
  { key: "seasonDrops", labelKey: "RD_SEASON_DROPS_LABEL", kind: "text" },
  { key: "seasonRaceCount", labelKey: "RD_SEASON_RACE_COUNT", kind: "text" },
  { key: "predictionConfidence", labelKey: "RD_PRED_CONFIDENCE", kind: "text" },
  { key: "predictionModelName", labelKey: "RD_PRED_MODEL_LABEL", kind: "text" },
  { key: "predictionMse", labelKey: "RD_PRED_MSE", kind: "text" },
  { key: "predictionMae", labelKey: "RD_PRED_MAE", kind: "text" },
  { key: "predictionRmse", labelKey: "RD_PRED_RMSE", kind: "text" },
  { key: "predictionExactRate", labelKey: "RD_PRED_EXACT_RATE", kind: "text" },
  { key: "predictionTop3Rate", labelKey: "RD_PRED_TOP3_RATE", kind: "text" },
  { key: "driverResultsName", labelKey: "RD_WIN_DRIVER_RESULTS", kind: "text" },
  {
    key: "driverResultsStatsSummary",
    labelKey: "RD_LABEL_DRIVER_STATS",
    kind: "text",
  },
  { key: "eloSummaryClub", labelKey: "RD_ELO_CLUB_LABEL", kind: "text" },
  {
    key: "eloSummaryCommunity",
    labelKey: "RD_ELO_COMMUNITY_LABEL",
    kind: "text",
  },
  {
    key: "eloSummaryTopRanked",
    labelKey: "ELO_CARD_TOP_RANKED",
    kind: "text",
  },
  {
    key: "eloSummaryTopGainer",
    labelKey: "ELO_CARD_TOP_GAINER",
    kind: "text",
  },
  { key: "heatResultsTitle", labelKey: "RD_WIN_HEAT_RESULTS", kind: "text" },
  {
    key: "driverResultsBestLap",
    labelKey: "DR_STATS_BEST_LAP_OVERALL",
    kind: "text",
  },
  { key: "driverResultsLapCount", labelKey: "RD_COL_LAP", kind: "text" },
  { key: "raceStartTime", labelKey: "RD_LABEL_RACE", kind: "text" },
] as const;

export function getRecordLabelField(key: unknown) {
  return RECORD_LABEL_FIELDS.find((field) => field.key === key);
}

export function getWindowContextLabelField(key: unknown) {
  return WINDOW_CONTEXT_LABEL_FIELDS.find((field) => field.key === key);
}

export function getLabelSource(settings?: Record<string, unknown>) {
  return settings?.["labelSource"] === RACE_TIMER_LABEL_SOURCE
    ? RACE_TIMER_LABEL_SOURCE
    : (getRecordLabelField(settings?.["recordField"])?.key ??
        getWindowContextLabelField(settings?.["recordField"])?.key ??
        "");
}
