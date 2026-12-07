import { COMMON_TIMEZONE_OPTIONS } from "@app/components/raceday/components/raceday-clock/clock-format.utils";
import { InspectorSchema } from "@app/components/ui-editor/inspector-kit/inspector-schema";

import { frameFolder, layoutFolder, textPart } from "./common";

const hasDigital = (s: Record<string, any>) => s["clockMode"] !== "analog";
const hasAnalog = (s: Record<string, any>) =>
  s["clockMode"] === "analog" || s["clockMode"] === "both";
const isBoth = (s: Record<string, any>) => s["clockMode"] === "both";
const isDateShown = (s: Record<string, any>) => s["showDate"] === true;

const frame = frameFolder();
const shadowGroup = frame.groups.find(
  (g) => g.titleKey === "UE_KIT_GROUP_SHADOW",
);
if (shadowGroup) {
  shadowGroup.fields.push({
    id: "clockInnerShadow",
    type: "switch",
    key: "clockInnerShadow",
    labelKey: "UE_INSPECTOR_CLOCK_INNER_SHADOW",
    default: false,
    searchTerms: "inner shadow inset edge flat",
  });
}

export const clockSchema: InspectorSchema = {
  widgetType: "clock",
  icon: "schedule",
  folders: [
    {
      id: "content",
      groups: [
        {
          titleKey: "UE_INSPECTOR_CLOCK_DISPLAY_GROUP",
          fields: [
            {
              id: "clockMode",
              type: "segment",
              key: "clockMode",
              labelKey: "UE_INSPECTOR_CLOCK_MODE",
              default: "digital",
              searchTerms: "digital analog both clock dial style mode",
              options: [
                {
                  value: "digital",
                  labelKey: "UE_INSPECTOR_CLOCK_MODE_DIGITAL",
                },
                {
                  value: "analog",
                  labelKey: "UE_INSPECTOR_CLOCK_MODE_ANALOG",
                },
                { value: "both", labelKey: "UE_INSPECTOR_CLOCK_MODE_BOTH" },
              ],
            },
            {
              id: "bothLayout",
              type: "segment",
              key: "bothLayout",
              labelKey: "UE_INSPECTOR_CLOCK_BOTH_LAYOUT",
              default: "stacked",
              visibleWhen: isBoth,
              searchTerms: "stacked side-by-side overlay layout both",
              options: [
                {
                  value: "stacked",
                  labelKey: "UE_INSPECTOR_CLOCK_BOTH_STACKED",
                },
                {
                  value: "side-by-side",
                  labelKey: "UE_INSPECTOR_CLOCK_BOTH_SIDE_BY_SIDE",
                },
                {
                  value: "overlay",
                  labelKey: "UE_INSPECTOR_CLOCK_BOTH_OVERLAY",
                },
              ],
            },
            {
              id: "timezone",
              type: "select",
              key: "timezone",
              labelKey: "UE_INSPECTOR_CLOCK_TIMEZONE",
              default: "",
              searchTerms: "timezone utc local pc time zone",
              options: COMMON_TIMEZONE_OPTIONS,
            },
            {
              id: "customTimezone",
              type: "text",
              key: "customTimezone",
              labelKey: "UE_INSPECTOR_CLOCK_CUSTOM_TIMEZONE",
              helpKey: "UE_INSPECTOR_CLOCK_CUSTOM_TIMEZONE_HINT",
              placeholder: "America/New_York",
              maxLength: 60,
              default: "",
              visibleWhen: (s) => s["timezone"] === "custom",
              searchTerms: "iana custom timezone",
            },
            {
              id: "showTimezoneLabel",
              type: "switch",
              key: "showTimezoneLabel",
              labelKey: "UE_INSPECTOR_CLOCK_SHOW_TIMEZONE",
              default: false,
              searchTerms: "timezone abbreviation label est utc",
            },
          ],
        },
        {
          titleKey: "UE_INSPECTOR_CLOCK_DIGITAL_GROUP",
          fields: [
            {
              id: "hourFormat",
              type: "segment",
              key: "hourFormat",
              labelKey: "UE_INSPECTOR_CLOCK_HOUR_FORMAT",
              default: "locale",
              visibleWhen: hasDigital,
              searchTerms: "12h 24h military am pm format",
              options: [
                {
                  value: "locale",
                  labelKey: "UE_INSPECTOR_CLOCK_HOUR_AUTO",
                },
                { value: "12h", labelKey: "UE_INSPECTOR_CLOCK_HOUR_12" },
                { value: "24h", labelKey: "UE_INSPECTOR_CLOCK_HOUR_24" },
              ],
            },
            {
              id: "showSeconds",
              type: "switch",
              key: "showSeconds",
              labelKey: "UE_INSPECTOR_CLOCK_SHOW_SECONDS",
              default: true,
              visibleWhen: hasDigital,
              searchTerms: "seconds ss hh:mm:ss",
            },
            {
              id: "leadingZeroHour",
              type: "switch",
              key: "leadingZeroHour",
              labelKey: "UE_INSPECTOR_CLOCK_LEADING_ZERO",
              default: true,
              visibleWhen: hasDigital,
              searchTerms: "pad leading zero 09 9",
            },
            {
              id: "showAmPm",
              type: "switch",
              key: "showAmPm",
              labelKey: "UE_INSPECTOR_CLOCK_SHOW_AM_PM",
              default: true,
              visibleWhen: (s) => hasDigital(s) && s["hourFormat"] !== "24h",
              searchTerms: "am pm meridiem indicator",
            },
            {
              id: "timeSeparator",
              type: "segment",
              key: "timeSeparator",
              labelKey: "UE_INSPECTOR_CLOCK_SEPARATOR",
              default: ":",
              visibleWhen: hasDigital,
              searchTerms: "colon dot separator",
              options: [
                { value: ":", label: ":" },
                { value: ".", label: "." },
                { value: " ", labelKey: "UE_INSPECTOR_CLOCK_SEP_SPACE" },
              ],
            },
            {
              id: "blinkSeparator",
              type: "switch",
              key: "blinkSeparator",
              labelKey: "UE_INSPECTOR_CLOCK_BLINK_SEPARATOR",
              default: false,
              visibleWhen: hasDigital,
              searchTerms: "blink pulse colon flash",
            },
            {
              id: "tabularDigits",
              type: "switch",
              key: "tabularDigits",
              labelKey: "UE_INSPECTOR_CLOCK_TABULAR_DIGITS",
              default: true,
              visibleWhen: hasDigital,
              searchTerms: "monospace tabular numbers jitter",
            },
            {
              id: "digitalGlow",
              type: "switch",
              key: "digitalGlow",
              labelKey: "UE_INSPECTOR_CLOCK_DIGITAL_GLOW",
              default: false,
              visibleWhen: hasDigital,
              searchTerms: "glow neon led shine digits",
            },
          ],
        },
        {
          titleKey: "UE_INSPECTOR_CLOCK_DATE_GROUP",
          fields: [
            {
              id: "showDate",
              type: "switch",
              key: "showDate",
              labelKey: "UE_INSPECTOR_CLOCK_SHOW_DATE",
              default: false,
              searchTerms: "date calendar day month year",
            },
            {
              id: "datePosition",
              type: "segment",
              key: "datePosition",
              labelKey: "UE_INSPECTOR_CLOCK_DATE_POSITION",
              default: "below",
              visibleWhen: isDateShown,
              searchTerms: "date position above below inline",
              options: [
                {
                  value: "below",
                  labelKey: "UE_INSPECTOR_CLOCK_DATE_BELOW",
                },
                {
                  value: "above",
                  labelKey: "UE_INSPECTOR_CLOCK_DATE_ABOVE",
                },
                {
                  value: "inline",
                  labelKey: "UE_INSPECTOR_CLOCK_DATE_INLINE",
                },
              ],
            },
            {
              id: "dateFormat",
              type: "select",
              key: "dateFormat",
              labelKey: "UE_INSPECTOR_CLOCK_DATE_FORMAT",
              default: "medium",
              visibleWhen: isDateShown,
              searchTerms: "date format iso short medium long full pattern",
              options: [
                { value: "short", labelKey: "UE_INSPECTOR_CLOCK_DATE_SHORT" },
                {
                  value: "medium",
                  labelKey: "UE_INSPECTOR_CLOCK_DATE_MEDIUM",
                },
                { value: "long", labelKey: "UE_INSPECTOR_CLOCK_DATE_LONG" },
                { value: "full", labelKey: "UE_INSPECTOR_CLOCK_DATE_FULL" },
                { value: "iso", label: "YYYY-MM-DD" },
                { value: "numeric_us", label: "MM/DD/YYYY" },
                { value: "numeric_eu", label: "DD/MM/YYYY" },
                {
                  value: "day_month",
                  labelKey: "UE_INSPECTOR_CLOCK_DATE_DAY_MONTH",
                },
                {
                  value: "custom",
                  labelKey: "UE_INSPECTOR_CLOCK_DATE_CUSTOM",
                },
              ],
            },
            {
              id: "customDatePattern",
              type: "text",
              key: "customDatePattern",
              labelKey: "UE_INSPECTOR_CLOCK_CUSTOM_DATE_PATTERN",
              helpKey: "UE_INSPECTOR_CLOCK_CUSTOM_DATE_PATTERN_HINT",
              placeholder: "ddd, MMM D, YYYY",
              maxLength: 50,
              default: "ddd, MMM D, YYYY",
              visibleWhen: (s) =>
                isDateShown(s) && s["dateFormat"] === "custom",
              searchTerms: "custom date pattern format tokens",
            },
            {
              id: "showWeekday",
              type: "switch",
              key: "showWeekday",
              labelKey: "UE_INSPECTOR_CLOCK_SHOW_WEEKDAY",
              default: false,
              visibleWhen: (s) =>
                isDateShown(s) &&
                s["dateFormat"] !== "full" &&
                s["dateFormat"] !== "day_month" &&
                s["dateFormat"] !== "custom",
              searchTerms: "weekday day of week monday tuesday",
            },
          ],
        },
        {
          titleKey: "UE_INSPECTOR_CLOCK_ANALOG_DIAL_GROUP",
          fields: [
            {
              id: "analogStyle",
              type: "select",
              key: "analogStyle",
              labelKey: "UE_INSPECTOR_CLOCK_ANALOG_STYLE",
              default: "classic",
              visibleWhen: hasAnalog,
              searchTerms:
                "analog preset classic modern railway chronograph retro",
              options: [
                {
                  value: "classic",
                  labelKey: "UE_INSPECTOR_CLOCK_STYLE_CLASSIC",
                },
                {
                  value: "modern",
                  labelKey: "UE_INSPECTOR_CLOCK_STYLE_MODERN",
                },
                {
                  value: "railway",
                  labelKey: "UE_INSPECTOR_CLOCK_STYLE_RAILWAY",
                },
                {
                  value: "chronograph",
                  labelKey: "UE_INSPECTOR_CLOCK_STYLE_CHRONOGRAPH",
                },
                {
                  value: "retro",
                  labelKey: "UE_INSPECTOR_CLOCK_STYLE_RETRO",
                },
              ],
            },
            {
              id: "dialShape",
              type: "segment",
              key: "dialShape",
              labelKey: "UE_INSPECTOR_CLOCK_DIAL_SHAPE",
              default: "circle",
              visibleWhen: hasAnalog,
              searchTerms: "shape circle round square squircle",
              options: [
                {
                  value: "circle",
                  labelKey: "UE_INSPECTOR_CLOCK_SHAPE_CIRCLE",
                },
                {
                  value: "rounded-square",
                  labelKey: "UE_INSPECTOR_CLOCK_SHAPE_SQUARE",
                },
              ],
            },
            {
              id: "numberStyle",
              type: "select",
              key: "numberStyle",
              labelKey: "UE_INSPECTOR_CLOCK_NUMBER_STYLE",
              default: "arabic",
              visibleWhen: hasAnalog,
              searchTerms: "numbers numerals arabic roman quarterly none",
              options: [
                {
                  value: "arabic",
                  labelKey: "UE_INSPECTOR_CLOCK_NUMBERS_ARABIC",
                },
                {
                  value: "quarterly",
                  labelKey: "UE_INSPECTOR_CLOCK_NUMBERS_QUARTERLY",
                },
                {
                  value: "roman",
                  labelKey: "UE_INSPECTOR_CLOCK_NUMBERS_ROMAN",
                },
                {
                  value: "none",
                  labelKey: "UE_INSPECTOR_CLOCK_NUMBERS_NONE",
                },
              ],
            },
            {
              id: "tickStyle",
              type: "select",
              key: "tickStyle",
              labelKey: "UE_INSPECTOR_CLOCK_TICK_STYLE",
              default: "hours-and-minutes",
              visibleWhen: hasAnalog,
              searchTerms: "ticks markers indices dots minutes hours",
              options: [
                {
                  value: "hours-and-minutes",
                  labelKey: "UE_INSPECTOR_CLOCK_TICKS_ALL",
                },
                {
                  value: "hours",
                  labelKey: "UE_INSPECTOR_CLOCK_TICKS_HOURS",
                },
                {
                  value: "dots",
                  labelKey: "UE_INSPECTOR_CLOCK_TICKS_DOTS",
                },
                {
                  value: "none",
                  labelKey: "UE_INSPECTOR_CLOCK_TICKS_NONE",
                },
              ],
            },
            {
              id: "showInnerRing",
              type: "switch",
              key: "showInnerRing",
              labelKey: "UE_INSPECTOR_CLOCK_SHOW_INNER_RING",
              default: true,
              visibleWhen: hasAnalog,
              searchTerms: "inner ring circle dial",
            },
            {
              id: "dialBorderWidth",
              type: "stepper",
              key: "dialBorderWidth",
              labelKey: "UE_INSPECTOR_CLOCK_DIAL_BORDER_WIDTH",
              default: 3,
              min: 0,
              max: 16,
              unit: "px",
              visibleWhen: hasAnalog,
              searchTerms: "dial bezel border thickness",
            },
            {
              id: "dialFaceColor",
              type: "color",
              key: "dialFaceColor",
              labelKey: "UE_INSPECTOR_CLOCK_DIAL_FACE_COLOR",
              placeholder: "#0f172a",
              allowTransparent: true,
              default: "",
              visibleWhen: hasAnalog,
              searchTerms: "dial face background colour color",
            },
            {
              id: "dialBorderColor",
              type: "color",
              key: "dialBorderColor",
              labelKey: "UE_INSPECTOR_CLOCK_DIAL_BORDER_COLOR",
              placeholder: "#94a3b8",
              default: "",
              visibleWhen: hasAnalog,
              searchTerms: "dial rim bezel colour color",
            },
            {
              id: "dialTickColor",
              type: "color",
              key: "dialTickColor",
              labelKey: "UE_INSPECTOR_CLOCK_DIAL_TICK_COLOR",
              placeholder: "#e2e8f0",
              default: "",
              visibleWhen: (s) => hasAnalog(s) && s["tickStyle"] !== "none",
              searchTerms: "tick marker colour color",
            },
          ],
        },
        {
          titleKey: "UE_INSPECTOR_CLOCK_ANALOG_HANDS_GROUP",
          fields: [
            {
              id: "handStyle",
              type: "select",
              key: "handStyle",
              labelKey: "UE_INSPECTOR_CLOCK_HAND_STYLE",
              default: "tapered",
              visibleWhen: hasAnalog,
              searchTerms: "hands style tapered classic lollipop skeleton",
              options: [
                {
                  value: "tapered",
                  labelKey: "UE_INSPECTOR_CLOCK_HAND_TAPERED",
                },
                {
                  value: "classic",
                  labelKey: "UE_INSPECTOR_CLOCK_HAND_CLASSIC",
                },
                {
                  value: "lollipop",
                  labelKey: "UE_INSPECTOR_CLOCK_HAND_LOLLIPOP",
                },
                {
                  value: "skeleton",
                  labelKey: "UE_INSPECTOR_CLOCK_HAND_SKELETON",
                },
              ],
            },
            {
              id: "showAnalogSeconds",
              type: "switch",
              key: "showAnalogSeconds",
              labelKey: "UE_INSPECTOR_CLOCK_SHOW_ANALOG_SECONDS",
              default: true,
              visibleWhen: hasAnalog,
              searchTerms: "second hand analog",
            },
            {
              id: "secondHandMotion",
              type: "segment",
              key: "secondHandMotion",
              labelKey: "UE_INSPECTOR_CLOCK_SECOND_MOTION",
              default: "tick",
              visibleWhen: (s) =>
                hasAnalog(s) && s["showAnalogSeconds"] !== false,
              searchTerms: "sweep smooth tick quartz movement",
              options: [
                {
                  value: "tick",
                  labelKey: "UE_INSPECTOR_CLOCK_MOTION_TICK",
                },
                {
                  value: "sweep",
                  labelKey: "UE_INSPECTOR_CLOCK_MOTION_SWEEP",
                },
              ],
            },
            {
              id: "showCenterCap",
              type: "switch",
              key: "showCenterCap",
              labelKey: "UE_INSPECTOR_CLOCK_SHOW_CENTER_CAP",
              default: true,
              visibleWhen: hasAnalog,
              searchTerms: "center pin cap pivot",
            },
            {
              id: "analogShadow",
              type: "switch",
              key: "analogShadow",
              labelKey: "UE_INSPECTOR_CLOCK_ANALOG_SHADOW",
              default: true,
              visibleWhen: hasAnalog,
              searchTerms: "hands drop shadow depth",
            },
            {
              id: "hourHandColor",
              type: "color",
              key: "hourHandColor",
              labelKey: "UE_INSPECTOR_CLOCK_HOUR_HAND_COLOR",
              placeholder: "#f8fafc",
              default: "",
              visibleWhen: hasAnalog,
              searchTerms: "hour hand colour color",
            },
            {
              id: "minuteHandColor",
              type: "color",
              key: "minuteHandColor",
              labelKey: "UE_INSPECTOR_CLOCK_MINUTE_HAND_COLOR",
              placeholder: "#e2e8f0",
              default: "",
              visibleWhen: hasAnalog,
              searchTerms: "minute hand colour color",
            },
            {
              id: "secondHandColor",
              type: "color",
              key: "secondHandColor",
              labelKey: "UE_INSPECTOR_CLOCK_SECOND_HAND_COLOR",
              placeholder: "#ef4444",
              default: "#ef4444",
              visibleWhen: (s) =>
                hasAnalog(s) && s["showAnalogSeconds"] !== false,
              searchTerms: "second hand colour color",
            },
            {
              id: "centerCapColor",
              type: "color",
              key: "centerCapColor",
              labelKey: "UE_INSPECTOR_CLOCK_CENTER_CAP_COLOR",
              placeholder: "#f8fafc",
              default: "",
              visibleWhen: (s) => hasAnalog(s) && s["showCenterCap"] !== false,
              searchTerms: "center cap colour color",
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
            textPart("time", "UE_KIT_PART_TIME", "time", {
              aligned: true,
              verticalAligned: true,
              styled: true,
              sample: "14:05:09",
              defaultColor: "#f8fafc",
              visibleWhen: hasDigital,
            }),
            textPart("ampm", "UE_INSPECTOR_CLOCK_PART_AMPM", "ampm", {
              styled: true,
              sample: "PM",
              defaultColor: "#cbd5e1",
              sizeMin: 8,
              visibleWhen: (s) =>
                hasDigital(s) &&
                s["hourFormat"] !== "24h" &&
                s["showAmPm"] !== false,
            }),
            textPart("date", "UE_INSPECTOR_CLOCK_PART_DATE", "date", {
              aligned: true,
              verticalAligned: true,
              styled: true,
              sample: "Dec 6, 2026",
              defaultColor: "#cbd5e1",
              sizeMin: 8,
              visibleWhen: isDateShown,
            }),
            textPart(
              "timezoneText",
              "UE_INSPECTOR_CLOCK_PART_TIMEZONE",
              "timezone",
              {
                styled: true,
                sample: "UTC",
                defaultColor: "#94a3b8",
                sizeMin: 8,
                visibleWhen: (s) => s["showTimezoneLabel"] === true,
              },
            ),
            textPart(
              "analogNumber",
              "UE_INSPECTOR_CLOCK_PART_ANALOG_NUMBERS",
              "analogNumber",
              {
                styled: true,
                sample: "12",
                defaultColor: "#f8fafc",
                sizeMin: 6,
                visibleWhen: (s) =>
                  hasAnalog(s) && (s["numberStyle"] || "arabic") !== "none",
              },
            ),
          ],
        },
      ],
    },
    frame,
    layoutFolder(),
  ],
};
