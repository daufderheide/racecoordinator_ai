import {
  LayoutBackgroundConfig,
  LayoutBackgroundEffects,
  LayoutBackgroundPattern,
  ResultsLayoutPurpose,
} from "@app/models/settings";
import { withOpacity } from "@app/utils/widget-style.utils";

export const DEFAULT_RACEDAY_BACKGROUND_GRADIENT =
  "linear-gradient(90deg, #17253d 35%, #2a3d61 50%, #17253d 65%)";

export const DEFAULT_RESULTS_BACKGROUND_IMAGE =
  "radial-gradient(circle at center, rgba(13, 21, 30, 0.25) 0%, rgba(6, 9, 14, 0.65) 100%), url('/assets/images/race_results_bg.png')";

export type LayoutBackgroundDefaultVariant =
  | "raceday"
  | "driver-view"
  | "driver-station";

export interface LayoutBackgroundPreset {
  id: string;
  labelKey: string;
  previewCss: string;
  config: LayoutBackgroundConfig;
}

export interface ResolvedLayoutBackgroundLayers {
  isDefaultMode: boolean;
  isCustom: boolean;
  isTransparent: boolean;
  hostBackgroundColor: string | null;
  baseStyle: Record<string, string>;
  tintStyle: Record<string, string> | null;
  glowStyle: Record<string, string> | null;
  patternStyle: Record<string, string> | null;
  vignetteStyle: Record<string, string> | null;
}

export const LAYOUT_BACKGROUND_PRESETS: LayoutBackgroundPreset[] = [
  {
    id: "rc-classic",
    labelKey: "LE_BG_PRESET_RC_CLASSIC",
    previewCss: DEFAULT_RACEDAY_BACKGROUND_GRADIENT,
    config: { mode: "default", effects: {} },
  },
  {
    id: "carbon-pit",
    labelKey: "LE_BG_PRESET_CARBON",
    previewCss: "radial-gradient(circle at 50% 30%, #1e293b 0%, #090d16 100%)",
    config: {
      mode: "gradient",
      gradientType: "radial",
      gradientStartColor: "#1e293b",
      gradientCenterColor: "",
      gradientEndColor: "#090d16",
      gradientPosition: "50% 30%",
      effects: {
        pattern: "carbon",
        patternOpacity: 45,
        patternScale: 100,
        vignetteIntensity: 45,
        vignetteColor: "#000000",
      },
    },
  },
  {
    id: "cyber-neon",
    labelKey: "LE_BG_PRESET_CYBER",
    previewCss:
      "radial-gradient(circle at 18% 25%, rgba(56, 189, 248, 0.35), transparent 50%), radial-gradient(circle at 82% 75%, rgba(168, 85, 247, 0.35), transparent 50%), linear-gradient(135deg, #060914 0%, #111c33 100%)",
    config: {
      mode: "gradient",
      gradientType: "linear",
      gradientAngle: 135,
      gradientStartColor: "#060914",
      gradientCenterColor: "#111c33",
      gradientEndColor: "#090d16",
      gradientSpread: 25,
      effects: {
        pattern: "grid",
        patternOpacity: 25,
        patternScale: 100,
        glowPrimaryColor: "#38bdf8",
        glowSecondaryColor: "#a855f7",
        glowIntensity: 45,
        vignetteIntensity: 35,
        vignetteColor: "#000000",
      },
    },
  },
  {
    id: "crimson-apex",
    labelKey: "LE_BG_PRESET_CRIMSON",
    previewCss:
      "linear-gradient(125deg, #2b090e 0%, #7f1d1d 50%, #140407 100%)",
    config: {
      mode: "gradient",
      gradientType: "linear",
      gradientAngle: 125,
      gradientStartColor: "#1c060a",
      gradientCenterColor: "#7f1d1d",
      gradientEndColor: "#140407",
      gradientSpread: 25,
      effects: {
        pattern: "stripes",
        patternOpacity: 22,
        patternScale: 100,
        vignetteIntensity: 55,
        vignetteColor: "#000000",
      },
    },
  },
  {
    id: "emerald-track",
    labelKey: "LE_BG_PRESET_EMERALD",
    previewCss:
      "linear-gradient(135deg, #041d17 0%, #065f46 50%, #031510 100%)",
    config: {
      mode: "gradient",
      gradientType: "linear",
      gradientAngle: 135,
      gradientStartColor: "#041d17",
      gradientCenterColor: "#065f46",
      gradientEndColor: "#031510",
      gradientSpread: 22,
      effects: {
        pattern: "dots",
        patternOpacity: 28,
        patternScale: 100,
        glowPrimaryColor: "#10b981",
        glowSecondaryColor: "",
        glowIntensity: 30,
        vignetteIntensity: 45,
        vignetteColor: "#000000",
      },
    },
  },
  {
    id: "checkered-slate",
    labelKey: "LE_BG_PRESET_CHECKERED",
    previewCss: "linear-gradient(180deg, #18181b 0%, #09090b 100%)",
    config: {
      mode: "gradient",
      gradientType: "linear",
      gradientAngle: 180,
      gradientStartColor: "#1f2937",
      gradientCenterColor: "",
      gradientEndColor: "#09090b",
      effects: {
        pattern: "checkered",
        patternOpacity: 16,
        patternScale: 120,
        vignetteIntensity: 60,
        vignetteColor: "#000000",
      },
    },
  },
  {
    id: "midnight-solid",
    labelKey: "LE_BG_PRESET_MIDNIGHT",
    previewCss: "#06090e",
    config: {
      mode: "solid",
      color: "#06090e",
      opacity: 100,
      effects: {},
    },
  },
  {
    id: "transparent",
    labelKey: "UE_KIT_TRANSPARENT",
    previewCss:
      "repeating-conic-gradient(#334155 0% 25%, #1e293b 0% 50%) 50% / 16px 16px",
    config: {
      mode: "solid",
      color: "transparent",
      opacity: 0,
      effects: {},
    },
  },
];

