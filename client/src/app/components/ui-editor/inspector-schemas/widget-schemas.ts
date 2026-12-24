import { InspectorSchema } from "@app/components/ui-editor/inspector-kit/inspector-schema";
import { getLabelSource, getRecordLabelField } from "@app/models/label-source";

import { BATCH2_SCHEMAS } from "./batch2-schemas";
import { BATCH3_SCHEMAS } from "./batch3-schemas";
import { clockSchema } from "./clock-schema";
import {
  emptyStateFolder,
  emptyValueFields,
  frameFolder,
  laneColourField,
  layoutFolder,
  textPart,
} from "./common";
import { LabelSourceComponent } from "./label-source.component";
import { LANE_COLUMN_SCHEMAS } from "./lane-column-schema";
import { laneViewSchema } from "./lane-view-schema";
import { RESULTS_SCHEMAS } from "./results-schemas";

/**
 * Widgets that use the redesigned panel. Every other widget keeps its
 * existing inspector, shown as one "All settings" folder.
 */

const recordsSchema: InspectorSchema = {
  widgetType: "records",
  icon: "emoji_events",
  folders: [
    {
      id: "content",
      groups: [
        {
          titleKey: "UE_INSPECTOR_RECORDS_DATA_POINTS",
          fields: [
            {
              id: "showRaceRecordLap",
              type: "switch",
              key: "showRaceRecordLap",
              labelKey: "RD_RECORD_RACE_LAP",
              searchTerms: "visible records best lap",
            },
            {
              id: "showRaceRecordScore",
              type: "switch",
              key: "showRaceRecordScore",
              labelKey: "RD_RECORD_RACE_SCORE",
              searchTerms: "visible records best score",
            },
            {
              id: "showCurrentRaceBest",
              type: "switch",
              key: "showCurrentRaceBest",
              labelKey: "RD_RECORD_CURRENT_RACE_BEST",
              searchTerms: "visible records race",
            },
            {
              id: "showHeatBest",
              type: "switch",
              key: "showHeatBest",
              labelKey: "RD_RECORD_HEAT_BEST",
              searchTerms: "visible records heat",
            },
          ],
        },
        {
          titleKey: "UE_KIT_NUMBERS",
          fields: [
            {
              id: "lapDecimalPlaces",
              type: "segment",
              key: "lapDecimalPlaces",
              labelKey: "UE_KIT_LAP_DECIMALS",
              default: 3,
              options: [0, 1, 2, 3].map((v) => ({
                value: v,
                label: String(v),
              })),
              searchTerms: "lap time decimals precision number format",
            },
            {
              id: "scoreDecimalPlaces",
              type: "segment",
              key: "scoreDecimalPlaces",
              labelKey: "UE_KIT_SCORE_DECIMALS",
              default: 3,
              options: [0, 1, 2, 3].map((v) => ({
                value: v,
                label: String(v),
              })),
              searchTerms: "score points decimals precision number format",
            },
          ],
        },
      ],
    },
    {
      id: "text",
      groups: [
        {
          fields: [
            textPart("header", "UE_KIT_PART_HEADER", "header", {
              aligned: true,
              verticalAligned: true,
              styled: true,
              sampleKey: "RD_RECORD_RACE_LAP",
            }),
            textPart("value", "UE_KIT_PART_VALUE", "value", {
              verticalAligned: true,
              styled: true,
              sample: "1.842",
            }),
          ],
        },
      ],
    },
    frameFolder(),
    layoutFolder(),
    emptyStateFolder(),
  ],
};

