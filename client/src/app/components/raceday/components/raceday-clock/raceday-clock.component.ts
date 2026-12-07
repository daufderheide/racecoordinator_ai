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
  LOCALE_ID,
  NgZone,
  OnDestroy,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from "@angular/core";
import { PartTextStyleDirective } from "@app/directives/part-text-style.directive";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

import {
  AnalogClockStyle,
  AnalogDialShape,
  AnalogHandStyle,
  AnalogNumberStyle,
  AnalogTickStyle,
  BothClockLayout,
  ClockMode,
  computeAnalogAngles,
  DatePosition,
  formatClockDate,
  formatDigitalClock,
  getClockZonedParts,
  getDialNumerals,
  getDialTicks,
  resolveTimeZone,
} from "./clock-format.utils";

interface AnalogPalette {
  face: string;
  border: string;
  tick: string;
  minuteTick: string;
  number: string;
  hourHand: string;
  minuteHand: string;
  secondHand: string;
  centerCap: string;
  innerRing: string;
}

const ANALOG_STYLE_PALETTES: Record<AnalogClockStyle, AnalogPalette> = {
  classic: {
    face: "#0f172a",
    border: "#94a3b8",
    tick: "#e2e8f0",
    minuteTick: "rgba(226, 232, 240, 0.45)",
    number: "#f8fafc",
    hourHand: "#f8fafc",
    minuteHand: "#e2e8f0",
    secondHand: "#ef4444",
    centerCap: "#f8fafc",
    innerRing: "rgba(148, 163, 184, 0.25)",
  },
  modern: {
    face: "#111827",
    border: "#38bdf8",
    tick: "#38bdf8",
    minuteTick: "rgba(148, 163, 184, 0.35)",
    number: "#f1f5f9",
    hourHand: "#f8fafc",
    minuteHand: "#38bdf8",
    secondHand: "#f59e0b",
    centerCap: "#38bdf8",
    innerRing: "rgba(56, 189, 248, 0.22)",
  },
  railway: {
    face: "#f8fafc",
    border: "#1e293b",
    tick: "#0f172a",
    minuteTick: "rgba(15, 23, 42, 0.55)",
    number: "#0f172a",
    hourHand: "#0f172a",
    minuteHand: "#0f172a",
    secondHand: "#dc2626",
    centerCap: "#dc2626",
    innerRing: "rgba(15, 23, 42, 0.14)",
  },
  chronograph: {
    face: "#090d16",
    border: "#e9c507",
    tick: "#f8fafc",
    minuteTick: "rgba(233, 197, 7, 0.45)",
    number: "#e9c507",
    hourHand: "#ffffff",
    minuteHand: "#e9c507",
    secondHand: "#ef4444",
    centerCap: "#e9c507",
    innerRing: "rgba(233, 197, 7, 0.3)",
  },
  retro: {
    face: "#1c1917",
    border: "#d97706",
    tick: "#fde68a",
    minuteTick: "rgba(253, 230, 138, 0.4)",
    number: "#fef3c7",
    hourHand: "#fef3c7",
    minuteHand: "#fde68a",
    secondHand: "#f97316",
    centerCap: "#d97706",
    innerRing: "rgba(217, 119, 6, 0.3)",
  },
};

@Component({
  standalone: true,
  selector: "app-raceday-clock",
  templateUrl: "./raceday-clock.component.html",
  styleUrls: ["./raceday-clock.component.css"],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, PartTextStyleDirective],
})
export class RacedayClockComponent implements AfterViewInit, OnDestroy {
  widget = input<AbsoluteWidgetNode | null>(null);
  isEditor = input<boolean>(false);
  currentTime = input<Date | number | null>(null);

  private readonly locale = inject(LOCALE_ID);
  private readonly ngZone = inject(NgZone);

  private readonly liveNowMs = signal<number>(Date.now());
  private readonly blinkVisible = signal<boolean>(true);

  private clockPanel = viewChild<ElementRef<HTMLElement>>("clockPanel");
  private digitalTimeEl = viewChild<ElementRef<HTMLElement>>("digitalTimeEl");
  private hourHandGroup = viewChild<ElementRef<SVGGElement>>("hourHandGroup");
  private minuteHandGroup =
    viewChild<ElementRef<SVGGElement>>("minuteHandGroup");
  private secondHandGroup =
    viewChild<ElementRef<SVGGElement>>("secondHandGroup");

  private resizeObserver?: ResizeObserver;
  private intervalId: any = null;
  private rafId: number | null = null;
  private lastFittedSignature = "";

  protected readonly effectiveSettings = computed(
    () => this.widget()?.customSettings || {},
  );