function hasActiveEffects(effects?: LayoutBackgroundEffects): boolean {
  if (!effects) return false;
  return Boolean(
    (effects.blur ?? 0) > 0 ||
    (effects.brightness !== undefined && effects.brightness !== 100) ||
    (effects.contrast !== undefined && effects.contrast !== 100) ||
    (effects.saturation !== undefined && effects.saturation !== 100) ||
    (effects.vignetteIntensity ?? 0) > 0 ||
    (effects.pattern && effects.pattern !== "none") ||
    ((effects.glowPrimaryColor || effects.glowSecondaryColor) &&
      (effects.glowIntensity ?? 35) > 0),
  );
}

export function isCustomLayoutBackground(
  bg?: LayoutBackgroundConfig | null,
): boolean {
  if (!bg) return false;
  const mode = bg.mode || "default";
  return mode !== "default" || hasActiveEffects(bg.effects);
}

export function isResultsDefaultBackgroundActive(
  bg: LayoutBackgroundConfig | null | undefined,
  purpose?: ResultsLayoutPurpose | null,
): boolean {
  return Boolean(purpose) && !isCustomLayoutBackground(bg);
}

export function resolveLayoutBackgroundAssetUrl(
  url: string | undefined,
  serverUrl?: string | null,
): string {
  const raw = (url || "").trim();
  if (!raw) return "";
  if (
    raw.startsWith("http://") ||
    raw.startsWith("https://") ||
    raw.startsWith("data:") ||
    raw.startsWith("blob:")
  ) {
    return raw;
  }
  const normalized = raw.startsWith("/") ? raw.slice(1) : raw;
  if (normalized.startsWith("assets/images/")) {
    return `/${normalized}`;
  }
  if (raw.startsWith("/assets/")) {
    const cleanServer = serverUrl?.replace(/\/$/, "");
    return cleanServer ? `${cleanServer}${raw}` : raw;
  }
  if (raw.startsWith("assets/")) {
    const cleanServer = serverUrl?.replace(/\/$/, "");
    return cleanServer ? `${cleanServer}/${raw}` : `/${raw}`;
  }
  return raw;
}