const TIMER_STATUS_ENTRIES = [
  {
    prefix: "autoStarting",
    showKey: "showAutoStartingText",
    textKey: "autoStartingText",
    positionKey: "autoStartingPosition",
    glowKey: "autoStartingGlow",
    glowColorKey: "autoStartingGlowColor",
    glowSizeKey: "autoStartingGlowSize",
    glowIntensityKey: "autoStartingGlowIntensity",
    pulseKey: "autoStartingPulse",
    pulseDurationKey: "autoStartingPulseDuration",
    pulseMinOpacityKey: "autoStartingPulseMinOpacity",
    pulseScaleKey: "autoStartingPulseScale",
    groupTitleKey: "UE_INSPECTOR_TIMER_AUTO_STARTING_GROUP",
    textLabelKey: "UE_INSPECTOR_TIMER_AUTO_STARTING_TEXT",
    placeholderKey: "RD_AUTO_STARTING",
    defaultPosition: "top",
    defaultSize: 16,
    defaultColor: "#ffaa00",
    defaultGlowSize: 8,
    defaultGlowIntensity: 50,
    defaultPulse: false,
    searchTerms: "status label custom auto starting",
  },
  {
    prefix: "autoAdvancing",
    showKey: "showAutoAdvancingText",
    textKey: "autoAdvancingText",
    positionKey: "autoAdvancingPosition",
    glowKey: "autoAdvancingGlow",
    glowColorKey: "autoAdvancingGlowColor",
    glowSizeKey: "autoAdvancingGlowSize",
    glowIntensityKey: "autoAdvancingGlowIntensity",
    pulseKey: "autoAdvancingPulse",
    pulseDurationKey: "autoAdvancingPulseDuration",
    pulseMinOpacityKey: "autoAdvancingPulseMinOpacity",
    pulseScaleKey: "autoAdvancingPulseScale",
    groupTitleKey: "UE_INSPECTOR_TIMER_AUTO_ADVANCING_GROUP",
    textLabelKey: "UE_INSPECTOR_TIMER_AUTO_ADVANCING_TEXT",
    placeholderKey: "RD_AUTO_ADVANCING",
    defaultPosition: "top",
    defaultSize: 16,
    defaultColor: "#ffaa00",
    defaultGlowSize: 8,
    defaultGlowIntensity: 50,
    defaultPulse: false,
    searchTerms: "status label custom auto advancing",
  },
  {
    prefix: "warmup",
    showKey: "showWarmupText",
    textKey: "warmupText",
    positionKey: "warmupPosition",
    glowKey: "warmupGlow",
    glowColorKey: "warmupGlowColor",
    glowSizeKey: "warmupGlowSize",
    glowIntensityKey: "warmupGlowIntensity",
    pulseKey: "warmupPulse",
    pulseDurationKey: "warmupPulseDuration",
    pulseMinOpacityKey: "warmupPulseMinOpacity",
    pulseScaleKey: "warmupPulseScale",
    groupTitleKey: "UE_INSPECTOR_TIMER_WARMUP_GROUP",
    textLabelKey: "UE_INSPECTOR_TIMER_WARMUP_TEXT",
    placeholderKey: "RD_WARMUP",
    defaultPosition: "bottom",
    defaultSize: 20,
    defaultColor: "#00ffff",
    defaultGlowSize: 12,
    defaultGlowIntensity: 60,
    defaultPulse: true,
    searchTerms: "status label custom warmup",
  },
  {
    prefix: "cooldown",
    showKey: "showCooldownText",
    textKey: "cooldownText",
    positionKey: "cooldownPosition",
    glowKey: "cooldownGlow",
    glowColorKey: "cooldownGlowColor",
    glowSizeKey: "cooldownGlowSize",
    glowIntensityKey: "cooldownGlowIntensity",
    pulseKey: "cooldownPulse",
    pulseDurationKey: "cooldownPulseDuration",
    pulseMinOpacityKey: "cooldownPulseMinOpacity",
    pulseScaleKey: "cooldownPulseScale",
    groupTitleKey: "UE_INSPECTOR_TIMER_COOLDOWN_GROUP",
    textLabelKey: "UE_INSPECTOR_TIMER_COOLDOWN_TEXT",
    placeholderKey: "RD_COOLDOWN",
    defaultPosition: "bottom",
    defaultSize: 20,
    defaultColor: "#00ffff",
    defaultGlowSize: 12,
    defaultGlowIntensity: 60,
    defaultPulse: true,
    searchTerms: "status label custom cooldown",
  },
  {
    prefix: "allowFinish",
    showKey: "showAllowFinishText",
    textKey: "allowFinishText",
    positionKey: "allowFinishPosition",
    glowKey: "allowFinishGlow",
    glowColorKey: "allowFinishGlowColor",
    glowSizeKey: "allowFinishGlowSize",
    glowIntensityKey: "allowFinishGlowIntensity",
    pulseKey: "allowFinishPulse",
    pulseDurationKey: "allowFinishPulseDuration",
    pulseMinOpacityKey: "allowFinishPulseMinOpacity",
    pulseScaleKey: "allowFinishPulseScale",
    groupTitleKey: "UE_INSPECTOR_TIMER_ALLOW_FINISH_GROUP",
    textLabelKey: "UE_INSPECTOR_TIMER_ALLOW_FINISH_TEXT",
    placeholderKey: "RD_ALLOW_FINISH",
    defaultPosition: "bottom",
    defaultSize: 20,
    defaultColor: "#ffaa00",
    defaultGlowSize: 12,
    defaultGlowIntensity: 60,
    defaultPulse: true,
    searchTerms: "status label custom allow finish dnf",
  },
] as const;

