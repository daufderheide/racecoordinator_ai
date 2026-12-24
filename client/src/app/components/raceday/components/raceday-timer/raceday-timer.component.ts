import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  NgZone,
  OnDestroy,
  untracked,
  viewChild,
  ViewEncapsulation,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { of, Subscription } from "rxjs";
import {
  partSettingKey,
  PartTextStyleDirective,
} from "@app/directives/part-text-style.directive";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceTimeService } from "@app/services/race-time.service";
import {
  formatTimerDisplay,
  TIMER_PREVIEW_SECONDS,
} from "@app/utils/timer-format.utils";
import {
  resolveWidgetBackgroundColor,
  withOpacity,
} from "@app/utils/widget-style.utils";

export type TimerStatusEntryKey =
  | "autoStarting"
  | "autoAdvancing"
  | "warmup"
  | "cooldown"
  | "allowFinish";

export type TimerStatusPosition = "top" | "bottom";

export interface TimerRenderedStatusLabel {
  id: string;
  cssClass: string;
  textKey: string;
  customText: string;
  fontFamily: string | null;
  fontSize: number | null;
  color: string | null;
  partSettings: Record<string, any> | null | undefined;
  partPrefix: string;
  glow: boolean;
  textShadow: string | null;
  pulse: boolean;
  pulseDuration: string | null;
  pulseMinOpacity: string | null;
  pulseMaxScale: string | null;
}

interface TimerStatusEntryConfig {
  key: TimerStatusEntryKey;
  showKey: string;
  textKey: string;
  positionKey: string;
  glowKey: string;
  glowColorKey: string;
  glowSizeKey: string;
  glowIntensityKey: string;
  pulseKey: string;
  pulseDurationKey: string;
  pulseMinOpacityKey: string;
  pulseScaleKey: string;
  defaultPosition: TimerStatusPosition;
  defaultColor: string;
  defaultGlowSize: number;
  defaultGlowIntensity: number;
  defaultPulse: boolean;
  fallbackPrefix: string | null;
  cssClass: string;
  translationKey: string;
}

function clampNumber(
  raw: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

const TIMER_STATUS_ENTRIES: Record<
  TimerStatusEntryKey,
  TimerStatusEntryConfig
> = {
  autoStarting: {
    key: "autoStarting",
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
    defaultPosition: "top",
    defaultColor: "#ffaa00",
    defaultGlowSize: 8,
    defaultGlowIntensity: 50,
    defaultPulse: false,
    fallbackPrefix: "status",
    cssClass: "status-label",
    translationKey: "RD_AUTO_STARTING",
  },
  autoAdvancing: {
    key: "autoAdvancing",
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
    defaultPosition: "top",
    defaultColor: "#ffaa00",
    defaultGlowSize: 8,
    defaultGlowIntensity: 50,
    defaultPulse: false,
    fallbackPrefix: "status",
    cssClass: "status-label",
    translationKey: "RD_AUTO_ADVANCING",
  },
  warmup: {
    key: "warmup",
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
    defaultPosition: "bottom",
    defaultColor: "#00ffff",
    defaultGlowSize: 12,
    defaultGlowIntensity: 60,
    defaultPulse: true,
    fallbackPrefix: null,
    cssClass: "warmup-label",
    translationKey: "RD_WARMUP",
  },
  cooldown: {
    key: "cooldown",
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
    defaultPosition: "bottom",
    defaultColor: "#00ffff",
    defaultGlowSize: 12,
    defaultGlowIntensity: 60,
    defaultPulse: true,
    fallbackPrefix: null,
    cssClass: "warmup-label cooldown-label",
    translationKey: "RD_COOLDOWN",
  },
  allowFinish: {
    key: "allowFinish",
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
    defaultPosition: "bottom",
    defaultColor: "#ffaa00",
    defaultGlowSize: 12,
    defaultGlowIntensity: 60,
    defaultPulse: true,
    fallbackPrefix: null,
    cssClass: "allow-finish-label",
    translationKey: "RD_ALLOW_FINISH",
  },
};

const STATUS_STYLE_SUFFIXES = [
  "FontWeight",
  "FontBold",
  "FontStyle",
  "FontItalic",
  "LetterSpacing",
  "TextTransform",
  "Alignment",
  "HorizontalAlignment",
  "HorizontalOffset",
  "VerticalAlignment",
  "VerticalOffset",
] as const;

@Component({
  standalone: true,
  selector: "app-raceday-timer",
  templateUrl: "./raceday-timer.component.html",
  styleUrls: ["./raceday-timer.component.css"],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PartTextStyleDirective, CommonModule, TranslatePipe],
})
export class RacedayTimerComponent implements AfterViewInit, OnDestroy {
  widget = input<AbsoluteWidgetNode | null>(null);
  showCountdownOverlay = input<boolean>(false);
  isEditor = input<boolean>(false);

