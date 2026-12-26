import { AnchorPoint } from "@app/components/raceday/column_definition";
import { IDemoConfig } from "@app/proto/antigravity";
import {
  TimerDisplayFormat,
  TimerSubsecondMode,
} from "@app/utils/timer-format.utils";

import { CarChoice } from "./car-choice";
import {
  DEFAULT_FUEL_LAYOUT,
  DEFAULT_LAYOUT,
  DEFAULT_PRACTICE_LAYOUT,
  LEGACY_DEFAULT_LAYOUT,
  LEGACY_DEFAULT_PRACTICE_LAYOUT,
} from "./default-layouts";

export enum ColumnVisibility {
  Always = "Always",
  FuelRaceOnly = "FuelRaceOnly",
  NonFuelRaceOnly = "NonFuelRaceOnly",
}

export type WidgetType =
  | "menu-bar"
  | "race-name"
  | "event-name"
  | "season-name"
  | "heat-info"
  | "heat-expanders"
  | "track-name"
  | "branding"
  | "qr"
  | "flag"
  | "timer"
  | "clock"
  | "countdown"
  | "records"
  | "track-records"
  | "driver-profile"
  | "driver-stats"
  | "driver-overall-standing"
  | "driver-heat-participations"
  | "leaderboard"
  | "group-leaderboard"
  | "season-leaderboard"
  | "season-race-leaderboard"
  | "lane-view"
  | "lane-column"
  | "average-score"
  | "drift-indicator"
  | "min-lap-time-indicator"
  | "false-start-indicator"
  | "last-lap-time-indicator"
  | "overall-last-lap-time-indicator"
  | "step-up-status"
  | "on-deck"
  | "next-heat"
  | "heat-list"
  | "image"
  | "label"
  | "grid"
  | "action-start-resume"
  | "action-pause"
  | "action-next-heat"
  | "action-restart-heat"
  | "action-defer-heat"
  | "action-skip-heat"
  | "action-skip-race"
  | "action-race-again"
  | "action-add-lap"
  | "action-modify-heats"
  | "action-export-pdf"
  | "action-export-csv"
  | "action-export-xls"
  | "action-open-heat-results"
  | "action-open-race-results"
  | "action-open-season-results"
  | "action-open-prediction-results"
  | "action-open-elo-rankings"
  | "action-open-driver-results"
  | "action-open-elo-explorer"
  | "action-open-trajectory"
  | "action-refresh-elo"
  | "action-refresh-predictions"
  | "action-master-power-on"
  | "action-master-power-off"
  | "action-back"
  | "action-forward"
  | "action-close"
  | "progress-gauge"
  | "race-line-graph"
  | "lap-bar-chart"
  | "lap-history-list"
  | "elo-history-graph"
  | "heat-selector"
  | "elo-filter-bar"
  | "status-banner"
  | "season-race-breakdown"
  | "season-summary-header"
  | "elo-matchups"
  | "elo-table"
  | "prediction-table"
  | `custom:${string}`
  | (string & {});

export type HighlightLapStyle =
  | "none"
  | "classic"
  | "full-glow"
  | "glow-border"
  | "tint-wash"
  | "shimmer"
  | "scale-pulse"
  | "adaptive-dip";

export interface AbsoluteWidgetNode {
  id: string; // Unique ID so we can uniquely identify widgets on the page
  widgetType: WidgetType;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  fontFamily?: string;
  scaleMode?: "auto" | "fixed" | "";
  fontSize?: number;
  minFontSize?: number;
  maxFontSize?: number;
  textScaleFactor?: number;
  textColor?: string;
  backgroundColor?: string;
  customSettings?: Record<string, any>;
}

export type BuiltinWindowAction =
  | "HEAT_RESULTS"
  | "RACE_RESULTS"
  | "SEASON_RESULTS"
  | "PREDICTION_RESULTS"
  | "ELO_RANKINGS"
  | "DRIVERS_STATION"
  | "DRIVERS_VIEW";