type TimerStatusEntryDef = (typeof TIMER_STATUS_ENTRIES)[number];

function isStatusEntryVisible(
  s: Record<string, any>,
  entry: TimerStatusEntryDef,
): boolean {
  return s["showStatusText"] !== false && s[entry.showKey] !== false;
}

function isStatusEntryPulseOn(
  s: Record<string, any>,
  entry: TimerStatusEntryDef,
): boolean {
  const raw = s[entry.pulseKey];
  return raw !== undefined && raw !== null ? raw !== false : entry.defaultPulse;
}

function buildStatusGlowFields(entry: TimerStatusEntryDef) {
  const visible = (s: Record<string, any>) =>
    isStatusEntryVisible(s, entry) && s[entry.glowKey] !== false;
  return [
    {
      id: entry.glowKey,
      type: "switch" as const,
      key: entry.glowKey,
      labelKey: "UE_INSPECTOR_TIMER_ENTRY_GLOW",
      default: true,
      searchTerms: `${entry.searchTerms} glow outer shadow halo neon`,
      visibleWhen: (s: Record<string, any>) => isStatusEntryVisible(s, entry),
    },
    {
      id: entry.glowColorKey,
      type: "color" as const,
      key: entry.glowColorKey,
      labelKey: "UE_INSPECTOR_TIMER_ENTRY_GLOW_COLOR",
      placeholder: entry.defaultColor,
      default: "",
      searchTerms: `${entry.searchTerms} glow color colour shadow`,
      visibleWhen: visible,
    },
    {
      id: entry.glowSizeKey,
      type: "stepper" as const,
      key: entry.glowSizeKey,
      labelKey: "UE_INSPECTOR_TIMER_ENTRY_GLOW_SIZE",
      min: 1,
      max: 40,
      step: 1,
      unit: "px",
      default: entry.defaultGlowSize,
      searchTerms: `${entry.searchTerms} glow size radius blur spread`,
      visibleWhen: visible,
    },
    {
      id: entry.glowIntensityKey,
      type: "stepper" as const,
      key: entry.glowIntensityKey,
      labelKey: "UE_INSPECTOR_TIMER_ENTRY_GLOW_INTENSITY",
      min: 10,
      max: 100,
      step: 5,
      unit: "%",
      default: entry.defaultGlowIntensity,
      searchTerms: `${entry.searchTerms} glow intensity opacity strength brightness`,
      visibleWhen: visible,
    },
  ];
}