export function buildLayoutGradientCss(bg: LayoutBackgroundConfig): string {
  const start = bg.gradientStartColor || "#17253d";
  const center = (bg.gradientCenterColor || "").trim();
  const end = bg.gradientEndColor || "#17253d";
  const spread = Math.min(Math.max(Number(bg.gradientSpread ?? 15), 2), 48);
  const type = bg.gradientType || "linear";
  const angle = Number.isFinite(Number(bg.gradientAngle))
    ? Number(bg.gradientAngle)
    : 90;
  const position = bg.gradientPosition || "center";

  const stops = center
    ? `${start} ${50 - spread}%, ${center} 50%, ${end} ${50 + spread}%`
    : `${start} 0%, ${end} 100%`;

  if (type === "radial") {
    return `radial-gradient(circle at ${position}, ${stops})`;
  }
  if (type === "conic") {
    return `conic-gradient(from ${angle}deg at ${position}, ${stops})`;
  }
  return `linear-gradient(${angle}deg, ${stops})`;
}

export function buildLayoutPatternLayer(
  pattern: LayoutBackgroundPattern | undefined,
  opacity: number | undefined,
  scale: number | undefined,
): Record<string, string> | null {
  if (!pattern || pattern === "none") return null;
  const alpha = Math.min(Math.max(Number(opacity ?? 25), 0), 100) / 100;
  if (alpha <= 0) return null;
  const scalePct = Math.min(Math.max(Number(scale ?? 100), 25), 400) / 100;

  let backgroundImage = "";
  let backgroundSize = "";
  switch (pattern) {
    case "grid": {
      const cell = Math.round(32 * scalePct);
      backgroundImage =
        "linear-gradient(to right, rgba(255, 255, 255, 0.28) 1px, transparent 1px), " +
        "linear-gradient(to bottom, rgba(255, 255, 255, 0.28) 1px, transparent 1px)";
      backgroundSize = `${cell}px ${cell}px`;
      break;
    }
    case "carbon": {
      const tile = Math.round(12 * scalePct);
      backgroundImage =
        "linear-gradient(27deg, rgba(255, 255, 255, 0.14) 5px, transparent 5px), " +
        "linear-gradient(207deg, rgba(255, 255, 255, 0.14) 5px, transparent 5px), " +
        "linear-gradient(27deg, rgba(0, 0, 0, 0.38) 5px, transparent 5px), " +
        "linear-gradient(207deg, rgba(0, 0, 0, 0.38) 5px, transparent 5px)";
      backgroundSize = `${tile * 2}px ${tile * 2}px`;
      break;
    }
    case "stripes": {
      const stripe = Math.round(28 * scalePct);
      backgroundImage = `repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.2) 0, rgba(255, 255, 255, 0.2) ${Math.round(stripe / 2)}px, transparent ${Math.round(stripe / 2)}px, transparent ${stripe}px)`;
      backgroundSize = "auto";
      break;
    }
    case "checkered": {
      const square = Math.round(48 * scalePct);
      backgroundImage =
        "repeating-conic-gradient(rgba(255, 255, 255, 0.25) 0% 25%, rgba(0, 0, 0, 0.25) 0% 50%)";
      backgroundSize = `${square}px ${square}px`;
      break;
    }
    case "dots": {
      const gap = Math.round(18 * scalePct);
      backgroundImage =
        "radial-gradient(rgba(255, 255, 255, 0.35) 1.5px, transparent 1.5px)";
      backgroundSize = `${gap}px ${gap}px`;
      break;
    }
    case "scanlines": {
      const pitch = Math.max(Math.round(6 * scalePct), 3);
      backgroundImage = `repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.55) 0, rgba(0, 0, 0, 0.55) 1px, transparent 1px, transparent ${pitch}px)`;
      backgroundSize = "auto";
      break;
    }
  }

  return {
    "background-image": backgroundImage,
    "background-size": backgroundSize,
    opacity: String(alpha),
  };
}

