import { LaneColumnWidgetSettings } from "@app/models/settings";

export function getInsetDefaultAlignment(
  anchor: string,
): "left" | "center" | "right" {
  if (anchor.endsWith("-left") || anchor.startsWith("left")) return "left";
  if (anchor.endsWith("-right") || anchor.startsWith("right")) return "right";
  return "center";
}

export function getInsetDefaultVerticalAlignment(
  anchor: string,
): "top" | "center" | "bottom" {
  if (anchor.startsWith("top-") || anchor.startsWith("top")) return "top";
  if (anchor.startsWith("bottom-") || anchor.startsWith("bottom")) {
    return "bottom";
  }
  return "center";
}

export function resolveInsetHorizontalAlignment(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): "left" | "center" | "right" {
  const cfg = settings.insetsConfig?.[anchor];
  const val = cfg?.horizontalAlignment || cfg?.valueAlignment;
  if (val === "start" || val === "left") return "left";
  if (val === "end" || val === "right") return "right";
  if (val === "center") return "center";
  return getInsetDefaultAlignment(anchor);
}

export function resolveInsetVerticalAlignment(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): "top" | "center" | "bottom" {
  const cfg = settings.insetsConfig?.[anchor];
  const val = cfg?.verticalAlignment as string | undefined;
  if (val === "top" || val === "start") return "top";
  if (val === "center" || val === "middle") return "center";
  if (val === "bottom" || val === "end") return "bottom";
  return getInsetDefaultVerticalAlignment(anchor);
}

export function resolveInsetHorizontalOffset(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): number | null {
  const cfg = settings.insetsConfig?.[anchor];
  const raw =
    cfg?.horizontalOffset != null
      ? cfg.horizontalOffset
      : settings.insetHorizontalOffset;
  if (raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n !== 0 ? n : null;
}

export function resolveInsetVerticalOffset(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): number | null {
  const cfg = settings.insetsConfig?.[anchor];
  const raw =
    cfg?.verticalOffset != null
      ? cfg.verticalOffset
      : settings.insetVerticalOffset;
  if (raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n !== 0 ? n : null;
}

export function resolveInsetFontWeight(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): string | null {
  const cfg = settings.insetsConfig?.[anchor];
  if (cfg?.fontWeight) return cfg.fontWeight;
  if (settings.insetFontWeight) return settings.insetFontWeight;
  return null;
}

export function resolveInsetFontStyle(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): string | null {
  const cfg = settings.insetsConfig?.[anchor];
  if (cfg?.fontStyle) return cfg.fontStyle;
  if (settings.insetFontStyle) return settings.insetFontStyle;
  return null;
}

export function resolveInsetLetterSpacing(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): number | null {
  const cfg = settings.insetsConfig?.[anchor];
  const raw =
    cfg?.letterSpacing != null
      ? cfg.letterSpacing
      : settings.insetLetterSpacing;
  if (raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function resolveInsetTextTransform(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): string | null {
  const cfg = settings.insetsConfig?.[anchor];
  if (cfg?.textTransform) return cfg.textTransform;
  if (settings.insetTextTransform) return settings.insetTextTransform;
  return null;
}

export function resolveInsetJustifyContent(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): string {
  const align = resolveInsetHorizontalAlignment(settings, anchor);
  if (align === "left") return "flex-start";
  if (align === "right") return "flex-end";
  return "center";
}

export function resolveInsetAlignItems(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): string {
  const align = resolveInsetVerticalAlignment(settings, anchor);
  if (align === "top") return "flex-start";
  if (align === "bottom") return "flex-end";
  return "center";
}

export function resolveInsetObjectPosition(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): string {
  const h = resolveInsetHorizontalAlignment(settings, anchor);
  const v = resolveInsetVerticalAlignment(settings, anchor);
  return `${h} ${v}`;
}

export function hasSideInsets(
  insets: Record<string, string> | undefined,
  side: "top" | "bottom" | "left" | "right",
  suppressed = false,
): boolean {
  if (suppressed || !insets) return false;
  if (side === "top") {
    return Boolean(
      insets["top-left"] || insets["top-center"] || insets["top-right"],
    );
  }
  if (side === "bottom") {
    return Boolean(
      insets["bottom-left"] ||
      insets["bottom-center"] ||
      insets["bottom-right"],
    );
  }
  if (side === "left") {
    return Boolean(insets["top-left"] || insets["bottom-left"]);
  }
  return Boolean(insets["top-right"] || insets["bottom-right"]);
}