function buildStatusPulseFields(entry: TimerStatusEntryDef) {
  const visible = (s: Record<string, any>) =>
    isStatusEntryVisible(s, entry) && isStatusEntryPulseOn(s, entry);
  return [
    {
      id: entry.pulseKey,
      type: "switch" as const,
      key: entry.pulseKey,
      labelKey: "UE_INSPECTOR_TIMER_ENTRY_PULSE",
      default: entry.defaultPulse,
      searchTerms: `${entry.searchTerms} pulse animation blink flash`,
      visibleWhen: (s: Record<string, any>) => isStatusEntryVisible(s, entry),
    },
    {
      id: entry.pulseDurationKey,
      type: "stepper" as const,
      key: entry.pulseDurationKey,
      labelKey: "UE_INSPECTOR_TIMER_ENTRY_PULSE_DURATION",
      min: 0.3,
      max: 5,
      step: 0.1,
      unit: "s",
      default: 1.5,
      searchTerms: `${entry.searchTerms} pulse speed duration cycle time`,
      visibleWhen: visible,
    },
    {
      id: entry.pulseMinOpacityKey,
      type: "stepper" as const,
      key: entry.pulseMinOpacityKey,
      labelKey: "UE_INSPECTOR_TIMER_ENTRY_PULSE_MIN_OPACITY",
      min: 0,
      max: 100,
      step: 5,
      unit: "%",
      default: 70,
      searchTerms: `${entry.searchTerms} pulse opacity fade dim`,
      visibleWhen: visible,
    },
    {
      id: entry.pulseScaleKey,
      type: "stepper" as const,
      key: entry.pulseScaleKey,
      labelKey: "UE_INSPECTOR_TIMER_ENTRY_PULSE_SCALE",
      min: 100,
      max: 125,
      step: 1,
      unit: "%",
      default: 102,
      searchTerms: `${entry.searchTerms} pulse scale size grow zoom`,
      visibleWhen: visible,
    },
  ];
}

function buildStatusEntryGroup(entry: TimerStatusEntryDef) {
  return {
    titleKey: entry.groupTitleKey,
    fields: [
      {
        id: entry.showKey,
        type: "switch" as const,
        key: entry.showKey,
        labelKey: "UE_INSPECTOR_TIMER_ENTRY_SHOW",
        default: true,
        searchTerms: `${entry.searchTerms} show hide enable disable`,
        visibleWhen: (s: Record<string, any>) => s["showStatusText"] !== false,
      },
      {
        id: entry.textKey,
        type: "text" as const,
        key: entry.textKey,
        labelKey: entry.textLabelKey,
        helpKey: "UE_INSPECTOR_TIMER_STATUS_HINT",
        placeholderKey: entry.placeholderKey,
        maxLength: 40,
        default: "",
        searchTerms: entry.searchTerms,
        visibleWhen: (s: Record<string, any>) => isStatusEntryVisible(s, entry),
      },
      {
        id: entry.positionKey,
        type: "segment" as const,
        key: entry.positionKey,
        labelKey: "UE_INSPECTOR_TIMER_ENTRY_POSITION",
        default: entry.defaultPosition,
        searchTerms: `${entry.searchTerms} position top bottom placement`,
        options: [
          { value: "top", labelKey: "UE_KIT_ALIGN_TOP" },
          { value: "bottom", labelKey: "UE_KIT_ALIGN_BOTTOM" },
        ],
        visibleWhen: (s: Record<string, any>) => isStatusEntryVisible(s, entry),
      },
      ...buildStatusGlowFields(entry),
      ...buildStatusPulseFields(entry),
    ],
  };
}

const LEGACY_TIMER_STATUS_STYLE_SUFFIXES = [
  "FontFamily",
  "FontSize",
  "TextColor",
  "FontWeight",
  "FontStyle",
  "LetterSpacing",
  "TextTransform",
  "Alignment",
  "HorizontalOffset",
  "VerticalAlignment",
  "VerticalOffset",
] as const;