  private raceTimeService = inject(RaceTimeService, { optional: true });
  private ngZone = inject(NgZone);
  private timeSub?: Subscription;
  private latestInterpolatedTime = "";

  private serviceFormattedTime = toSignal(
    this.raceTimeService?.formattedTime$ ?? of(""),
    { initialValue: this.raceTimeService?.formattedTime ?? "" },
  );
  private serviceAutoStatusLabel = toSignal(
    this.raceTimeService?.autoStatusLabel$ ?? of(""),
    { initialValue: this.raceTimeService?.autoStatusLabel ?? "" },
  );
  private serviceIsWarmup = toSignal(
    this.raceTimeService?.isWarmup$ ?? of(false),
    { initialValue: this.raceTimeService?.isWarmup ?? false },
  );
  private serviceIsCooldown = toSignal(
    this.raceTimeService?.isCooldown$ ?? of(false),
    { initialValue: this.raceTimeService?.isCooldown ?? false },
  );
  private serviceIsAllowFinish = toSignal(
    this.raceTimeService?.isAllowFinish$ ?? of(false),
    { initialValue: this.raceTimeService?.isAllowFinish ?? false },
  );

  formattedTime = input<string>("");
  autoStatusLabel = input<string>("");
  isWarmup = input<boolean | undefined>(undefined);
  isCooldown = input<boolean | undefined>(undefined);
  isAllowFinish = input<boolean | undefined>(undefined);

  protected displayFormattedTime = computed(() => {
    const custom = this.formattedTime();
    if (custom) return custom;
    if (this.isEditor()) {
      const s = this.widget()?.customSettings;
      return formatTimerDisplay(TIMER_PREVIEW_SECONDS, {
        format: s?.["timeDisplayFormat"] || "dynamic",
        subsecondMode: s?.["timeSubsecondMode"] || "threshold",
        subsecondThreshold: s?.["timeSubsecondThreshold"] ?? 10,
        subsecondDecimals: s?.["timeSubsecondDecimals"] ?? 2,
      });
    }
    return this.latestInterpolatedTime || this.serviceFormattedTime() || "";
  });

  protected formattedTimeLength = computed(() => {
    return this.displayFormattedTime().length;
  });

  protected displayAutoStatusLabel = computed(() => {
    const custom = this.autoStatusLabel();
    if (custom) return custom;
    return this.serviceAutoStatusLabel() || "";
  });

  /** Status text (Auto-Starting / Auto-Advancing / Warmup / Cooldown) is shown unless switched off (#1197, #1355). */
  protected showStatusText = computed(
    () => this.widget()?.customSettings?.["showStatusText"] !== false,
  );

  /** Glow around the digits: the original look and the default (#1212). */
  protected digitGlow = computed(
    () => this.widget()?.customSettings?.["timerGlow"] !== false,
  );

  /** Inner shadow on the panel edge: the original look and the default (#1212). */
  protected innerShadow = computed(
    () => this.widget()?.customSettings?.["timerInnerShadow"] !== false,
  );

  /** Uppercase is the original look and stays the default. */
  protected statusUppercase = computed(
    () => this.widget()?.customSettings?.["statusUppercase"] !== false,
  );

  /** Room for the top/bottom status slots: 24px as before, or more for bigger/stacked labels. */
  protected topLabelHeight = computed(() =>
    this.computeSlotHeight("top", this.topStatusLabels()),
  );

  protected bottomLabelHeight = computed(() =>
    this.computeSlotHeight("bottom", this.bottomStatusLabels()),
  );

  protected topStatusLabels = computed(() => this.buildSlotLabels("top"));

  protected bottomStatusLabels = computed(() => this.buildSlotLabels("bottom"));