function buildFilterCss(effects?: LayoutBackgroundEffects): string {
  if (!effects) return "";
  const parts: string[] = [];
  if ((effects.blur ?? 0) > 0) parts.push(`blur(${effects.blur}px)`);
  if (effects.brightness !== undefined && effects.brightness !== 100) {
    parts.push(`brightness(${effects.brightness}%)`);
  }
  if (effects.contrast !== undefined && effects.contrast !== 100) {
    parts.push(`contrast(${effects.contrast}%)`);
  }
  if (effects.saturation !== undefined && effects.saturation !== 100) {
    parts.push(`saturate(${effects.saturation}%)`);
  }
  return parts.join(" ");
}

function buildGlowLayer(
  effects?: LayoutBackgroundEffects,
): Record<string, string> | null {
  if (!effects) return null;
  const intensity = Math.min(
    Math.max(Number(effects.glowIntensity ?? 35), 0),
    100,
  );
  if (intensity <= 0) return null;
  const glows: string[] = [];
  if (effects.glowPrimaryColor) {
    const c = withOpacity(effects.glowPrimaryColor, intensity);
    if (c && c !== "transparent") {
      glows.push(`radial-gradient(circle at 18% 28%, ${c}, transparent 52%)`);
    }
  }
  if (effects.glowSecondaryColor) {
    const c = withOpacity(effects.glowSecondaryColor, intensity);
    if (c && c !== "transparent") {
      glows.push(`radial-gradient(circle at 82% 72%, ${c}, transparent 52%)`);
    }
  }
  if (glows.length === 0) return null;
  return { "background-image": glows.join(", ") };
}

function buildVignetteLayer(
  effects?: LayoutBackgroundEffects,
): Record<string, string> | null {
  if (!effects) return null;
  const intensity = Math.min(
    Math.max(Number(effects.vignetteIntensity ?? 0), 0),
    100,
  );
  if (intensity <= 0) return null;
  const edge = withOpacity(effects.vignetteColor || "#000000", intensity);
  if (!edge || edge === "transparent") return null;
  return {
    "background-image": `radial-gradient(ellipse at center, transparent 38%, ${edge} 100%)`,
  };
}