export const BUILTIN_WINDOW_ACTIONS: readonly BuiltinWindowAction[] = [
  "HEAT_RESULTS",
  "RACE_RESULTS",
  "SEASON_RESULTS",
  "PREDICTION_RESULTS",
  "ELO_RANKINGS",
  "DRIVERS_STATION",
  "DRIVERS_VIEW",
];

export interface WindowsMenuItemConfig {
  id: string;
  kind: "builtin" | "layout" | "separator";
  action?: BuiltinWindowAction;
  layoutId?: string;
  label?: string;
  visible?: boolean;
}

export const DEFAULT_WINDOWS_MENU_ITEMS: WindowsMenuItemConfig[] = [
  {
    id: "builtin_heat_results",
    kind: "builtin",
    action: "HEAT_RESULTS",
    visible: true,
  },
  {
    id: "builtin_race_results",
    kind: "builtin",
    action: "RACE_RESULTS",
    visible: true,
  },
  {
    id: "builtin_season_results",
    kind: "builtin",
    action: "SEASON_RESULTS",
    visible: true,
  },
  {
    id: "separator_1",
    kind: "separator",
    visible: true,
  },
  {
    id: "builtin_prediction_results",
    kind: "builtin",
    action: "PREDICTION_RESULTS",
    visible: true,
  },
  {
    id: "builtin_elo_rankings",
    kind: "builtin",
    action: "ELO_RANKINGS",
    visible: true,
  },
  {
    id: "separator_2",
    kind: "separator",
    visible: true,
  },
  {
    id: "builtin_drivers_station",
    kind: "builtin",
    action: "DRIVERS_STATION",
    visible: true,
  },
  {
    id: "builtin_drivers_view",
    kind: "builtin",
    action: "DRIVERS_VIEW",
    visible: true,
  },
];

export type LastLapComparisonType =
  | "previous_lap"
  | "personal_avg"
  | "personal_median"
  | "personal_best"
  | "heat_leader_last"
  | "heat_leader_avg"
  | "heat_leader_median"
  | "heat_leader_best"
  | "overall_personal_avg"
  | "overall_personal_median"
  | "overall_personal_best"
  | "overall_leader_last"
  | "overall_leader_avg"
  | "overall_leader_median"
  | "overall_leader_best"
  | "lane_record"
  | "best_race_lap"
  | "overall_record"
  | "custom";

export type LastLapArrowDirection = "up_better" | "down_better";

export interface InsetConfig {
  columnKey?: string;
  gapTarget?: "leader" | "position";
  gapMode?: "always_time" | "laps_and_time" | "always_laps";
  lastLapComparison?: LastLapComparisonType;
  lastLapCustomTime?: number;
  lastLapArrowDirection?: LastLapArrowDirection;
  showPartialHeats?: boolean;
  timeDecimalPlaces?: number;
  lapDecimalPlaces?: number;
  decimalPlaces?: number;
  displayMode?: "text" | "image" | string;
  driftText?: string;
  minLapTimeText?: string;
  falseStartText?: string;
  imageUrl?: string;
  timeDisplayFormat?: TimerDisplayFormat;
  timeSubsecondMode?: TimerSubsecondMode;
  timeSubsecondThreshold?: number;
  timeSubsecondDecimals?: number;
  fontFamily?: string;
  fontSize?: number;
  textColor?: string;
  heatsDisplayMode?: "raced" | "remaining";
  horizontalAlignment?: "left" | "center" | "right";
  horizontalOffset?: number;
  verticalAlignment?: "top" | "center" | "bottom";
  verticalOffset?: number;
  fontWeight?: "" | "normal" | "bold";
  fontStyle?: "" | "normal" | "italic";
  letterSpacing?: number;
  textTransform?: "" | "none" | "uppercase";
  valueAlignment?: "left" | "center" | "right" | "start" | "end";
}

export interface ProgressGaugeWidgetSettings {
  gaugeType?: "heat-progress" | "fuel";
  gaugeStyle?: "thermometer" | "bar";
  orientation?: "vertical" | "horizontal";
  bindingMode?: "hostLane" | "lane" | "hostDriver";
  targetIndex?: number;
  showLabel?: boolean;
  fillColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  borderWidth?: number;
  borderRadius?: number;
}