  private isEntryEnabled(entry: TimerStatusEntryKey): boolean {
    const settings = this.widget()?.customSettings;
    return settings?.[TIMER_STATUS_ENTRIES[entry].showKey] !== false;
  }

  private entryPosition(entry: TimerStatusEntryKey): TimerStatusPosition {
    const cfg = TIMER_STATUS_ENTRIES[entry];
    const raw = this.widget()?.customSettings?.[cfg.positionKey];
    return raw === "top" || raw === "bottom" ? raw : cfg.defaultPosition;
  }

  private entryFontSize(
    prefix: string,
    fallbackPrefix: string | null,
  ): number | null {
    const settings = this.widget()?.customSettings;
    const direct = Number(settings?.[partSettingKey(prefix, "FontSize")]);
    if (direct > 0) return direct;
    if (fallbackPrefix) {
      const fallback = Number(
        settings?.[partSettingKey(fallbackPrefix, "FontSize")],
      );
      if (fallback > 0) return fallback;
    }
    return null;
  }

  private entryLineHeight(
    prefix: string,
    fallbackPrefix: string | null,
  ): number {
    const size = this.entryFontSize(prefix, fallbackPrefix);
    return size && size > 0 ? Math.max(24, Math.ceil(size * 1.4)) : 24;
  }

  private effectivePartSettings(
    prefix: string,
    fallbackPrefix: string | null,
  ): Record<string, any> | null | undefined {
    const settings = this.widget()?.customSettings;
    if (!settings || !fallbackPrefix) return settings;
    let merged: Record<string, any> | null = null;
    for (const suffix of STATUS_STYLE_SUFFIXES) {
      const primaryKey = partSettingKey(prefix, suffix);
      const primaryVal = settings[primaryKey];
      if (
        primaryVal === undefined ||
        primaryVal === null ||
        primaryVal === ""
      ) {
        const fallbackVal = settings[partSettingKey(fallbackPrefix, suffix)];
        if (
          fallbackVal !== undefined &&
          fallbackVal !== null &&
          fallbackVal !== ""
        ) {
          if (!merged) merged = { ...settings };
          merged[primaryKey] = fallbackVal;
        }
      }
    }
    return merged ?? settings;
  }

  private buildRenderedLabel(
    entry: TimerStatusEntryKey | null,
    textKey: string,
    cssClass: string,
  ): TimerRenderedStatusLabel {
    const settings = this.widget()?.customSettings;
    const prefix = entry ?? "status";
    const fallbackPrefix = entry
      ? TIMER_STATUS_ENTRIES[entry].fallbackPrefix
      : null;
    const fontFamily =
      settings?.[partSettingKey(prefix, "FontFamily")] ||
      (fallbackPrefix
        ? settings?.[partSettingKey(fallbackPrefix, "FontFamily")]
        : null) ||
      null;
    const color =
      settings?.[partSettingKey(prefix, "TextColor")] ||
      (fallbackPrefix
        ? settings?.[partSettingKey(fallbackPrefix, "TextColor")]
        : null) ||
      null;

    const cfg = entry ? TIMER_STATUS_ENTRIES[entry] : null;
    const glowEnabled = cfg ? settings?.[cfg.glowKey] !== false : true;
    const glowSize = cfg
      ? clampNumber(settings?.[cfg.glowSizeKey], 1, 40, cfg.defaultGlowSize)
      : 8;
    const glowIntensity = cfg
      ? clampNumber(
          settings?.[cfg.glowIntensityKey],
          0,
          100,
          cfg.defaultGlowIntensity,
        )
      : 50;
    const glow = glowEnabled && glowIntensity > 0;
    const glowBaseColor =
      (cfg ? settings?.[cfg.glowColorKey] : null) ||
      color ||
      cfg?.defaultColor ||
      "#ffaa00";
    const textShadow = glow
      ? `0 0 ${glowSize}px ${withOpacity(glowBaseColor, glowIntensity)}`
      : null;

    const rawPulse = cfg ? settings?.[cfg.pulseKey] : undefined;
    const pulse = cfg
      ? rawPulse !== undefined && rawPulse !== null
        ? rawPulse !== false
        : cfg.defaultPulse
      : false;
    const pulseDuration =
      pulse && cfg
        ? `${clampNumber(settings?.[cfg.pulseDurationKey], 0.3, 5, 1.5)}s`
        : null;
    const pulseMinOpacity =
      pulse && cfg
        ? String(
            Math.round(
              (clampNumber(settings?.[cfg.pulseMinOpacityKey], 0, 100, 70) /
                100) *
                1000,
            ) / 1000,
          )
        : null;
    const pulseMaxScale =
      pulse && cfg
        ? String(
            Math.round(
              (clampNumber(settings?.[cfg.pulseScaleKey], 100, 125, 102) /
                100) *
                1000,
            ) / 1000,
          )
        : null;

    return {
      id: entry ?? textKey,
      cssClass,
      textKey,
      customText: this.customStatusText(textKey),
      fontFamily,
      fontSize: this.entryFontSize(prefix, fallbackPrefix),
      color,
      partSettings: this.effectivePartSettings(prefix, fallbackPrefix),
      partPrefix: prefix,
      glow,
      textShadow,
      pulse,
      pulseDuration,
      pulseMinOpacity,
      pulseMaxScale,
    };
  }

