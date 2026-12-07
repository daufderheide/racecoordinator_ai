export type ClockMode = "digital" | "analog" | "both";
export type BothClockLayout = "stacked" | "side-by-side" | "overlay";
export type ClockHourFormat = "locale" | "12h" | "24h";
export type ClockDateFormat =
  | "short"
  | "medium"
  | "long"
  | "full"
  | "iso"
  | "numeric_us"
  | "numeric_eu"
  | "day_month"
  | "custom";
export type AnalogClockStyle =
  | "classic"
  | "modern"
  | "railway"
  | "chronograph"
  | "retro";
export type AnalogDialShape = "circle" | "rounded-square";
export type AnalogNumberStyle = "arabic" | "quarterly" | "roman" | "none";
export type AnalogTickStyle = "hours-and-minutes" | "hours" | "dots" | "none";
export type AnalogHandStyle = "classic" | "tapered" | "lollipop" | "skeleton";
export type SecondHandMotion = "tick" | "sweep";
export type DatePosition = "below" | "above" | "inline";

export interface ClockZonedParts {
  year: number;
  month: number;
  day: number;
  hours24: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
  weekdayShort: string;
  weekdayLong: string;
  monthShort: string;
  monthLong: string;
  dayPeriod: string;
  timezoneName: string;
  is12HourLocale: boolean;
}

export interface FormattedDigitalClock {
  hoursText: string;
  minutesText: string;
  secondsText: string;
  separator: string;
  showSeconds: boolean;
  amPmText: string;
  fullText: string;
}

export interface AnalogAngles {
  hourDeg: number;
  minuteDeg: number;
  secondDeg: number;
}

export interface DialNumeral {
  text: string;
  angleDeg: number;
  x: number;
  y: number;
}

export interface DialTick {
  index: number;
  isHour: boolean;
  angleDeg: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  cx: number;
  cy: number;
}

export const COMMON_TIMEZONE_OPTIONS: {
  value: string;
  labelKey?: string;
  label?: string;
}[] = [
  { value: "", labelKey: "UE_INSPECTOR_CLOCK_TZ_LOCAL" },
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "America / New York (ET)" },
  { value: "America/Chicago", label: "America / Chicago (CT)" },
  { value: "America/Denver", label: "America / Denver (MT)" },
  { value: "America/Los_Angeles", label: "America / Los Angeles (PT)" },
  { value: "America/Sao_Paulo", label: "America / São Paulo (BRT)" },
  { value: "Europe/London", label: "Europe / London (GMT/BST)" },
  { value: "Europe/Paris", label: "Europe / Paris (CET)" },
  { value: "Europe/Berlin", label: "Europe / Berlin (CET)" },
  { value: "Europe/Amsterdam", label: "Europe / Amsterdam (CET)" },
  { value: "Europe/Rome", label: "Europe / Rome (CET)" },
  { value: "Europe/Madrid", label: "Europe / Madrid (CET)" },
  { value: "Asia/Tokyo", label: "Asia / Tokyo (JST)" },
  { value: "Australia/Sydney", label: "Australia / Sydney (AEST)" },
  { value: "custom", labelKey: "UE_INSPECTOR_CLOCK_TZ_CUSTOM" },
];

const ROMAN_NUMERALS = [
  "XII",
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
];

/**
 * Validates and resolves the configured timezone (returning `undefined` for
 * local PC time, or a validated IANA timezone string).
 */
export function resolveTimeZone(
  timezone?: string,
  customTimezone?: string,
): string | undefined {
  const candidate =
    timezone === "custom"
      ? (customTimezone || "").trim()
      : (timezone || "").trim();
  if (!candidate) return undefined;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: candidate });
    return candidate;
  } catch {
    return undefined;
  }
}

function getPart(parts: Intl.DateTimeFormatPart[], type: string): string {
  return parts.find((p) => p.type === type)?.value || "";
}

/**
 * Extracts calendar, clock, and localized label parts for `date` in `timeZone`
 * (defaulting to the local PC timezone when `timeZone` is undefined).
 */