export interface LaneColumnWidgetSettings {
  columnKey: string;
  trackCallScope?: "total" | "driver";
  gapTarget?: "leader" | "position";
  gapMode?: "always_time" | "laps_and_time" | "always_laps";
  lastLapComparison?: LastLapComparisonType;
  lastLapCustomTime?: number;
  lastLapArrowDirection?: LastLapArrowDirection;
  showPartialHeats?: boolean;
  displayMode?: "text" | "image" | string;
  driftText?: string;
  minLapTimeText?: string;
  falseStartText?: string;
  imageUrl?: string;
  bindingMode:
    | "lane"
    | "position"
    | "overallPosition"
    | "seed"
    | "hostLane"
    | "hostDriver";
  targetIndex: number;
  layoutOrientation: "vertical" | "horizontal";
  showHeader: boolean;
  gridType?: "heat" | "overall";
  heatSource?: "current" | "selected";
  rowClickAction?: "none" | "driver-results";
  expandToMatchLaneCount?: boolean;
  expandWithContent?: boolean;
  emptyRowsMode?: "remove" | "empty" | "blank";
  gridId?: string;
  gridDirection?: "vertical" | "horizontal";
  gridLane?: number;
  gridTotalLanes?: number;
  startRowOffset?: number;
  gridMasterId?: string;
  cellLayout?: "columns" | "template";
  collapsibleRows?: boolean;
  collapsedRowHeight?: number;
  rowGap?: number;
  headerPlacement?: "top" | "left" | "individual" | "none";
  headerHeight?: number;
  headerWidth?: number;
  isHeaderWidget?: boolean;
  linkColumns?: boolean;
  sortByBindingMode?: boolean;
  highlightRowOnLap?: boolean;
  highlightLapStyle?: HighlightLapStyle;
  customLabel: string;
  headerFontFamily: string;
  /** False draws the header text in a regular weight (#1284); bold otherwise. */
  headerFontBold?: boolean;
  headerFontItalic?: boolean;
  headerLetterSpacing?: number;
  headerTextTransform?: "" | "none" | "uppercase";
  headerFontSize: number;
  headerTextColor: string;
  headerAlignment: "start" | "center" | "end";
  headerHorizontalOffset?: number;
  headerVerticalAlignment?: "" | "top" | "center" | "bottom";
  headerVerticalOffset?: number;
  headerBackgroundColor?: string;
  headerBackgroundOpacity?: number;
  headerBorderBottomColor?: string;
  headerBorderBottomWidth?: number;
  podiumBadge?: boolean;
  avatarRing?: boolean;
  showTeamNameOnly?: boolean;
  valueFontFamily: string;
  /** False draws the value text in a regular weight (#1284); bold otherwise. */
  valueFontBold?: boolean;
  valueFontItalic?: boolean;
  valueLetterSpacing?: number;
  valueTextTransform?: "" | "none" | "uppercase";
  valueFontSize: number;
  minFontSize?: number;
  maxFontSize?: number;
  valueTextColor: string;
  valueAlignment: "start" | "center" | "end";
  valueHorizontalOffset?: number;
  valueVerticalAlignment?: "" | "top" | "center" | "bottom";
  valueVerticalOffset?: number;
  timeDecimalPlaces: number;
  lapDecimalPlaces: number;
  lastLapsCount?: number;
  columnDecimals?: Record<string, number>;
  timeDisplayFormat?: TimerDisplayFormat;
  timeSubsecondMode?: TimerSubsecondMode;
  timeSubsecondThreshold?: number;
  timeSubsecondDecimals?: number;
  heatsDisplayMode?: "raced" | "remaining";
  useLaneColors: boolean;
  insets?: Record<string, string>;
  insetsConfig?: Record<string, InsetConfig>;
  insetFontFamily?: string;
  insetFontSize?: number;
  insetTextColor?: string;
  insetFontWeight?: "" | "normal" | "bold";
  insetFontStyle?: "" | "normal" | "italic";
  insetLetterSpacing?: number;
  insetTextTransform?: "" | "none" | "uppercase";
  insetHorizontalOffset?: number;
  insetVerticalOffset?: number;
  insetTimeDecimalPlaces?: number;
  insetLapDecimalPlaces?: number;
  backgroundColor: string;
  backgroundOpacity?: number;
  textColor: string;
  showBorder: boolean;
  borderColor: string;
  borderStyle?: "solid" | "dashed" | "dotted" | "double";
  borderWidth: number;
  borderRadius: number;
  lastLapsShowBorder?: boolean;
  lastLapsBorderMode?: "separator" | "box";
  lastLapsBorderStyle?: "solid" | "dashed" | "dotted" | "double";
  lastLapsBorderColor?: string;
  lastLapsBorderWidth?: number;
  lastLapsBorderRadius?: number;
  lastLapsBorderMargin?: number;
  lastLapsBestLapHighlight?: boolean;
  lastLapsBestLapTextColor?: string;
  lastLapsBestLapBackgroundColor?: string;
  lastLapsBestLapBackgroundOpacity?: number;
  lastLapsBestLapFontWeight?: "normal" | "bold" | "bolder";
  lastLapsBestLapUnderline?: boolean;
  lastLapsBestLapItalic?: boolean;
  lastLapsBestLapShowBorder?: boolean;
  lastLapsBestLapBorderColor?: string;
  lastLapsBestLapBorderStyle?: "solid" | "dashed" | "dotted" | "double";
  lastLapsBestLapBorderWidth?: number;
  lastLapsBestLapBorderRadius?: number;
  gridLabelShowBorder?: boolean;
  gridLabelBorderColor?: string;
  gridLabelBorderWidth?: number;
  gridLabelBorderRadius?: number;
  gridLabelBackgroundOpacity?: number;
}