  private buildSlotLabels(
    slot: TimerStatusPosition,
  ): TimerRenderedStatusLabel[] {
    if (!this.showStatusText()) return [];
    const labels: TimerRenderedStatusLabel[] = [];

    const autoKey = this.displayAutoStatusLabel();
    if (autoKey && !this.showCountdownOverlay()) {
      if (autoKey === "RD_AUTO_STARTING") {
        if (
          this.isEntryEnabled("autoStarting") &&
          this.entryPosition("autoStarting") === slot
        ) {
          labels.push(
            this.buildRenderedLabel(
              "autoStarting",
              "RD_AUTO_STARTING",
              "status-label",
            ),
          );
        }
      } else if (autoKey === "RD_AUTO_ADVANCING") {
        if (
          this.isEntryEnabled("autoAdvancing") &&
          this.entryPosition("autoAdvancing") === slot
        ) {
          labels.push(
            this.buildRenderedLabel(
              "autoAdvancing",
              "RD_AUTO_ADVANCING",
              "status-label",
            ),
          );
        }
      } else if (slot === "top") {
        labels.push(this.buildRenderedLabel(null, autoKey, "status-label"));
      }
    }

    if (this.displayIsWarmup()) {
      if (
        this.isEntryEnabled("warmup") &&
        this.entryPosition("warmup") === slot
      ) {
        labels.push(
          this.buildRenderedLabel("warmup", "RD_WARMUP", "warmup-label"),
        );
      }
    } else if (this.displayIsCooldown()) {
      if (
        this.isEntryEnabled("cooldown") &&
        this.entryPosition("cooldown") === slot
      ) {
        labels.push(
          this.buildRenderedLabel(
            "cooldown",
            "RD_COOLDOWN",
            "warmup-label cooldown-label",
          ),
        );
      }
    }

    if (this.displayIsAllowFinish()) {
      if (
        this.isEntryEnabled("allowFinish") &&
        this.entryPosition("allowFinish") === slot
      ) {
        labels.push(
          this.buildRenderedLabel(
            "allowFinish",
            "RD_ALLOW_FINISH",
            "allow-finish-label",
          ),
        );
      }
    }

    return labels;
  }

  private computeSlotHeight(
    slot: TimerStatusPosition,
    activeLabels: TimerRenderedStatusLabel[],
  ): number {
    if (!this.showStatusText()) return 24;
    if (activeLabels.length > 0) {
      const sum = activeLabels.reduce((acc, label) => {
        const lineH =
          label.fontSize && label.fontSize > 0
            ? Math.max(24, Math.ceil(label.fontSize * 1.4))
            : 24;
        return acc + lineH;
      }, 0);
      return Math.max(24, sum + (activeLabels.length - 1) * 2);
    }
    return this.reservedSlotHeight(slot);
  }

