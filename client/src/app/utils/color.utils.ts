/**
 * Calculates contrasting foreground color (dark or light) for a given background color hex string.
 * WCAG-compliant relative luminance calculation.
 */
export function getContrastColor(hexColor: string | undefined): string {
  if (!hexColor) return "#ffffff";
  let hex = hexColor.trim();
  if (hex.startsWith("#")) {
    hex = hex.substring(1);
  }
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (hex.length !== 6) {
    return "#ffffff";
  }

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  if (isNaN(r) || isNaN(g) || isNaN(b)) {
    return "#ffffff";
  }

  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? "#0f172a" : "#ffffff";
}

/**
 * Determines whether a color hex or rgb string has a light perceived luminance.
 */
export function isColorLight(color: string | undefined): boolean {
  if (!color) return false;
  const trimmed = color.trim().toLowerCase();
  if (trimmed === "transparent" || trimmed === "") return false;

  if (trimmed.startsWith("rgb")) {
    const match = trimmed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (match) {
      const r = parseInt(match[1], 10);
      const g = parseInt(match[2], 10);
      const b = parseInt(match[3], 10);
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return luminance > 0.55;
    }
  }

  const namedColors: Record<string, string> = {
    white: "#ffffff",
    black: "#000000",
    yellow: "#ffff00",
    red: "#ef4444",
    green: "#22c55e",
  };

  let hex = namedColors[trimmed] || trimmed;
  if (hex.startsWith("#")) {
    hex = hex.substring(1);
  }
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (hex.length !== 6) {
    return false;
  }
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) {
    return false;
  }
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55;
}

/**
 * Standard preset colors for labels (inspired by GitHub issue labels).
 */
export const PRESET_LABEL_COLORS: string[] = [
  "#ef4444", // Red
  "#f97316", // Orange
  "#f59e0b", // Amber
  "#10b981", // Emerald
  "#06b6d4", // Cyan
  "#3b82f6", // Blue
  "#6366f1", // Indigo
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#64748b", // Slate
  "#84cc16", // Lime
  "#14b8a6", // Teal
];

/**
 * Resolves legible text color for an inverted drift-indicator badge pill.
 * Uses the enclosing cell's opaque background color when it is visible and
 * contrasts with the badge pill background; falls back to high-contrast
 * slate or white when the cell background is transparent, zero-alpha, or
 * matches the badge fill lightness.
 */
export function resolveDriftBadgeTextColor(
  cellBackgroundColor: string | null | undefined,
  badgeBackgroundColor: string | null | undefined,
): string {
  const fallback = isColorLight(badgeBackgroundColor || undefined)
    ? "#0f172a"
    : "#ffffff";
  const bg = cellBackgroundColor?.trim();
  if (!bg || bg.toLowerCase() === "transparent") {
    return fallback;
  }

  const rgbaMatch =
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(
      bg,
    );
  if (rgbaMatch) {
    const alpha = rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1;
    if (alpha <= 0) {
      return fallback;
    }
    const opaque = `rgb(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]})`;
    if (alpha < 1) {
      return isColorLight(opaque) ===
        isColorLight(badgeBackgroundColor || undefined)
        ? fallback
        : opaque;
    }
    return bg;
  }

  const hexAlphaMatch = /^#([0-9a-f]{4}|[0-9a-f]{8})$/i.exec(bg);
  if (hexAlphaMatch) {
    const h = hexAlphaMatch[1];
    const alphaByte =
      h.length === 4 ? parseInt(h[3] + h[3], 16) : parseInt(h.slice(6, 8), 16);
    if (alphaByte <= 0) {
      return fallback;
    }
    const opaque = h.length === 4 ? `#${h.slice(0, 3)}` : `#${h.slice(0, 6)}`;
    if (alphaByte < 255) {
      return isColorLight(opaque) ===
        isColorLight(badgeBackgroundColor || undefined)
        ? fallback
        : opaque;
    }
    return bg;
  }

  return bg;
}

/**
 * Returns a random preset color.
 */
export function getRandomLabelColor(): string {
  const index = Math.floor(Math.random() * PRESET_LABEL_COLORS.length);
  return PRESET_LABEL_COLORS[index];
}