export type LayoutScaleMode = "letterbox" | "stretch" | "fit-width";

export type LayoutBackgroundMode = "default" | "solid" | "gradient" | "image";
export type LayoutBackgroundGradientType = "linear" | "radial" | "conic";
export type LayoutBackgroundImageFit =
  | "cover"
  | "contain"
  | "stretch"
  | "tile"
  | "center";
export type LayoutBackgroundPattern =
  | "none"
  | "grid"
  | "carbon"
  | "stripes"
  | "checkered"
  | "dots"
  | "scanlines";
export type LayoutBackgroundBlendMode =
  | "normal"
  | "multiply"
  | "overlay"
  | "screen";

export interface LayoutBackgroundEffects {
  blur?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  vignetteIntensity?: number;
  vignetteColor?: string;
  pattern?: LayoutBackgroundPattern;
  patternOpacity?: number;
  patternScale?: number;
  glowPrimaryColor?: string;
  glowSecondaryColor?: string;
  glowIntensity?: number;
}

export interface LayoutBackgroundConfig {
  mode?: LayoutBackgroundMode;
  color?: string;
  opacity?: number;
  gradientType?: LayoutBackgroundGradientType;
  gradientStartColor?: string;
  gradientCenterColor?: string;
  gradientEndColor?: string;
  gradientAngle?: number;
  gradientPosition?: string;
  gradientSpread?: number;
  imageUrl?: string;
  imageFit?: LayoutBackgroundImageFit;
  imagePosition?: string;
  imageOpacity?: number;
  tintColor?: string;
  tintOpacity?: number;
  blendMode?: LayoutBackgroundBlendMode;
  letterboxScope?: "viewport" | "canvas";
  effects?: LayoutBackgroundEffects;
}

export interface LayoutConfig {
  widgets: AbsoluteWidgetNode[];
  baseWidth?: number;
  baseHeight?: number;
  dynamicHeight?: boolean;
  fixedHeaderHeight?: number;
  scaleMode?: LayoutScaleMode;
  aspectRatio?: string;
  background?: LayoutBackgroundConfig;
  collapsedToolboxGroups?: Record<string, boolean> | string[];
  collapsedToolboxSubgroups?: Record<string, boolean> | string[];
  toolboxGroupExpandedStates?: Record<string, boolean>;
  toolboxSubgroupExpandedStates?: Record<string, boolean>;
  preserveLegacyHeatView?: boolean;
}

export type SavedWindowMode = "tab" | "popup";

export interface SavedChildWindowState {
  action: string;
  url: string;
  title?: string;
  mode: SavedWindowMode;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
}