  private reservedSlotHeight(slot: TimerStatusPosition): number {
    if (!this.showStatusText()) return 24;
    let autoHeight = 0;
    for (const key of ["autoStarting", "autoAdvancing"] as const) {
      if (this.isEntryEnabled(key) && this.entryPosition(key) === slot) {
        autoHeight = Math.max(autoHeight, this.entryLineHeight(key, "status"));
      }
    }
    if (slot === "top" && autoHeight === 0) {
      // Reserve space for fallback status messages (e.g. RD_PAUSED) when statusFontSize is set.
      const legacySize = Number(
        this.widget()?.customSettings?.["statusFontSize"],
      );
      if (legacySize > 0) {
        autoHeight = Math.max(24, Math.ceil(legacySize * 1.4));
      }
    }

    let phaseHeight = 0;
    for (const key of ["warmup", "cooldown", "allowFinish"] as const) {
      if (this.isEntryEnabled(key) && this.entryPosition(key) === slot) {
        phaseHeight = Math.max(phaseHeight, this.entryLineHeight(key, null));
      }
    }

    if (autoHeight > 0 && phaseHeight > 0) {
      return Math.max(24, autoHeight + phaseHeight + 2);
    }
    return Math.max(24, autoHeight, phaseHeight);
  }

  /** The user's own text for a status key, or "" to use the translated default. */
  protected customStatusText(key: string): string {
    const settings = this.widget()?.customSettings;
    let custom: unknown;
    switch (key) {
      case "RD_AUTO_STARTING":
        custom = settings?.["autoStartingText"];
        break;
      case "RD_AUTO_ADVANCING":
        custom = settings?.["autoAdvancingText"];
        break;
      case "RD_WARMUP":
        custom = settings?.["warmupText"];
        break;
      case "RD_COOLDOWN":
        custom = settings?.["cooldownText"];
        break;
      case "RD_ALLOW_FINISH":
        custom = settings?.["allowFinishText"];
        break;
      default:
        custom = "";
    }
    return typeof custom === "string" ? custom.trim() : "";
  }

  protected displayIsWarmup = computed(() => {
    const custom = this.isWarmup();
    if (custom !== undefined) return custom;
    return this.serviceIsWarmup() ?? false;
  });

  protected displayIsCooldown = computed(() => {
    const custom = this.isCooldown();
    if (custom !== undefined) return custom;
    return this.serviceIsCooldown() ?? false;
  });

  protected displayIsAllowFinish = computed(() => {
    const custom = this.isAllowFinish();
    if (custom !== undefined) return custom;
    return this.serviceIsAllowFinish() ?? false;
  });

  protected effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  private timerText = viewChild<ElementRef<HTMLElement>>("timerText");
  private timerPanel = viewChild<ElementRef<HTMLElement>>("timerPanel");
  private resizeObserver?: ResizeObserver;

  private lastFittedTextLength = 0;
  private lastFittedScaleMode: string | null = null;
  private lastFittedCustomSize = 0;
  private lastFittedWidth = 0;
  private lastFittedHeight = 0;
  private lastFittedTopHeight = 24;
  private lastFittedBottomHeight = 24;

  constructor() {
    effect(() => {
      // Trigger fit only when text character count, labels, or widget configuration change.
      // Crucial: We depend on formattedTimeLength (computed), NOT displayFormattedTime directly,
      // so high-frequency subsecond ticks with identical string lengths do NOT trigger reflows.
      this.formattedTimeLength();
      this.displayAutoStatusLabel();
      this.displayIsWarmup();
      this.displayIsCooldown();
      this.displayIsAllowFinish();
      this.widget();

      // Schedule layout and font fitting outside Angular zone without Zone.js macrotasks.
      this.ngZone.runOutsideAngular(() => {
        queueMicrotask(() => this.fitText());
      });
    });
  }

