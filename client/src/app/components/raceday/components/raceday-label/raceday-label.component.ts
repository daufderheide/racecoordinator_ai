import { CommonModule, formatNumber } from "@angular/common";
import {
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  LOCALE_ID,
  signal,
  ViewEncapsulation,
} from "@angular/core";
import { LaneGridLabelHelper } from "@app/components/raceday/utils/lane-grid-label.helper";
import {
  getPartHorizontalOffset,
  getPartVerticalOffset,
  PartTextStyleDirective,
} from "@app/directives/part-text-style.directive";
import {
  getLabelSource,
  getRecordLabelField,
  getWindowContextLabelField,
  RACE_TIMER_LABEL_SOURCE,
} from "@app/models/label-source";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { RaceTimeService } from "@app/services/race-time.service";
import { TranslationService } from "@app/services/translation.service";
import { emptyValue } from "@app/utils/empty-value.utils";
import {
  formatTimerDisplay,
  TIMER_PREVIEW_SECONDS,
} from "@app/utils/timer-format.utils";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-label",
  templateUrl: "./raceday-label.component.html",
  styleUrls: ["./raceday-label.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, PartTextStyleDirective],
})
export class RacedayLabelComponent {
  widget = input<AbsoluteWidgetNode | null>(null);
  recordValue = input<string | number>();
  isEditor = input(false);
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);
  private readonly translationService = inject(TranslationService, {
    optional: true,
  });
  private readonly timerText = signal("--");
  private readonly source = computed(() =>
    getLabelSource(this.widget()?.customSettings),
  );

  readonly effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget(), "rgba(15, 23, 42, 0.85)"),
  );

  readonly backgroundGradient = computed(() => {
    const grad = this.widget()?.customSettings?.["backgroundGradient"];
    return typeof grad === "string" && grad.trim() ? grad.trim() : null;
  });

  readonly labelBoxShadow = computed(() => {
    const shadow = this.widget()?.customSettings?.["boxShadow"];
    return typeof shadow === "string" && shadow.trim() ? shadow.trim() : null;
  });

  readonly labelTextShadow = computed(() => {
    const shadow = this.widget()?.customSettings?.["textShadow"];
    return typeof shadow === "string" && shadow.trim() ? shadow.trim() : null;
  });

  readonly labelBackdropFilter = computed(() => {
    const blur = this.widget()?.customSettings?.["backdropBlur"];
    const px = Number(blur);
    return Number.isFinite(px) && px > 0 ? `blur(${px}px)` : null;
  });

  readonly isDecorative = computed(() =>
    Boolean(this.widget()?.customSettings?.["decorative"]),
  );

  readonly displayText = computed(() => {
    const settings = this.widget()?.customSettings;
    const source = this.source();
    if (source === RACE_TIMER_LABEL_SOURCE) {
      return this.isEditor()
        ? formatTimerDisplay(TIMER_PREVIEW_SECONDS)
        : this.timerText();
    }

    const field = getRecordLabelField(source);
    if (!field) {
      const contextField = getWindowContextLabelField(source);
      if (contextField) {
        const ctxVal = this.recordValue();
        if (ctxVal !== undefined && ctxVal !== null && String(ctxVal).trim()) {
          return String(ctxVal);
        }
        return emptyValue(settings, "--");
      }
      if (settings?.["text"]) {
        return String(settings["text"]);
      }
      if (settings?.["textKey"]) {
        const key = String(settings["textKey"]);
        return this.translationService?.translate?.(key) || key;
      }
      return "";
    }

    const value = this.recordValue();
    if (field.kind === "holder") {
      return typeof value === "string" && value.trim() && value !== "---"
        ? value
        : emptyValue(settings, "---");
    }

    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value <= 0 ||
      (field.kind === "lap" && value >= 1000000)
    ) {
      return emptyValue(settings, field.kind === "lap" ? "--.---" : "--");
    }

    const precision = Number(settings?.["recordDecimals"] ?? 3);
    const decimals =
      Number.isInteger(precision) && precision >= 0 && precision <= 3
        ? precision
        : 3;
    return formatNumber(value, this.locale, `1.${decimals}-${decimals}`);
  });

  constructor() {
    effect((onCleanup) => {
      if (this.source() !== RACE_TIMER_LABEL_SOURCE || this.isEditor()) return;

      // Use the same interpolated stream as the built-in timer.
      const clock = this.injector.get(RaceTimeService, null);
      const subscription = clock?.interpolatedFormattedTime$?.subscribe(
        (value) => this.timerText.set(value),
      );
      onCleanup(() => subscription?.unsubscribe());
    });
  }

  isVertical(): boolean {
    const w = this.widget();
    if (!w) return false;
    if (w.customSettings?.["vertical"] !== undefined) {
      return Boolean(w.customSettings["vertical"]);
    }
    return (w.height || 0) > (w.width || 0);
  }

  isScaleAuto(): boolean {
    const w = this.widget();
    return w?.scaleMode === "auto";
  }

  readonly effectiveFont = computed(() => {
    const w = this.widget();
    if (!w) {
      return { fontSize: 18, shouldWrap: false };
    }
    const isVert = this.isVertical();
    const text = this.displayText();
    const bounds = {
      x: w.x || 0,
      y: w.y || 0,
      width: w.width || 0,
      height: w.height || 0,
    };
    const position = isVert ? "left" : "top";
    const baseFontSize = Number(w.customSettings?.["fontSize"]) || 18;
    const fontFamily = (w.customSettings?.["fontFamily"] || "").toString();
    const fontBold = Boolean(
      w.customSettings?.["fontBold"] ||
      w.customSettings?.["fontWeight"] === "bold" ||
      Number(w.customSettings?.["fontWeight"]) >= 600,
    );
    const isScaleAuto = w.scaleMode === "auto";
    const letterSpacing = Number(w.customSettings?.["letterSpacing"]) || 0;
    const textTransform = (
      w.customSettings?.["textTransform"] || ""
    ).toString();
    const allowWrap = w.customSettings?.["allowWrap"] !== false;

    return LaneGridLabelHelper.computeEffectiveLabelFont(
      text,
      bounds,
      position,
      baseFontSize,
      fontFamily,
      fontBold,
      isScaleAuto,
      {
        textTransform,
        letterSpacing,
        allowWrap,
      },
    );
  });

  readonly labelTextStyleSettings = computed(() => {
    const s = this.widget()?.customSettings;
    if (!s) return { fontWeight: "normal", fontStyle: "normal" };
    return {
      ...s,
      fontWeight: s["fontWeight"] ?? (s["fontBold"] ? "bold" : "normal"),
      fontStyle: s["fontStyle"] ?? (s["fontItalic"] ? "italic" : "normal"),
      alignment: undefined,
      verticalAlignment: undefined,
    };
  });

  readonly labelHorizontalOffset = computed(() => {
    const offset = getPartHorizontalOffset(this.widget()?.customSettings);
    if (offset == null) return null;
    return this.isVertical() ? -offset : offset;
  });

  readonly labelVerticalOffset = computed(() => {
    const offset = getPartVerticalOffset(this.widget()?.customSettings);
    if (offset == null) return null;
    return this.isVertical() ? -offset : offset;
  });

  getJustify(alignment?: string): string {
    const isVert = this.isVertical();
    switch (alignment) {
      case "left":
      case "start":
        return isVert ? "flex-end" : "flex-start";
      case "right":
      case "end":
        return isVert ? "flex-start" : "flex-end";
      case "center":
      default:
        return "center";
    }
  }

  getAlignItems(verticalAlignment?: string): string {
    const isVert = this.isVertical();
    switch (verticalAlignment) {
      case "top":
      case "start":
        return isVert ? "flex-end" : "flex-start";
      case "bottom":
      case "end":
        return isVert ? "flex-start" : "flex-end";
      case "center":
      case "middle":
      default:
        return "center";
    }
  }
}
