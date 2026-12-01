import {
  LayoutBackgroundConfig,
  LayoutBackgroundEffects,
  LayoutBackgroundPattern,
} from "@app/models/settings";
import {
  isCustomLayoutBackground,
  LayoutBackgroundPreset,
} from "@app/utils/layout-background.utils";

export const LAYOUT_BACKGROUND_FORM_DEFAULTS: Record<string, any> = {
  mode: "default",
  color: "#17253d",
  opacity: 100,
  gradientType: "linear",
  gradientStartColor: "#17253d",
  gradientCenterColor: "#2a3d61",
  gradientEndColor: "#17253d",
  gradientAngle: 90,
  gradientPosition: "center",
  gradientSpread: 15,
  imageUrl: "",
  imageFit: "cover",
  imagePosition: "center",
  imageOpacity: 100,
  tintColor: "",
  tintOpacity: 35,
  blendMode: "normal",
  letterboxScope: "viewport",
  effectBlur: 0,
  effectBrightness: 100,
  effectContrast: 100,
  effectSaturation: 100,
  effectVignetteIntensity: 0,
  effectVignetteColor: "#000000",
  effectPattern: "none",
  effectPatternOpacity: 25,
  effectPatternScale: 100,
  effectGlowPrimaryColor: "",
  effectGlowSecondaryColor: "",
  effectGlowIntensity: 35,
};

export function layoutBackgroundToFormSettings(
  bg?: LayoutBackgroundConfig | null,
): Record<string, any> {
  const e: LayoutBackgroundEffects = bg?.effects || {};
  return {
    mode: bg?.mode ?? "default",
    color: bg?.color ?? "#17253d",
    opacity: bg?.opacity ?? 100,
    gradientType: bg?.gradientType ?? "linear",
    gradientStartColor: bg?.gradientStartColor ?? "#17253d",
    gradientCenterColor: bg?.gradientCenterColor ?? "#2a3d61",
    gradientEndColor: bg?.gradientEndColor ?? "#17253d",
    gradientAngle: bg?.gradientAngle ?? 90,
    gradientPosition: bg?.gradientPosition ?? "center",
    gradientSpread: bg?.gradientSpread ?? 15,
    imageUrl: bg?.imageUrl ?? "",
    imageFit: bg?.imageFit ?? "cover",
    imagePosition: bg?.imagePosition ?? "center",
    imageOpacity: bg?.imageOpacity ?? 100,
    tintColor: bg?.tintColor ?? "",
    tintOpacity: bg?.tintOpacity ?? 35,
    blendMode: bg?.blendMode ?? "normal",
    letterboxScope: bg?.letterboxScope ?? "viewport",
    effectBlur: e.blur ?? 0,
    effectBrightness: e.brightness ?? 100,
    effectContrast: e.contrast ?? 100,
    effectSaturation: e.saturation ?? 100,
    effectVignetteIntensity: e.vignetteIntensity ?? 0,
    effectVignetteColor: e.vignetteColor ?? "#000000",
    effectPattern: e.pattern ?? "none",
    effectPatternOpacity: e.patternOpacity ?? 25,
    effectPatternScale: e.patternScale ?? 100,
    effectGlowPrimaryColor: e.glowPrimaryColor ?? "",
    effectGlowSecondaryColor: e.glowSecondaryColor ?? "",
    effectGlowIntensity: e.glowIntensity ?? 35,
  };
}

export function applyPresetToFormSettings(
  settings: Record<string, any>,
  preset: LayoutBackgroundPreset,
): void {
  const next = layoutBackgroundToFormSettings(preset.config);
  for (const key of Object.keys(LAYOUT_BACKGROUND_FORM_DEFAULTS)) {
    settings[key] = next[key];
  }
}

export function formSettingsToLayoutBackground(
  s: Record<string, any> | null | undefined,
): LayoutBackgroundConfig | undefined {
  if (!s) return undefined;
  const effects: LayoutBackgroundEffects = {};
  if ((s["effectBlur"] ?? 0) > 0) effects.blur = Number(s["effectBlur"]);
  if (
    s["effectBrightness"] !== undefined &&
    Number(s["effectBrightness"]) !== 100
  ) {
    effects.brightness = Number(s["effectBrightness"]);
  }
  if (
    s["effectContrast"] !== undefined &&
    Number(s["effectContrast"]) !== 100
  ) {
    effects.contrast = Number(s["effectContrast"]);
  }
  if (
    s["effectSaturation"] !== undefined &&
    Number(s["effectSaturation"]) !== 100
  ) {
    effects.saturation = Number(s["effectSaturation"]);
  }
  if ((s["effectVignetteIntensity"] ?? 0) > 0) {
    effects.vignetteIntensity = Number(s["effectVignetteIntensity"]);
    if (s["effectVignetteColor"]) {
      effects.vignetteColor = s["effectVignetteColor"];
    }
  }
  const pattern = s["effectPattern"] as LayoutBackgroundPattern | undefined;
  if (pattern && pattern !== "none") {
    effects.pattern = pattern;
    effects.patternOpacity = Number(s["effectPatternOpacity"] ?? 25);
    effects.patternScale = Number(s["effectPatternScale"] ?? 100);
  }
  if (s["effectGlowPrimaryColor"] || s["effectGlowSecondaryColor"]) {
    if (s["effectGlowPrimaryColor"]) {
      effects.glowPrimaryColor = s["effectGlowPrimaryColor"];
    }
    if (s["effectGlowSecondaryColor"]) {
      effects.glowSecondaryColor = s["effectGlowSecondaryColor"];
    }
    effects.glowIntensity = Number(s["effectGlowIntensity"] ?? 35);
  }

  const mode = s["mode"] || "default";
  const cfg: LayoutBackgroundConfig = {
    mode,
    ...(s["letterboxScope"] === "canvas" ? { letterboxScope: "canvas" } : {}),
    ...(Object.keys(effects).length > 0 ? { effects } : {}),
  };

  if (mode === "solid") {
    cfg.color = s["color"] ?? "#17253d";
    cfg.opacity = Number(s["opacity"] ?? 100);
  } else if (mode === "gradient") {
    cfg.gradientType = s["gradientType"] ?? "linear";
    cfg.gradientStartColor = s["gradientStartColor"] ?? "#17253d";
    cfg.gradientCenterColor = s["gradientCenterColor"] ?? "";
    cfg.gradientEndColor = s["gradientEndColor"] ?? "#17253d";
    cfg.gradientAngle = Number(s["gradientAngle"] ?? 90);
    cfg.gradientPosition = s["gradientPosition"] ?? "center";
    cfg.gradientSpread = Number(s["gradientSpread"] ?? 15);
    if (s["opacity"] !== undefined && Number(s["opacity"]) !== 100) {
      cfg.opacity = Number(s["opacity"]);
    }
  } else if (mode === "image") {
    cfg.color = s["color"] ?? "#06090e";
    cfg.opacity = Number(s["opacity"] ?? 100);
    cfg.imageUrl = s["imageUrl"] ?? "";
    cfg.imageFit = s["imageFit"] ?? "cover";
    cfg.imagePosition = s["imagePosition"] ?? "center";
    cfg.imageOpacity = Number(s["imageOpacity"] ?? 100);
    if (s["tintColor"]) {
      cfg.tintColor = s["tintColor"];
      cfg.tintOpacity = Number(s["tintOpacity"] ?? 35);
      cfg.blendMode = s["blendMode"] ?? "normal";
    }
  }

  return isCustomLayoutBackground(cfg) ? cfg : undefined;
}