  ngAfterViewInit() {
    const panelEl = this.timerPanel()?.nativeElement;
    if (panelEl && typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.ngZone.runOutsideAngular(() => {
          this.fitText();
        });
      });
      this.resizeObserver.observe(panelEl);
    }
    this.ngZone.runOutsideAngular(() => {
      this.fitText();
    });

    // Subscribe to high-frequency timer ticks outside Angular zone to update textContent
    // directly without triggering Angular change detection passes (#1170, #1179).
    const timeStream$ =
      this.raceTimeService?.interpolatedFormattedTime$ ??
      this.raceTimeService?.formattedTime$;

    if (timeStream$) {
      this.ngZone.runOutsideAngular(() => {
        this.timeSub = timeStream$.subscribe((time) => {
          this.latestInterpolatedTime = time;
          const textEl = this.timerText()?.nativeElement;
          if (textEl && !this.formattedTime() && !this.isEditor()) {
            const prevLen = textEl.textContent?.length ?? 0;
            if (textEl.firstChild) {
              textEl.firstChild.nodeValue = time;
            } else {
              textEl.textContent = time;
            }
            if (time.length !== prevLen) {
              this.fitText();
            }
          }
        });
      });
    }
  }

  ngOnDestroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.timeSub) {
      this.timeSub.unsubscribe();
    }
    this.latestInterpolatedTime = "";
  }

  private fitText() {
    const textEl = this.timerText()?.nativeElement;
    const panelEl = this.timerPanel()?.nativeElement;
    const widgetData = this.widget();

    if (!textEl || !panelEl) return;

    const rawCustomSize = Number(widgetData?.customSettings?.["timeFontSize"]);
    const customFontSize = rawCustomSize > 0 ? rawCustomSize : 0;
    const hasCustomSize = customFontSize > 0;
    const isAuto = !widgetData || widgetData.scaleMode === "auto";
    if (hasCustomSize && !isAuto) {
      this.applyTimerFontSize(panelEl, customFontSize);
      return;
    }
    if (!isAuto) {
      panelEl.style.removeProperty("--timer-font-size");
      return;
    }

    const textString =
      textEl.textContent?.trim() ||
      untracked(() => this.displayFormattedTime().trim()) ||
      "00:00";
    const panelWidth = panelEl.clientWidth;
    const panelHeight = panelEl.clientHeight;
    const scaleMode = widgetData?.scaleMode || "auto";

    const topReserved = this.reservedSlotHeight("top");
    const bottomReserved = this.reservedSlotHeight("bottom");

    if (
      this.lastFittedTextLength === textString.length &&
      this.lastFittedScaleMode === scaleMode &&
      this.lastFittedCustomSize === customFontSize &&
      Math.abs(this.lastFittedWidth - panelWidth) < 1 &&
      Math.abs(this.lastFittedHeight - panelHeight) < 1 &&
      this.lastFittedTopHeight === topReserved &&
      this.lastFittedBottomHeight === bottomReserved
    ) {
      return;
    }

    this.lastFittedTextLength = textString.length;
    this.lastFittedScaleMode = scaleMode;
    this.lastFittedCustomSize = customFontSize;
    this.lastFittedWidth = panelWidth;
    this.lastFittedHeight = panelHeight;
    this.lastFittedTopHeight = topReserved;
    this.lastFittedBottomHeight = bottomReserved;

    const style = window.getComputedStyle(textEl);
    const fontFamily = style.fontFamily || "'Courier New', Courier, monospace";
    const fontWeight = style.fontWeight || "bold";

    // Use canvas to measure text width without touching the DOM and causing layout thrashing
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    let textWidth = 100;
    if (context) {
      context.font = `${fontWeight} 100px ${fontFamily}`;
      textWidth = context.measureText(textString).width || 1;
    }

    // Height of text at 100px font-size is roughly 100px (line-height is 1)
    const textHeight = 100;

    // Always reserve space for both label slots so timer size stays consistent
    // (each slot grows with larger custom status text sizes or stacked labels).
    const reservedLabelHeight = topReserved + bottomReserved;

    // Pad container bounds (12% horizontal margin, reserve label height vertically)
    const containerWidth = panelEl.clientWidth * 0.88;
    const containerHeight = Math.max(
      1,
      panelEl.clientHeight - reservedLabelHeight,
    );

    const scaleX = containerWidth / textWidth;
    const scaleY = containerHeight / textHeight;
    const scale = Math.min(scaleX, scaleY);

    const baseScaleFactor = widgetData?.textScaleFactor ?? 1;
    const fittedFontSize = Math.floor(100 * scale * baseScaleFactor);
    // In auto-scale mode a Time Font Size setting is the largest size; the text
    // still shrinks when it would not fit (e.g. "02:03.45" in a small box).
    const targetFontSize = hasCustomSize
      ? Math.min(customFontSize, Math.floor(100 * scale))
      : fittedFontSize;

    this.applyTimerFontSize(panelEl, targetFontSize);
  }

  private applyTimerFontSize(panelEl: HTMLElement, fontSize: number): void {
    // Proportional vertical offset so text stays visually centered at any size
    const textOffset = Math.max(0, Math.floor(fontSize * 0.05));
    // Apply via CSS custom property so children scale too
    panelEl.style.setProperty("--timer-font-size", `${fontSize}px`);
    panelEl.style.setProperty("--timer-text-offset", `-${textOffset}px`);
  }
}