  protected readonly clockMode = computed<ClockMode>(() => {
    const m = this.effectiveSettings()["clockMode"];
    return m === "analog" || m === "both" ? m : "digital";
  });

  protected readonly bothLayout = computed<BothClockLayout>(() => {
    const l = this.effectiveSettings()["bothLayout"];
    return l === "side-by-side" || l === "overlay" ? l : "stacked";
  });

  protected readonly showDigital = computed(
    () => this.clockMode() === "digital" || this.clockMode() === "both",
  );

  protected readonly showAnalog = computed(
    () => this.clockMode() === "analog" || this.clockMode() === "both",
  );

  protected readonly effectiveTimeZone = computed(() =>
    resolveTimeZone(
      this.effectiveSettings()["timezone"],
      this.effectiveSettings()["customTimezone"],
    ),
  );

  protected readonly activeDate = computed(() => {
    const override = this.currentTime();
    if (override instanceof Date) return override;
    if (typeof override === "number" && Number.isFinite(override)) {
      return new Date(override);
    }
    return new Date(this.liveNowMs());
  });

  protected readonly zonedParts = computed(() =>
    getClockZonedParts(
      this.activeDate(),
      this.locale,
      this.effectiveTimeZone(),
    ),
  );

  protected readonly digital = computed(() =>
    formatDigitalClock(this.zonedParts(), this.effectiveSettings()),
  );

  protected readonly blinkSeparator = computed(
    () => this.effectiveSettings()["blinkSeparator"] === true,
  );

  protected readonly isSeparatorDimmed = computed(
    () => this.blinkSeparator() && !this.blinkVisible(),
  );

  protected readonly tabularDigits = computed(
    () => this.effectiveSettings()["tabularDigits"] !== false,
  );

  protected readonly digitalGlow = computed(
    () => this.effectiveSettings()["digitalGlow"] === true,
  );

  protected readonly innerShadow = computed(
    () => this.effectiveSettings()["clockInnerShadow"] === true,
  );

  protected readonly showDate = computed(
    () => this.effectiveSettings()["showDate"] === true,
  );

  protected readonly datePosition = computed<DatePosition>(() => {
    const pos = this.effectiveSettings()["datePosition"];
    if (pos === "above") return "above";
    if (pos === "inline" && this.clockMode() !== "analog") return "inline";
    return "below";
  });

  protected readonly formattedDate = computed(() => {
    if (!this.showDate()) return "";
    return formatClockDate(
      this.activeDate(),
      this.zonedParts(),
      this.effectiveSettings(),
      this.locale,
      this.effectiveTimeZone(),
    );
  });

  protected readonly showTimezoneLabel = computed(
    () => this.effectiveSettings()["showTimezoneLabel"] === true,
  );

  protected readonly timezoneLabel = computed(() => {
    if (!this.showTimezoneLabel()) return "";
    return this.zonedParts().timezoneName || this.effectiveTimeZone() || "";
  });

  protected readonly effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  // Analog configuration
  protected readonly analogStyle = computed<AnalogClockStyle>(() => {
    const s = this.effectiveSettings()["analogStyle"];
    return s === "modern" ||
      s === "railway" ||
      s === "chronograph" ||
      s === "retro"
      ? s
      : "classic";
  });

  protected readonly dialShape = computed<AnalogDialShape>(() =>
    this.effectiveSettings()["dialShape"] === "rounded-square"
      ? "rounded-square"
      : "circle",
  );

  protected readonly numberStyle = computed<AnalogNumberStyle>(() => {
    const n = this.effectiveSettings()["numberStyle"];
    return n === "quarterly" || n === "roman" || n === "none" ? n : "arabic";
  });

  protected readonly tickStyle = computed<AnalogTickStyle>(() => {
    const t = this.effectiveSettings()["tickStyle"];
    return t === "hours" || t === "dots" || t === "none"
      ? t
      : "hours-and-minutes";
  });

  protected readonly handStyle = computed<AnalogHandStyle>(() => {
    const h = this.effectiveSettings()["handStyle"];
    return h === "classic" || h === "lollipop" || h === "skeleton"
      ? h
      : "tapered";
  });

  protected readonly showAnalogSeconds = computed(
    () => this.effectiveSettings()["showAnalogSeconds"] !== false,
  );

  protected readonly secondHandMotion = computed<"tick" | "sweep">(() =>
    this.effectiveSettings()["secondHandMotion"] === "sweep" ? "sweep" : "tick",
  );

  protected readonly showInnerRing = computed(
    () => this.effectiveSettings()["showInnerRing"] !== false,
  );