const timerSchema: InspectorSchema = {
  widgetType: "timer",
  icon: "timer",
  folders: [
    {
      id: "content",
      groups: [
        {
          titleKey: "UE_INSPECTOR_TIMER_TIME",
          fields: [
            {
              id: "timeDisplayFormat",
              type: "select",
              key: "timeDisplayFormat",
              labelKey: "UE_INSPECTOR_TIMER_DISPLAY_FORMAT",
              default: "dynamic",
              searchTerms: "time format clock",
              options: [
                {
                  value: "dynamic",
                  labelKey: "UE_INSPECTOR_TIMER_FORMAT_DYNAMIC",
                },
                { value: "mm_ss", labelKey: "UE_INSPECTOR_TIMER_FORMAT_MM_SS" },
                { value: "m_ss", labelKey: "UE_INSPECTOR_TIMER_FORMAT_M_SS" },
                {
                  value: "hh_mm_ss",
                  labelKey: "UE_INSPECTOR_TIMER_FORMAT_HH_MM_SS",
                },
                {
                  value: "seconds",
                  labelKey: "UE_INSPECTOR_TIMER_FORMAT_SECONDS",
                },
              ],
            },
            {
              id: "timeSubsecondMode",
              type: "select",
              key: "timeSubsecondMode",
              labelKey: "UE_INSPECTOR_TIMER_SUBSECOND_MODE",
              default: "threshold",
              searchTerms: "decimals tenths sub-second",
              options: [
                {
                  value: "threshold",
                  labelKey: "UE_INSPECTOR_TIMER_SUBSECOND_THRESHOLD_MODE",
                },
                {
                  value: "always",
                  labelKey: "UE_INSPECTOR_TIMER_SUBSECOND_ALWAYS",
                },
                {
                  value: "never",
                  labelKey: "UE_INSPECTOR_TIMER_SUBSECOND_NEVER",
                },
              ],
            },
            {
              id: "timeSubsecondThreshold",
              type: "stepper",
              key: "timeSubsecondThreshold",
              labelKey: "UE_INSPECTOR_TIMER_SUBSECOND_THRESHOLD",
              helpKey: "UE_KIT_TIMER_THRESHOLD_HELP",
              default: 10,
              min: 0,
              max: 600,
              unit: "s",
              searchTerms: "threshold seconds",
              visibleWhen: (s) =>
                (s["timeSubsecondMode"] || "threshold") === "threshold",
            },
            {
              id: "timeSubsecondDecimals",
              type: "segment",
              key: "timeSubsecondDecimals",
              labelKey: "UE_INSPECTOR_TIMER_SUBSECOND_DECIMALS",
              default: 2,
              searchTerms: "decimals number format precision",
              visibleWhen: (s) =>
                (s["timeSubsecondMode"] || "threshold") !== "never",
              options: [
                { value: 0, label: "0" },
                { value: 1, label: "1" },
                { value: 2, label: "2" },
                { value: 3, label: "3" },
              ],
            },
            // digit glow and inner shadow (#1212, restored for #1277)
            {
              id: "timerGlow",
              type: "switch",
              key: "timerGlow",
              labelKey: "UE_INSPECTOR_TIMER_GLOW",
              default: true,
              searchTerms: "glow digits shine neon",
            },
            {
              id: "timerInnerShadow",
              type: "switch",
              key: "timerInnerShadow",
              labelKey: "UE_INSPECTOR_TIMER_INNER_SHADOW",
              helpKey: "UE_INSPECTOR_TIMER_INNER_SHADOW_HINT",
              default: true,
              searchTerms: "inner shadow edge flat emboss",
            },
          ],
        },
        {
          titleKey: "UE_INSPECTOR_TIMER_STATUS",
          fields: [
            {
              id: "showStatusText",
              type: "switch",
              key: "showStatusText",
              labelKey: "UE_KIT_TIMER_SHOW_STATUS",
              helpKey: "UE_KIT_TIMER_SHOW_STATUS_HELP",
              default: true,
              searchTerms:
                "status auto starting advancing warmup cooldown label",
            },
            {
              id: "statusUppercase",
              type: "switch",
              key: "statusUppercase",
              labelKey: "UE_INSPECTOR_TIMER_STATUS_UPPERCASE",
              default: true,
              searchTerms: "case capitals lowercase",
              visibleWhen: (s) => s["showStatusText"] !== false,
            },
          ],
        },
        ...TIMER_STATUS_ENTRIES.map(buildStatusEntryGroup),
      ],
    },
    {
      id: "text",
      groups: [
        {
          fields: [
            textPart("time", "UE_KIT_PART_TIME", "time", {
              aligned: true,
              verticalAligned: true,
              styled: true,
              sample: "2:03",
              defaultColor: "#32cd32",
            }),
            ...TIMER_STATUS_ENTRIES.map((entry) =>
              textPart(entry.prefix, entry.groupTitleKey, entry.prefix, {
                aligned: true,
                verticalAligned: true,
                styled: true,
                sampleSetting: entry.textKey,
                sampleKey: entry.placeholderKey,
                defaultColor: entry.defaultColor,
                sizeMin: 8,
                keyDefaults: { font: "", size: entry.defaultSize, color: "" },
                visibleWhen: (s: Record<string, any>) =>
                  s["showStatusText"] !== false && s[entry.showKey] !== false,
              }),
            ),
          ],
        },
      ],
    },
    frameFolder(),
    layoutFolder(),
  ],
  onOpen: (settings) => {
    let changed = false;
    for (const suffix of LEGACY_TIMER_STATUS_STYLE_SUFFIXES) {
      const legacyKey = `status${suffix}`;
      const legacyVal = settings[legacyKey];
      if (legacyVal === undefined || legacyVal === null || legacyVal === "") {
        continue;
      }
      for (const prefix of ["autoStarting", "autoAdvancing"] as const) {
        const targetKey = `${prefix}${suffix}`;
        if (
          settings[targetKey] === undefined ||
          settings[targetKey] === null ||
          settings[targetKey] === ""
        ) {
          settings[targetKey] = legacyVal;
          changed = true;
        }
      }
      delete settings[legacyKey];
      changed = true;
    }
    return changed;
  },
};