export function getClockZonedParts(
  date: Date,
  locale = "en-US",
  timeZone?: string,
): ClockZonedParts {
  const safeTz = resolveTimeZone(timeZone);
  const effectiveLocale = locale || "en-US";
  const tzOpt = safeTz ? { timeZone: safeTz } : {};

  const numParts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
    ...tzOpt,
  }).formatToParts(date);

  const localeTimeFmt = new Intl.DateTimeFormat(effectiveLocale, {
    hour: "numeric",
    minute: "numeric",
    ...tzOpt,
  });
  const is12HourLocale = Boolean(localeTimeFmt.resolvedOptions().hour12);

  const amPmParts = new Intl.DateTimeFormat(effectiveLocale, {
    hour: "numeric",
    hour12: true,
    ...tzOpt,
  }).formatToParts(date);

  const labelParts = new Intl.DateTimeFormat(effectiveLocale, {
    weekday: "short",
    month: "short",
    ...tzOpt,
  }).formatToParts(date);

  const longLabelParts = new Intl.DateTimeFormat(effectiveLocale, {
    weekday: "long",
    month: "long",
    ...tzOpt,
  }).formatToParts(date);

  let timezoneName = "";
  try {
    const tzParts = new Intl.DateTimeFormat(effectiveLocale, {
      timeZoneName: "short",
      ...tzOpt,
    }).formatToParts(date);
    timezoneName = getPart(tzParts, "timeZoneName");
  } catch {
    timezoneName = safeTz || "";
  }

  const rawHour = Number(getPart(numParts, "hour"));
  const hours24 = Number.isFinite(rawHour) ? rawHour % 24 : date.getHours();

  return {
    year: Number(getPart(numParts, "year")) || date.getFullYear(),
    month: Number(getPart(numParts, "month")) || date.getMonth() + 1,
    day: Number(getPart(numParts, "day")) || date.getDate(),
    hours24,
    minutes: Number(getPart(numParts, "minute")) || 0,
    seconds: Number(getPart(numParts, "second")) || 0,
    milliseconds: date.getMilliseconds(),
    weekdayShort: getPart(labelParts, "weekday"),
    weekdayLong: getPart(longLabelParts, "weekday"),
    monthShort: getPart(labelParts, "month"),
    monthLong: getPart(longLabelParts, "month"),
    dayPeriod: getPart(amPmParts, "dayPeriod") || (hours24 >= 12 ? "PM" : "AM"),
    timezoneName,
    is12HourLocale,
  };
}

export function formatDigitalClock(
  parts: ClockZonedParts,
  settings?: Record<string, any> | null,
): FormattedDigitalClock {
  const hourFormat = (settings?.["hourFormat"] || "locale") as ClockHourFormat;
  const use12Hour =
    hourFormat === "12h" || (hourFormat === "locale" && parts.is12HourLocale);
  const leadingZero = settings?.["leadingZeroHour"] !== false;
  const showSeconds = settings?.["showSeconds"] !== false;
  const showAmPm = use12Hour && settings?.["showAmPm"] !== false;
  const rawSep = settings?.["timeSeparator"];
  const separator =
    typeof rawSep === "string" && rawSep.length > 0 ? rawSep : ":";

  const displayHourNum = use12Hour ? parts.hours24 % 12 || 12 : parts.hours24;
  const hoursText = leadingZero
    ? String(displayHourNum).padStart(2, "0")
    : String(displayHourNum);
  const minutesText = String(parts.minutes).padStart(2, "0");
  const secondsText = String(parts.seconds).padStart(2, "0");
  const amPmText = showAmPm ? parts.dayPeriod : "";

  const timeCore = showSeconds
    ? `${hoursText}${separator}${minutesText}${separator}${secondsText}`
    : `${hoursText}${separator}${minutesText}`;
  const fullText = amPmText ? `${timeCore} ${amPmText}` : timeCore;

  return {
    hoursText,
    minutesText,
    secondsText,
    separator,
    showSeconds,
    amPmText,
    fullText,
  };
}

function formatCustomDatePattern(
  pattern: string,
  parts: ClockZonedParts,
): string {
  const pad2 = (n: number) => String(n).padStart(2, "0");
  return pattern.replace(
    /YYYY|YY|MMMM|MMM|MM|M|dddd|ddd|DDDD|DDD|DD|D/g,
    (token) => {
      switch (token) {
        case "YYYY":
          return String(parts.year);
        case "YY":
          return String(parts.year).slice(-2);
        case "MMMM":
          return parts.monthLong;
        case "MMM":
          return parts.monthShort;
        case "MM":
          return pad2(parts.month);
        case "M":
          return String(parts.month);
        case "dddd":
        case "DDDD":
          return parts.weekdayLong;
        case "ddd":
        case "DDD":
          return parts.weekdayShort;
        case "DD":
          return pad2(parts.day);
        case "D":
          return String(parts.day);
        default:
          return token;
      }
    },
  );
}

