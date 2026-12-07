import { MAX_WIDGET_FONT_SIZE } from "@app/components/ui-editor/ui-editor-constants";
import { InsetConfig } from "@app/models/settings";

export class LaneColumnInsetStyleHelper {
  public static getOrCreateInsetConfig(
    currentSettings: any,
    anchor: string,
  ): InsetConfig {
    if (!currentSettings["insetsConfig"]) {
      currentSettings["insetsConfig"] = {};
    }
    if (!currentSettings["insetsConfig"][anchor]) {
      currentSettings["insetsConfig"][anchor] = {};
    }
    return currentSettings["insetsConfig"][anchor];
  }

  public static getInsetDefaultHorizontalAlignment(
    anchor: string,
  ): "left" | "center" | "right" {
    if (
      anchor.endsWith("-left") ||
      anchor.startsWith("left") ||
      anchor.includes("left")
    ) {
      return "left";
    }
    if (
      anchor.endsWith("-right") ||
      anchor.startsWith("right") ||
      anchor.includes("right")
    ) {
      return "right";
    }
    return "center";
  }

  public static getInsetDefaultVerticalAlignment(
    anchor: string,
  ): "top" | "center" | "bottom" {
    if (
      anchor.startsWith("top-") ||
      anchor.startsWith("top") ||
      anchor.includes("top")
    ) {
      return "top";
    }
    if (
      anchor.startsWith("bottom-") ||
      anchor.startsWith("bottom") ||
      anchor.includes("bottom")
    ) {
      return "bottom";
    }
    return "center";
  }

  public static getInsetHorizontalAlignment(
    currentSettings: any,
    anchor: string,
  ): "left" | "center" | "right" {
    const cfg = currentSettings["insetsConfig"]?.[anchor];
    const val = cfg?.horizontalAlignment || cfg?.valueAlignment;
    if (val === "start" || val === "left") return "left";
    if (val === "end" || val === "right") return "right";
    if (val === "center") return "center";
    return LaneColumnInsetStyleHelper.getInsetDefaultHorizontalAlignment(
      anchor,
    );
  }

  public static setInsetHorizontalAlignment(
    currentSettings: any,
    anchor: string,
    val: "left" | "center" | "right",
  ): void {
    const cfg = LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    );
    cfg.horizontalAlignment = val;
    cfg.valueAlignment = val;
  }

  public static getInsetVerticalAlignment(
    currentSettings: any,
    anchor: string,
  ): "top" | "center" | "bottom" {
    const cfg = currentSettings["insetsConfig"]?.[anchor];
    const val = cfg?.verticalAlignment;
    if (val === "top" || val === "center" || val === "bottom") return val;
    return LaneColumnInsetStyleHelper.getInsetDefaultVerticalAlignment(anchor);
  }

  public static setInsetVerticalAlignment(
    currentSettings: any,
    anchor: string,
    val: "top" | "center" | "bottom",
  ): void {
    const cfg = LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    );
    cfg.verticalAlignment = val;
  }

  public static getInsetHorizontalOffset(
    currentSettings: any,
    anchor: string,
  ): number {
    const cfg = currentSettings["insetsConfig"]?.[anchor];
    return (
      Number(
        cfg?.horizontalOffset ?? currentSettings["insetHorizontalOffset"] ?? 0,
      ) || 0
    );
  }

  public static setInsetHorizontalOffset(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).horizontalOffset = Number(val) || 0;
  }

  public static getInsetVerticalOffset(
    currentSettings: any,
    anchor: string,
  ): number {
    const cfg = currentSettings["insetsConfig"]?.[anchor];
    return (
      Number(
        cfg?.verticalOffset ?? currentSettings["insetVerticalOffset"] ?? 0,
      ) || 0
    );
  }

  public static setInsetVerticalOffset(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).verticalOffset = Number(val) || 0;
  }

  public static getInsetFontWeight(
    currentSettings: any,
    anchor: string,
  ): string {
    const cfg = currentSettings["insetsConfig"]?.[anchor];
    return cfg?.fontWeight ?? currentSettings["insetFontWeight"] ?? "";
  }

  public static setInsetFontWeight(
    currentSettings: any,
    anchor: string,
    val: string,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).fontWeight = (val || "") as "" | "normal" | "bold";
  }

  public static getInsetFontStyle(
    currentSettings: any,
    anchor: string,
  ): string {
    const cfg = currentSettings["insetsConfig"]?.[anchor];
    return cfg?.fontStyle ?? currentSettings["insetFontStyle"] ?? "";
  }

  public static setInsetFontStyle(
    currentSettings: any,
    anchor: string,
    val: string,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).fontStyle = (val || "") as "" | "normal" | "italic";
  }

  public static getInsetLetterSpacing(
    currentSettings: any,
    anchor: string,
  ): number {
    const cfg = currentSettings["insetsConfig"]?.[anchor];
    return (
      Number(
        cfg?.letterSpacing ?? currentSettings["insetLetterSpacing"] ?? 0,
      ) || 0
    );
  }

  public static setInsetLetterSpacing(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).letterSpacing = Number(val) || 0;
  }

  public static getInsetTextTransform(
    currentSettings: any,
    anchor: string,
  ): string {
    const cfg = currentSettings["insetsConfig"]?.[anchor];
    return cfg?.textTransform ?? currentSettings["insetTextTransform"] ?? "";
  }

  public static setInsetTextTransform(
    currentSettings: any,
    anchor: string,
    val: string,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).textTransform = (val || "") as "" | "none" | "uppercase";
  }

  public static getInsetFontFamily(
    currentSettings: any,
    anchor: string,
  ): string {
    return (
      LaneColumnInsetStyleHelper.getOrCreateInsetConfig(currentSettings, anchor)
        .fontFamily ||
      currentSettings["insetFontFamily"] ||
      ""
    );
  }

  public static setInsetFontFamily(
    currentSettings: any,
    anchor: string,
    val: string,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).fontFamily = val;
  }

  public static getInsetFontSize(currentSettings: any, anchor: string): number {
    return (
      LaneColumnInsetStyleHelper.getOrCreateInsetConfig(currentSettings, anchor)
        .fontSize ??
      currentSettings["insetFontSize"] ??
      18
    );
  }

  public static setInsetFontSize(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).fontSize = Math.min(MAX_WIDGET_FONT_SIZE, Math.max(8, Number(val) || 18));
  }

  public static getInsetTextColor(
    currentSettings: any,
    anchor: string,
  ): string {
    return (
      LaneColumnInsetStyleHelper.getOrCreateInsetConfig(currentSettings, anchor)
        .textColor ||
      currentSettings["insetTextColor"] ||
      "#ffffff"
    );
  }

  public static setInsetTextColor(
    currentSettings: any,
    anchor: string,
    val: string,
  ): void {
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).textColor = val;
  }
}