/** Heat Info, Race/Event/Season/Track Name share one label + value layout. */
function textInfoSchema(
  widgetType: string,
  icon: string,
  customLabelPlaceholderKey?: string,
): InspectorSchema {
  return {
    widgetType,
    icon,
    folders: [
      ...(customLabelPlaceholderKey
        ? [
            {
              id: "content" as const,
              groups: [
                {
                  fields: [
                    {
                      id: "showLabel",
                      type: "switch" as const,
                      key: "showLabel",
                      labelKey: "UE_INSPECTOR_TEXT_INFO_SHOW_LABEL",
                      default: true,
                      searchTerms: "show hide remove label title header",
                    },
                    {
                      id: "customLabel",
                      type: "text" as const,
                      key: "customLabel",
                      labelKey: "UE_INSPECTOR_TEXT_INFO_LABEL_TEXT",
                      helpKey: "UE_INSPECTOR_TIMER_STATUS_HINT",
                      placeholderKey: customLabelPlaceholderKey,
                      maxLength: 40,
                      default: "",
                      searchTerms: "label title text custom caption",
                      visibleWhen: (s: Record<string, any>) =>
                        s["showLabel"] !== false,
                    },
                  ],
                },
              ],
            },
          ]
        : []),
      {
        id: "text",
        groups: [
          {
            fields: [
              textPart("label", "UE_KIT_PART_LABEL", "label", {
                styled: true,
                ...(customLabelPlaceholderKey
                  ? {
                      sampleSetting: "customLabel",
                      sampleKey: customLabelPlaceholderKey,
                      visibleWhen: (s: Record<string, any>) =>
                        s["showLabel"] !== false,
                    }
                  : { sample: "TRACK" }),
              }),
              textPart("value", "UE_KIT_PART_VALUE", "value", {
                styled: true,
                sample: "Test Track",
              }),
              // label and value are one line: it aligns as a whole (phase 3c + vertical)
              {
                id: "lineAlignment",
                type: "alignment",
                labelKey: "UE_KIT_ALIGN",
                keys: {
                  align: "lineAlignment",
                  horizontalOffset: "lineHorizontalOffset",
                  verticalAlign: "lineVerticalAlignment",
                  verticalOffset: "lineVerticalOffset",
                },
                keyDefaults: {
                  align: "",
                  horizontalOffset: 0,
                  verticalAlign: "",
                  verticalOffset: 0,
                },
                searchTerms:
                  "align alignment left centre center right horizontal vertical top middle bottom offset",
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

/** Adds the lane-colour background switch to the Colours & frame folder. */
function withLaneColour(schema: InspectorSchema): InspectorSchema {
  return {
    ...schema,
    folders: schema.folders.map((f) =>
      f.id === "frame"
        ? { ...f, groups: [...f.groups, { fields: [laneColourField()] }] }
        : f,
    ),
  };
}

/** Widgets with only colours, frame and layout (Branding Image, QR Code, Flag). */
function frameOnlySchema(widgetType: string, icon: string): InspectorSchema {
  return { widgetType, icon, folders: [frameFolder(), layoutFolder()] };
}

const imageSchema: InspectorSchema = {
  widgetType: "image",
  icon: "image",
  folders: [
    {
      id: "content",
      groups: [
        {
          fields: [
            {
              id: "imageUrl",
              type: "image",
              key: "imageUrl",
              labelKey: "UE_KIT_IMAGE",
              searchTerms: "image picture logo asset file",
            },
          ],
        },
      ],
    },
    frameFolder(),
    layoutFolder(),
  ],
};

const labelSchema: InspectorSchema = {
  widgetType: "label",
  icon: "title",
  folders: [
    {
      id: "content",
      groups: [
        {
          fields: [
            {
              id: "labelSource",
              type: "embed",
              component: LabelSourceComponent,
              labelKey: "UE_INSPECTOR_LABEL_SOURCE",
              touches: ["labelSource", "recordField"],
              searchTerms:
                "timer clock record live data source holder value lap score",
            },
            {
              id: "text",
              type: "text",
              key: "text",
              labelKey: "UE_INSPECTOR_LABEL_TEXT",
              maxLength: 120,
              searchTerms: "text caption title words",
              visibleWhen: (settings) => getLabelSource(settings) === "",
            },
            {
              id: "recordDecimals",
              type: "segment",
              key: "recordDecimals",
              labelKey: "UE_KIT_DECIMALS",
              default: 3,
              options: [0, 1, 2, 3].map((value) => ({
                value,
                label: String(value),
              })),
              visibleWhen: (settings) => {
                const source = getRecordLabelField(getLabelSource(settings));
                return !!source && source.kind !== "holder";
              },
            },
            ...emptyValueFields(
              (settings) => !!getRecordLabelField(getLabelSource(settings)),
            ),
          ],
        },
      ],
    },
    {
      id: "text",
      groups: [
        {
          fields: [
            textPart("label", "UE_INSPECTOR_LABEL_TEXT", "", {
              aligned: true,
              verticalAligned: true,
              styled: true,
              keys: {
                weight: undefined,
                fontStyle: undefined,
                bold: "fontBold",
                italic: "fontItalic",
              },
              sizeMin: 8,
              sampleSetting: "text",
              keyDefaults: {
                align: "center",
                verticalAlign: "",
                verticalOffset: 0,
                bold: true,
                italic: false,
                spacing: 0,
                case: "",
              },
            }),
          ],
        },
      ],
    },
    frameFolder(),
    layoutFolder(),
  ],
};

/** Every action button (Start/Resume, Pause, Export, Back...) has the same settings. */
function actionButtonSchema(widgetType: string): InspectorSchema {
  const isIconButton =
    widgetType === "action-back" ||
    widgetType === "action-forward" ||
    widgetType === "action-close";
  return {
    widgetType,
    icon: "smart_button",
    folders: [
      {
        id: "text",
        groups: [
          {
            fields: [
              isIconButton
                ? textPart("label", "UE_KIT_PART_LABEL", "", {
                    aligned: true,
                    verticalAligned: true,
                    keys: { font: undefined },
                    sizeMin: 10,
                    keyDefaults: { size: 20 },
                    sampleKey: ACTION_BUTTON_LABEL_KEYS[widgetType],
                  })
                : textPart("label", "UE_KIT_PART_LABEL", "", {
                    aligned: true,
                    verticalAligned: true,
                    styled: true,
                    sizeMin: 10,
                    keyDefaults: { size: 16 },
                    sampleKey: ACTION_BUTTON_LABEL_KEYS[widgetType],
                  }),
            ],
          },
        ],
      },
      frameFolder(),
      layoutFolder(),
      {
        id: "behaviour",
        groups: [
          {
            fields: [
              {
                id: "shortcut",
                type: "text",
                key: "shortcut",
                labelKey: "UE_INSPECTOR_SHORTCUT",
                helpKey: "UE_KIT_SHORTCUT_HELP",
                placeholder: "F4, Control+S",
                maxLength: 40,
                searchTerms: "shortcut key keyboard hotkey",
              },
            ],
          },
        ],
      },
    ],
  };
}

/** Every action button and the name it shows (the same keys the canvas button uses). */
export const ACTION_BUTTON_LABEL_KEYS: Record<string, string> = {
  "action-start-resume": "RD_MENU_START_RESUME",
  "action-pause": "RD_MENU_PAUSE",
  "action-next-heat": "RD_MENU_NEXT_HEAT",
  "action-restart-heat": "RD_MENU_RESTART",
  "action-defer-heat": "RD_MENU_DEFER",
  "action-skip-heat": "RD_MENU_SKIP_HEAT",
  "action-skip-race": "RD_MENU_SKIP_RACE",
  "action-race-again": "RD_MENU_RACE_AGAIN",
  "action-add-lap": "RD_MENU_ADD_LAP",
  "action-modify-heats": "RD_MENU_MODIFY",
  "action-export-pdf": "RD_MENU_EXPORT_PDF",
  "action-export-csv": "RD_MENU_EXPORT_CSV",
  "action-export-xls": "RD_MENU_EXPORT_XLS",
  "action-open-heat-results": "RD_WIN_HEAT_RESULTS",
  "action-open-race-results": "RD_WIN_RACE_RESULTS",
  "action-open-season-results": "RD_WIN_SEASON_RESULTS",
  "action-open-prediction-results": "RD_WIN_PREDICTION_RESULTS",
  "action-open-elo-rankings": "RD_WIN_ELO_RANKINGS",
  "action-open-driver-results": "RD_WIN_DRIVER_RESULTS",
  "action-open-elo-explorer": "RD_BTN_ELO_EXPLORER",
  "action-open-trajectory": "GTD_TOOLTIP",
  "action-refresh-elo": "GEN_REFRESH",
  "action-refresh-predictions": "RD_PRED_REFRESH",
  "action-master-power-on": "RD_MENU_MAIN_POWER_ON",
  "action-master-power-off": "RD_MENU_MAIN_POWER_OFF",
  "action-back": "RD_MENU_BACK",
  "action-forward": "RD_MENU_FORWARD",
  "action-close": "RD_MENU_CLOSE",
};

export const WIDGET_SCHEMAS: Record<string, InspectorSchema> = {
  records: recordsSchema,
  timer: timerSchema,
  clock: clockSchema,
  "heat-info": textInfoSchema("heat-info", "flag", "RD_LABEL_HEAT"),
  "race-name": textInfoSchema("race-name", "sports_score", "RD_LABEL_RACE"),
  "event-name": textInfoSchema("event-name", "event"),
  "season-name": textInfoSchema("season-name", "emoji_events"),
  "track-name": textInfoSchema("track-name", "route"),
  branding: frameOnlySchema("branding", "branding_watermark"),
  qr: frameOnlySchema("qr", "qr_code_2"),
  flag: withLaneColour(frameOnlySchema("flag", "flag")),
  image: imageSchema,
  label: labelSchema,
  ...Object.fromEntries(
    Object.keys(ACTION_BUTTON_LABEL_KEYS).map((t) => [
      t,
      actionButtonSchema(t),
    ]),
  ),
  ...BATCH2_SCHEMAS,
  ...BATCH3_SCHEMAS,
  "lane-view": laneViewSchema,
  ...LANE_COLUMN_SCHEMAS,
  ...RESULTS_SCHEMAS,
};

/** The redesigned schema for a widget, or null to keep its existing inspector. */
export function getInspectorSchema(
  widgetType: string | undefined,
): InspectorSchema | null {
  return (widgetType && WIDGET_SCHEMAS[widgetType]) || null;
}