function resolveBaseBackgroundLayer(
  bg: LayoutBackgroundConfig | null | undefined,
  options: {
    purpose?: ResultsLayoutPurpose | null;
    serverUrl?: string | null;
    defaultVariant?: LayoutBackgroundDefaultVariant | null;
  },
): {
  isTransparent: boolean;
  hostBackgroundColor: string | null;
  baseStyle: Record<string, string>;
} {
  const mode = bg?.mode || "default";
  const effects = bg?.effects;
  let isTransparent = false;
  let hostBackgroundColor: string | null = "#06090e";
  const baseStyle: Record<string, string> = {};

  if (mode === "solid") {
    const rawColor = bg?.color || "#17253d";
    const resolved = withOpacity(rawColor, bg?.opacity);
    if (
      resolved === "transparent" ||
      bg?.opacity === 0 ||
      rawColor.trim().toLowerCase() === "transparent"
    ) {
      isTransparent = true;
      hostBackgroundColor = "transparent";
      baseStyle["background-color"] = "transparent";
    } else if (resolved) {
      baseStyle["background-color"] = resolved;
      if ((bg?.opacity ?? 100) < 100) hostBackgroundColor = resolved;
    }
  } else if (mode === "gradient") {
    baseStyle["background-image"] = buildLayoutGradientCss(bg || {});
    if (bg?.opacity !== undefined && bg.opacity < 100) {
      baseStyle["opacity"] = String(Math.max(0, bg.opacity) / 100);
      if (bg.opacity === 0) {
        isTransparent = true;
        hostBackgroundColor = "transparent";
      }
    }
  } else if (mode === "image") {
    const resolvedUrl = resolveLayoutBackgroundAssetUrl(
      bg?.imageUrl,
      options.serverUrl,
    );
    baseStyle["background-color"] =
      withOpacity(bg?.color || "#06090e", bg?.opacity) || "#06090e";
    if (resolvedUrl) {
      baseStyle["background-image"] = `url('${resolvedUrl}')`;
      baseStyle["background-position"] = bg?.imagePosition || "center";
      const fit = bg?.imageFit || "cover";
      baseStyle["background-repeat"] = fit === "tile" ? "repeat" : "no-repeat";
      baseStyle["background-size"] =
        fit === "stretch"
          ? "100% 100%"
          : fit === "tile" || fit === "center"
            ? "auto"
            : fit;
    }
    if (bg?.imageOpacity !== undefined && bg.imageOpacity < 100) {
      baseStyle["opacity"] = String(Math.max(0, bg.imageOpacity) / 100);
    }
  } else if (options.purpose) {
    baseStyle["background-color"] = "#06090e";
    baseStyle["background-image"] = DEFAULT_RESULTS_BACKGROUND_IMAGE;
    baseStyle["background-position"] =
      options.purpose === "race-results" ? "center center" : "center top";
    baseStyle["background-size"] = "cover";
    baseStyle["background-repeat"] = "no-repeat";
  } else if (options.defaultVariant === "driver-station") {
    isTransparent = true;
    hostBackgroundColor = "transparent";
    baseStyle["background-color"] = "transparent";
  } else if (options.defaultVariant === "driver-view") {
    hostBackgroundColor = "var(--surface-card, #1e293b)";
    baseStyle["background-color"] = "var(--surface-card, #1e293b)";
  } else {
    baseStyle["background-image"] = DEFAULT_RACEDAY_BACKGROUND_GRADIENT;
  }

  const filterCss = buildFilterCss(effects);
  if (filterCss) {
    baseStyle["filter"] = filterCss;
    if ((effects?.blur ?? 0) > 0) {
      const padScale = 1 + Math.min((effects!.blur || 0) * 0.012, 0.25);
      baseStyle["transform"] = `scale(${padScale.toFixed(3)})`;
    }
  }

  return { isTransparent, hostBackgroundColor, baseStyle };
}

function buildTintLayer(
  bg: LayoutBackgroundConfig | null | undefined,
): Record<string, string> | null {
  if ((bg?.mode || "default") !== "image" || !bg?.tintColor) return null;
  const tint = withOpacity(bg.tintColor, bg.tintOpacity ?? 35);
  if (!tint || tint === "transparent") return null;
  return {
    "background-color": tint,
    "mix-blend-mode": bg.blendMode || "normal",
  };
}

export function resolveLayoutBackgroundStyle(
  bg: LayoutBackgroundConfig | null | undefined,
  options: {
    purpose?: ResultsLayoutPurpose | null;
    serverUrl?: string | null;
    defaultVariant?: LayoutBackgroundDefaultVariant | null;
  } = {},
): ResolvedLayoutBackgroundLayers {
  const mode = bg?.mode || "default";
  const effects = bg?.effects;
  const base = resolveBaseBackgroundLayer(bg, options);

  return {
    isDefaultMode: mode === "default",
    isCustom: isCustomLayoutBackground(bg),
    isTransparent: base.isTransparent,
    hostBackgroundColor: base.hostBackgroundColor,
    baseStyle: base.baseStyle,
    tintStyle: buildTintLayer(bg),
    glowStyle: buildGlowLayer(effects),
    patternStyle: buildLayoutPatternLayer(
      effects?.pattern,
      effects?.patternOpacity,
      effects?.patternScale,
    ),
    vignetteStyle: buildVignetteLayer(effects),
  };
}