export interface SavedRaceWindowState {
  mainRoute: string;
  childWindows: SavedChildWindowState[];
  updatedAt: number;
}

export class Settings {
  static readonly DEFAULT_COLUMNS = [
    "driver.nickname",
    "lapCount",
    "lastLapTime",
    "averageLapTime",
    "gap",
    "ghostPacingLeaderAvg",
  ];

  static readonly DEFAULT_PRACTICE_COLUMNS = [
    "laneNumber",
    "lastLapTime",
    "bestLapTime",
    "lastLaps",
    "lapCount",
  ];

  static readonly DEFAULT_FUEL_COLUMNS = [
    "driver.nickname",
    "imageset_fuel-gauge-builtin",
    "lapCount",
    "lastLapTime",
    "gap",
  ];

  recentRaceIds: string[] = [];
  selectedRaceId: string = "";
  isEventMode: boolean = false;
  selectedSeasonId: string = "";
  selectedDriverIds: string[] = [];
  /** Slotcars picked per roster entry (#1210), keyed by the d_/t_ id. */
  selectedCarChoices: Record<string, CarChoice> = {};
  /** Cars stay in their lanes (#1210): the car id per lane, keyed by track id. */
  selectedLaneCars: Record<string, string[]> = {};
  demoConfig?: IDemoConfig;
  /** Whether the last race started from Race Day Setup was a demo race (used by "Race Again"). */
  lastStartIsDemo: boolean = false;
  /** Saved window & page layout per race or event, keyed by "race:<id>" or "event:<id>" (DB-scoped). */
  raceWindowStates: Record<string, SavedRaceWindowState> = {};
  /** Sticky route for remote viewer devices (e.g. "/driver-station/2") so a station tablet restores its lane. */
  viewerPreferredRoute?: string;

  serverIp: string = "";
  serverPort: number = 7070;
  language: string = "";
  shareAnalytics: boolean = true;
  pageTransition: string = "slide";
  clientLogLevel: string = "INFO";
  serverLogLevel: string = "INFO";
  exportPdfBackgrounds: boolean = true;
  masterVolume: number = 100;
  urgentQueueTtl: number = 5000;
  calloutSpacing: number = 500;
  ttsVoice: string = "";
  ttsRate: number = 1.0;
  ttsPitch: number = 1.0;
  ttsVolume: number = 100;

  racedaySetupWalkthroughSeen: boolean = false;
  trackManagerHelpShown: boolean = false;
  trackEditorHelpShown: boolean = false;
  driverEditorHelpShown: boolean = false;
  driverManagerHelpShown: boolean = false;
  teamManagerHelpShown: boolean = false;
  teamEditorHelpShown: boolean = false;
  carEditorHelpShown: boolean = false;
  assetManagerHelpShown: boolean = false;
  raceManagerHelpShown: boolean = false;
  raceEditorHelpShown: boolean = false;
  databaseManagerHelpShown: boolean = false;
  uiEditorHelpShown: boolean = false;
  layoutEditorHelpShown: boolean = false;
  themeEditorHelpShown: boolean = false;
  layoutEditorMinimized: boolean = false;
  layoutEditorPositionX: number = 0;
  layoutEditorPositionY: number = 0;
  layoutEditorWidgetLibraryVisible: boolean = true;
  layoutEditorWidgetConfigVisible: boolean = true;
  layoutEditorCountdownPreview: { [id: string]: boolean } = {};
  columnEditorMinimized: boolean = false;
  columnEditorPositionX: number = 0;
  columnEditorPositionY: number = 0;

  flagRacing?: string;
  flagHeatPaused?: string;
  flagHeatOver?: string;
  flagRaceOver?: string;
  flagNotStarted?: string;
  flagStarting?: string;
  flagRestarting?: string;
  flagOneLapToGo?: string;
  flagHeatFinishing?: string;
  flagWarmup?: string;
  flagDriverFinished?: string;
  flagPenalty?: string;
  flagDisqualified?: string;

  customExportTemplateBase64?: string;
  customExportTemplateName?: string;
  customExportTemplatePath?: string;

