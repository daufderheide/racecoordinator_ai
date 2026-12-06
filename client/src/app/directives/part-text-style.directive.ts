import { computed, Directive, input } from "@angular/core";

export type HorizontalAlign = "left" | "center" | "right";
export type VerticalAlign = "top" | "center" | "bottom";

/**
 * Builds a customSettings key from an optional prefix and a camelCase suffix.
 * With prefix="header" and suffix="FontWeight" -> "headerFontWeight".
 * With prefix="" and suffix="FontWeight" -> "fontWeight".
 */
export function partSettingKey(prefix: string, suffix: string): string {
  if (!suffix) return prefix;
  if (!prefix) {
    return suffix[0].toLowerCase() + suffix.slice(1);
  }
  return `${prefix}${suffix[0].toUpperCase()}${suffix.slice(1)}`;
}

export function normalizeHorizontalAlign(value: any): HorizontalAlign | null {
  if (value === "left" || value === "start") return "left";
  if (value === "right" || value === "end") return "right";
  if (value === "center") return "center";
  return null;
}

export function normalizeVerticalAlign(value: any): VerticalAlign | null {
  if (value === "middle") return "center";
  if (value === "top" || value === "center" || value === "bottom") {
    return value;
  }
  return null;
}

export function getPartVerticalOffset(
  settings: Record<string, any> | null | undefined,
  prefix = "",
): number | null {
  if (!settings) return null;
  const raw = settings[partSettingKey(prefix, "VerticalOffset")];
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n !== 0 ? n : null;
}

export function getPartHorizontalOffset(
  settings: Record<string, any> | null | undefined,
  prefix = "",
): number | null {
  if (!settings) return null;
  const raw = settings[partSettingKey(prefix, "HorizontalOffset")];
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n !== 0 ? n : null;
}

export function getPartFontWeight(
  settings: Record<string, any> | null | undefined,
  prefix = "",
): string | null {
  if (!settings) return null;
  const v = settings[partSettingKey(prefix, "FontWeight")];
  if (v === "bold" || v === "normal" || v === "bolder") return v;
  const bold = settings[partSettingKey(prefix, "FontBold")];
  if (typeof bold === "boolean") return bold ? "bold" : "normal";
  return null;
}

function alignToFlex(
  align: HorizontalAlign | VerticalAlign | null,
): string | null {
  if (align === "left" || align === "top") return "flex-start";
  if (align === "right" || align === "bottom") return "flex-end";
  if (align === "center") return "center";
  return null;
}

/**
 * Text style per widget part, set in the Widget Configuration panel:
 * weight, italic, letter spacing, case, horizontal & vertical alignment,
 * and pixel vertical offset.
 *
 * Put it on the element that displays the part:
 *
 *   <span [appPartTextStyle]="widget()?.customSettings" partPrefix="header">
 *
 * When `partPrefix` is empty (""), it reads unprefixed keys (`fontWeight`,
 * `fontStyle`, `letterSpacing`, `textTransform`, `alignment`,
 * `verticalAlignment`, `horizontalOffset`, `verticalOffset`), with fallbacks for
 * legacy boolean `fontBold` / `fontItalic` and `horizontalAlignment`.
 *
 * A setting that isn't stored adds nothing, so the part keeps the look its
 * own CSS gives it. For boxes that own a background or border, pass
 * `[partOffset]="false"` and apply `getPartHorizontalOffset(...)` /
 * `getPartVerticalOffset(...)` to the inner text span so the box itself
 * stays put.
 */
@Directive({
  selector: "[appPartTextStyle]",
  standalone: true,
  host: {
    "[style.font-weight]": "weight()",
    "[style.font-style]": "fontStyle()",
    "[style.letter-spacing]": "spacing()",
    "[style.text-transform]": "transform()",
    "[style.text-align]": "align()",
    "[style.justify-content]": "justify()",
    "[style.align-items]": "alignItems()",
    "[style.vertical-align]": "verticalAlignCss()",
    "[style.position]": "offsetPosition()",
    "[style.left]": "offsetLeft()",
    "[style.top]": "offsetTop()",
  },
})
export class PartTextStyleDirective {
  appPartTextStyle = input<Record<string, any> | null | undefined>(null);
  partPrefix = input<string>("");
  partAxis = input<"row" | "column">("row");
  partOffset = input<boolean>(true);

  private value(suffix: string): any {
    const settings = this.appPartTextStyle();
    if (!settings) return null;
    const v = settings[partSettingKey(this.partPrefix(), suffix)];
    return v === undefined || v === null || v === "" ? null : v;
  }

  weight = computed(() =>
    getPartFontWeight(this.appPartTextStyle(), this.partPrefix()),
  );

  fontStyle = computed(() => {
    const v = this.value("FontStyle");
    if (v === "italic" || v === "normal") return v;
    const italic = this.value("FontItalic");
    if (typeof italic === "boolean") return italic ? "italic" : "normal";
    return null;
  });

  spacing = computed(() => {
    const v = this.value("LetterSpacing");
    const n = Number(v);
    return v === null || isNaN(n) ? null : `${n}px`;
  });

  transform = computed(() => {
    const v = this.value("TextTransform");
    return v === "uppercase" || v === "none" ? v : null;
  });

  align = computed(() => {
    const v = this.value("Alignment") ?? this.value("HorizontalAlignment");
    return normalizeHorizontalAlign(v);
  });

  verticalAlign = computed(() => {
    return normalizeVerticalAlign(this.value("VerticalAlignment"));
  });

  verticalAlignCss = computed(() => {
    const v = this.verticalAlign();
    if (v === "center") return "middle";
    return v;
  });

  justify = computed(() => {
    return this.partAxis() === "column"
      ? alignToFlex(this.verticalAlign())
      : alignToFlex(this.align());
  });

  alignItems = computed(() => {
    return this.partAxis() === "column"
      ? alignToFlex(this.align())
      : alignToFlex(this.verticalAlign());
  });

  private horizontalOffsetValue = computed(() => {
    if (!this.partOffset()) return null;
    return getPartHorizontalOffset(this.appPartTextStyle(), this.partPrefix());
  });

  private verticalOffsetValue = computed(() => {
    if (!this.partOffset()) return null;
    return getPartVerticalOffset(this.appPartTextStyle(), this.partPrefix());
  });

  offsetPosition = computed(() =>
    this.horizontalOffsetValue() !== null || this.verticalOffsetValue() !== null
      ? "relative"
      : null,
  );

  offsetLeft = computed(() => {
    const n = this.horizontalOffsetValue();
    return n !== null ? `${n}px` : null;
  });

  offsetTop = computed(() => {
    const n = this.verticalOffsetValue();
    return n !== null ? `${n}px` : null;
  });
}