export function formatClockDate(
  date: Date,
  parts: ClockZonedParts,
  settings?: Record<string, any> | null,
  locale = "en-US",
  timeZone?: string,
): string {
  const format = (settings?.["dateFormat"] || "medium") as ClockDateFormat;
  const showWeekday = Boolean(settings?.["showWeekday"]);
  const effectiveLocale = locale || "en-US";
  const safeTz = resolveTimeZone(timeZone);
  const tzOpt = safeTz ? { timeZone: safeTz } : {};

  if (format === "custom") {
    return formatCustomDatePattern(
      String(settings?.["customDatePattern"] || "ddd, MMM D, YYYY"),
      parts,
    );
  }

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const withWeekday = (text: string) =>
    showWeekday && parts.weekdayShort ? `${parts.weekdayShort}, ${text}` : text;

  switch (format) {
    case "iso":
      return withWeekday(
        `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`,
      );
    case "numeric_us":
      return withWeekday(
        `${pad2(parts.month)}/${pad2(parts.day)}/${parts.year}`,
      );
    case "numeric_eu":
      return withWeekday(
        `${pad2(parts.day)}/${pad2(parts.month)}/${parts.year}`,
      );
    case "day_month":
      return new Intl.DateTimeFormat(effectiveLocale, {
        weekday: "short",
        month: "short",
        day: "numeric",
        ...tzOpt,
      }).format(date);
    case "full":
      return new Intl.DateTimeFormat(effectiveLocale, {
        dateStyle: "full",
        ...tzOpt,
      }).format(date);
    case "short":
      return new Intl.DateTimeFormat(
        effectiveLocale,
        showWeekday
          ? {
              weekday: "short",
              year: "2-digit",
              month: "numeric",
              day: "numeric",
              ...tzOpt,
            }
          : { dateStyle: "short", ...tzOpt },
      ).format(date);
    case "long":
      return new Intl.DateTimeFormat(effectiveLocale, {
        year: "numeric",
        month: "long",
        day: "numeric",
        ...(showWeekday ? { weekday: "short" } : {}),
        ...tzOpt,
      }).format(date);
    case "medium":
    default:
      return new Intl.DateTimeFormat(effectiveLocale, {
        year: "numeric",
        month: "short",
        day: "numeric",
        ...(showWeekday ? { weekday: "short" } : {}),
        ...tzOpt,
      }).format(date);
  }
}

export function computeAnalogAngles(
  parts: ClockZonedParts,
  sweep: boolean,
): AnalogAngles {
  const fracSec = sweep
    ? parts.seconds + parts.milliseconds / 1000
    : parts.seconds;
  const secondDeg = fracSec * 6;
  const minuteDeg = (parts.minutes + fracSec / 60) * 6;
  const hourDeg =
    ((parts.hours24 % 12) + parts.minutes / 60 + fracSec / 3600) * 30;
  return { hourDeg, minuteDeg, secondDeg };
}

export function getDialNumerals(
  style: AnalogNumberStyle,
  radius = 66,
): DialNumeral[] {
  if (style === "none") return [];
  const numerals: DialNumeral[] = [];
  for (let i = 0; i < 12; i++) {
    if (style === "quarterly" && i % 3 !== 0) continue;
    const angleDeg = i * 30;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const x = Math.round((100 + radius * Math.cos(rad)) * 100) / 100;
    const y = Math.round((100 + radius * Math.sin(rad)) * 100) / 100;
    const label =
      style === "roman" ? ROMAN_NUMERALS[i] : String(i === 0 ? 12 : i);
    numerals.push({ text: label, angleDeg, x, y });
  }
  return numerals;
}

export function getDialTicks(
  style: AnalogTickStyle,
  outerRadius = 90,
): DialTick[] {
  if (style === "none") return [];
  const ticks: DialTick[] = [];
  const step = style === "hours" ? 5 : 1;
  for (let i = 0; i < 60; i += step) {
    const isHour = i % 5 === 0;
    const angleDeg = i * 6;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const innerRadius =
      style === "dots"
        ? outerRadius - 4
        : isHour
          ? outerRadius - 10
          : outerRadius - 5;
    const dotRadius = outerRadius - 4;
    ticks.push({
      index: i,
      isHour,
      angleDeg,
      x1: Math.round((100 + innerRadius * Math.cos(rad)) * 100) / 100,
      y1: Math.round((100 + innerRadius * Math.sin(rad)) * 100) / 100,
      x2: Math.round((100 + outerRadius * Math.cos(rad)) * 100) / 100,
      y2: Math.round((100 + outerRadius * Math.sin(rad)) * 100) / 100,
      cx: Math.round((100 + dotRadius * Math.cos(rad)) * 100) / 100,
      cy: Math.round((100 + dotRadius * Math.sin(rad)) * 100) / 100,
    });
  }
  return ticks;
}