  // Layout & media settings
  heatResultsLayoutId?: string;
  raceResultsLayoutId?: string;
  driverResultsLayoutId?: string;

  // Individual overrides for start lamps (used when no theme is active)
  lampRedOn?: string;
  lampRedDim?: string;
  lampGreen?: string;

  // Individual override for fuel gauge image set (used when no theme is active)
  fuelGaugeImageSet: string = "default_fuel-gauge-builtin";

  sortByStandings: boolean = true;
  highlightRowOnLap: boolean = true;
  highlightPracticeRowOnLap: boolean = true;
  highlightLapStyle: HighlightLapStyle = "shimmer";
  highlightPracticeLapStyle: HighlightLapStyle = "shimmer";
  driverStateBackfilled: boolean = false;
  racedayColumns: string[] = Settings.DEFAULT_COLUMNS;
  columnAnchors: { [key: string]: AnchorPoint } = {};
  columnLayouts: { [columnKey: string]: { [A in AnchorPoint]?: string } } = {
    laneNumber: {
      [AnchorPoint.CenterCenter]: "laneNumber",
    },
    "driver.nickname": {
      [AnchorPoint.CenterCenter]: "driver.nickname",
      [AnchorPoint.BottomRight]: "participant.team.name",
      [AnchorPoint.BottomLeft]: "driverViewQrCode",
    },

    "imageset_fuel-gauge-builtin": {
      [AnchorPoint.CenterCenter]: "imageset_fuel-gauge-builtin",
    },
    lapCount: {
      [AnchorPoint.CenterCenter]: "lapCount",
      [AnchorPoint.BottomLeft]: "flag",
    },
    lastLapTime: {
      [AnchorPoint.CenterCenter]: "lastLapTime",
      [AnchorPoint.BottomCenter]: "driftIndicator",
      [AnchorPoint.BottomRight]: "bestLapTime",
    },
    gap: {
      [AnchorPoint.CenterCenter]: "gap",
    },
  };
  columnVisibility: { [columnKey: string]: ColumnVisibility } = {
    "imageset_fuel-gauge-builtin": ColumnVisibility.FuelRaceOnly,
  };
  columnWidths: { [columnKey: string]: number } = {
    ghostPacingLeaderAvg: 200,
    averageLapTime: 310,
  };

  racedayLayout?: LayoutConfig;

  practiceRacedayColumns: string[] = Settings.DEFAULT_PRACTICE_COLUMNS;
  practiceColumnAnchors: { [key: string]: AnchorPoint } = {};
  practiceColumnLayouts: {
    [columnKey: string]: { [A in AnchorPoint]?: string };
  } = {
    laneNumber: {
      [AnchorPoint.CenterCenter]: "laneNumber",
    },
    "driver.nickname": {
      [AnchorPoint.CenterCenter]: "driver.nickname",
    },
    lastLapTime: {
      [AnchorPoint.CenterCenter]: "lastLapTime",
      [AnchorPoint.BottomCenter]: "driftIndicator",
    },
    lastLaps: {
      [AnchorPoint.CenterCenter]: "lastLaps",
    },
    bestLapTime: {
      [AnchorPoint.CenterCenter]: "bestLapTime",
    },
    lapCount: {
      [AnchorPoint.CenterCenter]: "lapCount",
    },
  };
  practiceColumnVisibility: { [columnKey: string]: ColumnVisibility } = {
    "imageset_fuel-gauge-builtin": ColumnVisibility.FuelRaceOnly,
    laneNumber: ColumnVisibility.Always,
    lastLaps: ColumnVisibility.Always,
  };
  practiceColumnWidths: { [columnKey: string]: number } = {};

  practiceRacedayLayout?: LayoutConfig;

  static readonly DEFAULT_LAYOUT: LayoutConfig = DEFAULT_LAYOUT;

  static readonly DEFAULT_PRACTICE_LAYOUT: LayoutConfig =
    DEFAULT_PRACTICE_LAYOUT;

  static readonly DEFAULT_FUEL_LAYOUT: LayoutConfig = DEFAULT_FUEL_LAYOUT;

  static readonly LEGACY_DEFAULT_LAYOUT: LayoutConfig = LEGACY_DEFAULT_LAYOUT;