  protected readonly showCenterCap = computed(
    () => this.effectiveSettings()["showCenterCap"] !== false,
  );

  protected readonly analogShadow = computed(
    () => this.effectiveSettings()["analogShadow"] !== false,
  );

  protected readonly dialBorderWidth = computed(() => {
    const raw = this.effectiveSettings()["dialBorderWidth"];
    const n = raw === undefined || raw === null ? 3 : Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(16, n)) : 3;
  });

  protected readonly palette = computed<AnalogPalette>(() => {
    const base = ANALOG_STYLE_PALETTES[this.analogStyle()];
    const s = this.effectiveSettings();
    const pick = (key: string, fallback: string) => {
      const val = s[key];
      return typeof val === "string" && val.trim() ? val.trim() : fallback;
    };
    return {
      face: pick("dialFaceColor", base.face),
      border: pick("dialBorderColor", base.border),
      tick: pick("dialTickColor", base.tick),
      minuteTick: pick("dialTickColor", base.minuteTick),
      number: pick("dialNumberColor", base.number),
      hourHand: pick("hourHandColor", base.hourHand),
      minuteHand: pick("minuteHandColor", base.minuteHand),
      secondHand: pick("secondHandColor", base.secondHand),
      centerCap: pick("centerCapColor", base.centerCap),
      innerRing: base.innerRing,
    };
  });

  protected readonly dialNumerals = computed(() =>
    getDialNumerals(
      this.numberStyle(),
      this.numberStyle() === "roman" ? 63 : 66,
    ),
  );

  protected readonly dialTicks = computed(() =>
    getDialTicks(this.tickStyle(), 90),
  );

  protected readonly analogAngles = computed(() =>
    computeAnalogAngles(this.zonedParts(), this.secondHandMotion() === "sweep"),
  );

  protected readonly analogNumberFontSize = computed(() => {
    const raw = Number(this.effectiveSettings()["analogNumberFontSize"]);
    return Number.isFinite(raw) && raw > 0 ? raw : 16;
  });

  protected readonly digitalLengthSignature = computed(() => {
    const d = this.digital();
    const date = this.formattedDate();
    const tz = this.timezoneLabel();
    return `${d.fullText.length}|${date.length}|${tz.length}|${this.clockMode()}|${this.bothLayout()}|${this.datePosition()}`;
  });

  constructor() {
    effect(() => {
      this.digitalLengthSignature();
      this.widget();
      this.ngZone.runOutsideAngular(() => {
        queueMicrotask(() => this.fitDigitalText());
      });
    });

    effect((onCleanup) => {
      const override = this.currentTime();
      const sweep =
        this.showAnalog() &&
        this.showAnalogSeconds() &&
        this.secondHandMotion() === "sweep";
      const blink = this.blinkSeparator();

      if (override !== null) {
        return;
      }

      this.ngZone.runOutsideAngular(() => {
        if (sweep) {
          let lastSec = Math.floor(Date.now() / 1000);
          let lastHalf = Math.floor(Date.now() / 500);
          const tickFrame = () => {
            const now = Date.now();
            const d = new Date(now);
            const parts = getClockZonedParts(
              d,
              this.locale,
              untracked(() => this.effectiveTimeZone()),
            );
            const angles = computeAnalogAngles(parts, true);
            this.applyAnalogTransforms(
              angles.hourDeg,
              angles.minuteDeg,
              angles.secondDeg,
            );

            const sec = Math.floor(now / 1000);
            const half = Math.floor(now / 500);
            if (sec !== lastSec || (blink && half !== lastHalf)) {
              lastSec = sec;
              lastHalf = half;
              this.ngZone.run(() => {
                this.liveNowMs.set(now);
                if (blink) {
                  this.blinkVisible.set(half % 2 === 0);
                }
              });
            }
            this.rafId = requestAnimationFrame(tickFrame);
          };
          this.rafId = requestAnimationFrame(tickFrame);
        } else {
          let lastSec = Math.floor(Date.now() / 1000);
          let lastHalf = Math.floor(Date.now() / 500);
          this.intervalId = setInterval(() => {
            const now = Date.now();
            const sec = Math.floor(now / 1000);
            const half = Math.floor(now / 500);
            if (sec !== lastSec || (blink && half !== lastHalf)) {
              lastSec = sec;
              lastHalf = half;
              this.ngZone.run(() => {
                this.liveNowMs.set(now);
                if (blink) {
                  this.blinkVisible.set(half % 2 === 0);
                } else {
                  this.blinkVisible.set(true);
                }
              });
            }
          }, 200);
        }
      });

      onCleanup(() => {
        this.stopTicking();
      });
    });
  }

  ngAfterViewInit(): void {
    const panelEl = this.clockPanel()?.nativeElement;
    if (panelEl && typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.ngZone.runOutsideAngular(() => {
          this.fitDigitalText();
        });
      });
      this.resizeObserver.observe(panelEl);
    }
    this.ngZone.runOutsideAngular(() => {
      this.fitDigitalText();
    });
  }

  ngOnDestroy(): void {
    this.stopTicking();
    this.resizeObserver?.disconnect();
  }

  private stopTicking(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private applyAnalogTransforms(
    hourDeg: number,
    minuteDeg: number,
    secondDeg: number,
  ): void {
    this.hourHandGroup()?.nativeElement.setAttribute(
      "transform",
      `rotate(${hourDeg} 100 100)`,
    );
    this.minuteHandGroup()?.nativeElement.setAttribute(
      "transform",
      `rotate(${minuteDeg} 100 100)`,
    );
    this.secondHandGroup()?.nativeElement.setAttribute(
      "transform",
      `rotate(${secondDeg} 100 100)`,
    );
  }

  private fitDigitalText(): void {
    const panelEl = this.clockPanel()?.nativeElement;
    const timeEl = this.digitalTimeEl()?.nativeElement;
    const widgetData = this.widget();
    if (!panelEl || !timeEl || !this.showDigital()) return;

    const settings = widgetData?.customSettings || {};
    const rawCustomSize = Number(settings["timeFontSize"]);
    const customSize = rawCustomSize > 0 ? rawCustomSize : 0;
    const isAuto = !widgetData || widgetData.scaleMode === "auto";

    if (!isAuto) {
      if (customSize > 0) {
        panelEl.style.setProperty("--clock-time-font-size", `${customSize}px`);
      } else {
        panelEl.style.removeProperty("--clock-time-font-size");
      }
      return;
    }

    const d = untracked(() => this.digital());
    const sampleCore = `${d.hoursText}${d.separator}${d.minutesText}${d.showSeconds ? `${d.separator}${d.secondsText}` : ""}`;
    const panelWidth = panelEl.clientWidth;
    const panelHeight = panelEl.clientHeight;
    if (panelWidth <= 0 || panelHeight <= 0) return;

    const mode = untracked(() => this.clockMode());
    const bothLayout = untracked(() => this.bothLayout());
    const showDate = untracked(() => this.showDate());
    const datePos = untracked(() => this.datePosition());

    const sig = `${sampleCore.length}|${d.amPmText.length}|${panelWidth}|${panelHeight}|${customSize}|${mode}|${bothLayout}|${showDate}|${datePos}|${settings["timeFontFamily"] || ""}|${settings["timeFontWeight"] || ""}`;
    if (sig === this.lastFittedSignature) return;
    this.lastFittedSignature = sig;

    let availWidth = panelWidth * 0.86;
    let availHeight = panelHeight * 0.72;

    if (mode === "both") {
      if (bothLayout === "side-by-side") {
        availWidth = panelWidth * 0.5;
        availHeight = panelHeight * 0.68;
      } else if (bothLayout === "overlay") {
        const dialSize = Math.min(panelWidth, panelHeight);
        availWidth = dialSize * 0.44;
        availHeight = dialSize * 0.16;
      } else {
        availHeight = panelHeight * 0.24;
      }
    } else {
      if (showDate && datePos !== "inline") {
        availHeight = panelHeight * 0.54;
      } else if (showDate && datePos === "inline") {
        availWidth = panelWidth * 0.56;
      }
    }

    if (d.amPmText) {
      availWidth *= 0.84;
    }

    const computedStyle = window.getComputedStyle(timeEl);
    const fontFamily =
      settings["timeFontFamily"] || computedStyle.fontFamily || "sans-serif";
    const fontWeight =
      settings["timeFontWeight"] || computedStyle.fontWeight || "bold";

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let measuredWidth = sampleCore.length * 60;
    if (ctx) {
      ctx.font = `${fontWeight} 100px ${fontFamily}`;
      measuredWidth = ctx.measureText(sampleCore).width || measuredWidth;
    }

    const scaleX = availWidth / measuredWidth;
    const scaleY = availHeight / 100;
    const scale = Math.max(0.08, Math.min(scaleX, scaleY));
    const baseScaleFactor = widgetData?.textScaleFactor ?? 1;
    const fitted = Math.max(8, Math.floor(100 * scale * baseScaleFactor));
    const targetSize = customSize > 0 ? Math.min(customSize, fitted) : fitted;

    panelEl.style.setProperty("--clock-time-font-size", `${targetSize}px`);
  }
}