  static readonly LEGACY_DEFAULT_PRACTICE_LAYOUT: LayoutConfig =
    LEGACY_DEFAULT_PRACTICE_LAYOUT;

  static readonly DEFAULT_DRIVER_STATION_LAYOUT: LayoutConfig = {
    widgets: [
      {
        id: "widget-ds-progress",
        widgetType: "progress-gauge",
        scaleMode: "auto",
        x: 20,
        y: 20,
        width: 80,
        height: 1880,
        zIndex: 100,
        customSettings: {
          gaugeType: "heat-progress",
          gaugeStyle: "thermometer",
          orientation: "vertical",
          bindingMode: "hostLane",
          borderColor: "#24406e",
          textColor: "#cbd5e1",
          fillColor: "#38bdf8",
          timeDisplayFormat: "dynamic",
          timeSubsecondMode: "threshold",
          timeSubsecondThreshold: 10,
          timeSubsecondDecimals: 2,
          lapDecimalPlaces: 0,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-nickname",
        widgetType: "lane-column",
        scaleMode: "auto",
        x: 120,
        y: 20,
        width: 640,
        height: 290,
        zIndex: 100,
        customSettings: {
          columnKey: "driver.nickname",
          bindingMode: "hostLane",
          showHeader: true,
          showBorder: true,
          borderWidth: 2,
          borderRadius: 16,
          borderColor: "#38bdf8",
          backgroundColor: "#12305e",
          useLaneColors: false,
          textColor: "#ffffff",
          valueTextColor: "#ffffff",
          headerBackgroundColor: "#12305e",
          headerTextColor: "#7dd3fc",
          headerBorderBottomColor: "rgba(56,189,248,0.25)",
          headerBorderBottomWidth: 1,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-lane-number",
        widgetType: "lane-column",
        scaleMode: "auto",
        x: 780,
        y: 20,
        width: 180,
        height: 290,
        zIndex: 100,
        customSettings: {
          columnKey: "laneNumber",
          bindingMode: "hostLane",
          showHeader: true,
          showBorder: true,
          borderWidth: 2,
          borderRadius: 16,
          borderColor: "#38bdf8",
          backgroundColor: "#12305e",
          useLaneColors: false,
          textColor: "#ffffff",
          valueTextColor: "#ffffff",
          headerBackgroundColor: "#12305e",
          headerTextColor: "#7dd3fc",
          headerBorderBottomColor: "rgba(56,189,248,0.25)",
          headerBorderBottomWidth: 1,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-rank-heat",
        widgetType: "lane-column",
        scaleMode: "auto",
        x: 120,
        y: 330,
        width: 410,
        height: 290,
        zIndex: 100,
        customSettings: {
          columnKey: "rankHeat",
          bindingMode: "hostLane",
          showHeader: true,
          showBorder: true,
          borderWidth: 1,
          borderRadius: 16,
          borderColor: "#24406e",
          backgroundColor: "#0d1a33",
          useLaneColors: false,
          textColor: "#ffffff",
          valueTextColor: "#ffffff",
          headerBackgroundColor: "#0d1a33",
          headerTextColor: "#7dd3fc",
          headerBorderBottomColor: "rgba(56,189,248,0.25)",
          headerBorderBottomWidth: 1,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-rank-overall",
        widgetType: "lane-column",
        scaleMode: "auto",
        x: 550,
        y: 330,
        width: 410,
        height: 290,
        zIndex: 100,
        customSettings: {
          columnKey: "rankOverall",
          bindingMode: "hostLane",
          showHeader: true,
          showBorder: true,
          borderWidth: 1,
          borderRadius: 16,
          borderColor: "#24406e",
          backgroundColor: "#0d1a33",
          useLaneColors: false,
          textColor: "#ffffff",
          valueTextColor: "#ffffff",
          headerBackgroundColor: "#0d1a33",
          headerTextColor: "#7dd3fc",
          headerBorderBottomColor: "rgba(56,189,248,0.25)",
          headerBorderBottomWidth: 1,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-lap-count",
        widgetType: "lane-column",
        scaleMode: "auto",
        x: 120,
        y: 640,
        width: 410,
        height: 290,
        zIndex: 100,
        customSettings: {
          columnKey: "lapCount",
          bindingMode: "hostLane",
          showHeader: true,
          showBorder: true,
          borderWidth: 1,
          borderRadius: 16,
          borderColor: "#24406e",
          backgroundColor: "#0d1a33",
          useLaneColors: false,
          textColor: "#ffffff",
          valueTextColor: "#ffffff",
          headerBackgroundColor: "#0d1a33",
          headerTextColor: "#7dd3fc",
          headerBorderBottomColor: "rgba(56,189,248,0.25)",
          headerBorderBottomWidth: 1,
          lapDecimalPlaces: 0,
          decimalPlaces: 0,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-last-lap-time",
        widgetType: "lane-column",
        scaleMode: "auto",
        x: 550,
        y: 640,
        width: 410,
        height: 290,
        zIndex: 100,
        customSettings: {
          columnKey: "lastLapTime",
          bindingMode: "hostLane",
          showHeader: true,
          showBorder: true,
          borderWidth: 1,
          borderRadius: 16,
          borderColor: "#24406e",
          backgroundColor: "#0d1a33",
          useLaneColors: false,
          textColor: "#ffffff",
          valueTextColor: "#ffffff",
          headerBackgroundColor: "#0d1a33",
          headerTextColor: "#7dd3fc",
          headerBorderBottomColor: "rgba(56,189,248,0.25)",
          headerBorderBottomWidth: 1,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
          insets: {
            "bottom-center": "driftIndicator",
          },
        },
      },
      {
        id: "widget-ds-gap-leader",
        widgetType: "lane-column",
        scaleMode: "auto",
        x: 120,
        y: 950,
        width: 840,
        height: 290,
        zIndex: 100,
        customSettings: {
          columnKey: "gapLeader",
          customLabel: "GAP LEADER",
          bindingMode: "hostLane",
          showHeader: true,
          showBorder: true,
          borderWidth: 1,
          borderRadius: 16,
          borderColor: "#24406e",
          backgroundColor: "#0d1a33",
          useLaneColors: false,
          textColor: "#ffffff",
          valueTextColor: "#ffffff",
          headerBackgroundColor: "#0d1a33",
          headerTextColor: "#7dd3fc",
          headerBorderBottomColor: "rgba(56,189,248,0.25)",
          headerBorderBottomWidth: 1,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-best-lap-time",
        widgetType: "lane-column",
        scaleMode: "auto",
        x: 120,
        y: 1260,
        width: 840,
        height: 290,
        zIndex: 100,
        customSettings: {
          columnKey: "bestLapTime",
          bindingMode: "hostLane",
          showHeader: true,
          showBorder: true,
          borderWidth: 1,
          borderRadius: 16,
          borderColor: "#24406e",
          backgroundColor: "#0d1a33",
          useLaneColors: false,
          textColor: "#ffffff",
          valueTextColor: "#ffffff",
          headerBackgroundColor: "#0d1a33",
          headerTextColor: "#7dd3fc",
          headerBorderBottomColor: "rgba(56,189,248,0.25)",
          headerBorderBottomWidth: 1,
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-flag",
        widgetType: "flag",
        scaleMode: "auto",
        x: 120,
        y: 1570,
        width: 840,
        height: 330,
        zIndex: 100,
        customSettings: {
          displayMode: "color-bar",
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
      {
        id: "widget-ds-fuel",
        widgetType: "progress-gauge",
        scaleMode: "auto",
        x: 980,
        y: 20,
        width: 80,
        height: 1880,
        zIndex: 100,
        customSettings: {
          gaugeType: "fuel",
          gaugeStyle: "thermometer",
          orientation: "vertical",
          bindingMode: "hostLane",
          borderColor: "#24406e",
          textColor: "#cbd5e1",
          fillColor: "#22c55e",
          highlightRowOnLap: true,
          highlightLapStyle: "full-glow",
        },
      },
    ],
    baseWidth: 1080,
    baseHeight: 1920,
    aspectRatio: "9:16",
    scaleMode: "stretch",
  };
}
