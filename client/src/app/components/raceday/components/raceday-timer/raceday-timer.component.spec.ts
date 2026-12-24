import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { BehaviorSubject, of } from "rxjs";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceTimeService } from "@app/services/race-time.service";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayTimerComponent } from "./raceday-timer.component";
import { RacedayTimerHarness } from "./testing/raceday-timer.harness";

describe("RacedayTimerComponent", () => {
  let component: RacedayTimerComponent;
  let fixture: ComponentFixture<RacedayTimerComponent>;
  let harness: RacedayTimerHarness;
  let originalOnError: any;

  beforeEach(async () => {
    mockTranslationService.translate.and.callFake((key: string) => key);

    originalOnError = window.onerror;
    window.onerror = function (message, url, line, col, error) {
      const msgStr = String(message || "");
      if (
        msgStr.includes("ResizeObserver loop") ||
        msgStr.includes("ResizeObserver loop limit exceeded")
      ) {
        return true;
      }
      return originalOnError
        ? originalOnError.call(window, message, url, line, col, error)
        : false;
    };

    await TestBed.configureTestingModule({
      imports: [RacedayTimerComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayTimerComponent);
    component = fixture.componentInstance;
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      RacedayTimerHarness,
    );
    fixture.detectChanges();
  });

  afterEach(() => {
    if (originalOnError !== undefined) {
      window.onerror = originalOnError;
    }
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should apply custom background color from customSettings", () => {
    fixture.componentRef.setInput("widget", {
      id: "timer-1",
      widgetType: "timer",
      x: 0,
      y: 0,
      width: 200,
      height: 100,
      zIndex: 1,
      customSettings: {
        backgroundColor: "#123456",
      },
    });
    fixture.detectChanges();

    const panelEl = fixture.nativeElement.querySelector(".timer-panel");
    expect(panelEl.style.backgroundColor).toBe("rgb(18, 52, 86)");
  });

  it("should apply custom background color from widget.backgroundColor as fallback", () => {
    fixture.componentRef.setInput("widget", {
      id: "timer-2",
      widgetType: "timer",
      x: 0,
      y: 0,
      width: 200,
      height: 100,
      zIndex: 1,
      backgroundColor: "#223344",
      customSettings: {},
    });
    fixture.detectChanges();

    const panelEl = fixture.nativeElement.querySelector(".timer-panel");
    expect(panelEl.style.backgroundColor).toBe("rgb(34, 51, 68)");
  });

  it("should leave background-color empty when not set", () => {
    fixture.componentRef.setInput("widget", {
      id: "timer-3",
      widgetType: "timer",
      x: 0,
      y: 0,
      width: 200,
      height: 100,
      zIndex: 1,
      customSettings: {},
    });
    fixture.detectChanges();

    const panelEl = fixture.nativeElement.querySelector(".timer-panel");
    expect(panelEl.style.backgroundColor).toBe("");
  });

  it("should render time string and handle conditional labels", async () => {
    fixture.componentRef.setInput("formattedTime", "02:30.000");
    fixture.componentRef.setInput("autoStatusLabel", "");
    fixture.componentRef.setInput("isWarmup", false);
    fixture.componentRef.setInput("isCooldown", false);
    fixture.componentRef.setInput("showCountdownOverlay", false);

    fixture.detectChanges();

    expect(await harness.getTimeText()).toBe("02:30.000");
    expect(await harness.getStatusLabel()).toBeNull();
    expect(await harness.getWarmupLabel()).toBeNull();
    expect(await harness.getCooldownLabel()).toBeNull();

    // With warmup and status labels active
    fixture.componentRef.setInput("autoStatusLabel", "RD_PAUSED");
    fixture.componentRef.setInput("isWarmup", true);
    fixture.componentRef.setInput("isCooldown", false);
    fixture.detectChanges();

    expect(await harness.getStatusLabel()).toBe("RD_PAUSED");
    expect(await harness.getWarmupLabel()).toBe("RD_WARMUP");
    expect(await harness.getCooldownLabel()).toBeNull();

    // With cooldown active instead of warmup
    fixture.componentRef.setInput("isWarmup", false);
    fixture.componentRef.setInput("isCooldown", true);
    fixture.detectChanges();

    expect(await harness.getStatusLabel()).toBe("RD_PAUSED");
    expect(await harness.getWarmupLabel()).toBe("RD_COOLDOWN");
    expect(await harness.getCooldownLabel()).toBe("RD_COOLDOWN");

    // Hide status label when countdown overlay is active
    fixture.componentRef.setInput("showCountdownOverlay", true);
    fixture.detectChanges();

    expect(await harness.getStatusLabel()).toBeNull();
  });

  it("should apply custom style settings for timer text when widget input is set", () => {
    const mockWidget: any = {
      widgetType: "timer",
      customSettings: {
        timeFontFamily: "Arial",
        timeFontSize: 85,
        timeTextColor: "#ff0000",
      },
    };
    fixture.componentRef.setInput("widget", mockWidget);
    fixture.componentRef.setInput("autoStatusLabel", "RD_PAUSED");
    fixture.componentRef.setInput("isWarmup", true);
    fixture.detectChanges();

    const timerTextEl = fixture.nativeElement.querySelector(".timer-text");
    expect(timerTextEl.style.fontFamily).toBe("Arial");
    expect(timerTextEl.style.fontSize).toBe("85px");
    expect(timerTextEl.style.color).toBe("rgb(255, 0, 0)");
  });

  it("should use the application font for status labels and keep the selected clock font", () => {
    fixture.componentRef.setInput("widget", {
      widgetType: "timer",
      customSettings: { timeFontFamily: "Orbitron" },
    });
    fixture.componentRef.setInput("autoStatusLabel", "RD_PAUSED");
    fixture.componentRef.setInput("isWarmup", true);
    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector(".status-label");
    const warmup = fixture.nativeElement.querySelector(".warmup-label");
    const clock = fixture.nativeElement.querySelector(".timer-text");

    expect(getComputedStyle(status).fontFamily).toContain("Segoe UI");
    expect(getComputedStyle(warmup).fontFamily).toBe(
      getComputedStyle(status).fontFamily,
    );
    expect(getComputedStyle(clock).fontFamily).toBe("Orbitron");
  });

  it("should apply custom font sizes for timer text even when scaleMode is auto", () => {
    const mockWidget: any = {
      widgetType: "timer",
      scaleMode: "auto",
      customSettings: {
        timeFontFamily: "Arial",
        timeFontSize: 85,
        timeTextColor: "#ff0000",
      },
    };
    fixture.componentRef.setInput("widget", mockWidget);
    fixture.detectChanges();
    (component as any).fitText();

    const timerTextEl = fixture.nativeElement.querySelector(".timer-text");
    const timerPanelEl = fixture.nativeElement.querySelector(".timer-panel");
    expect(timerTextEl.style.fontSize).toBe("85px");
    // the custom size is the maximum; it may only shrink to fit the panel
    const applied = parseInt(
      timerPanelEl.style.getPropertyValue("--timer-font-size"),
      10,
    );
    expect(applied).toBeGreaterThan(0);
    expect(applied).toBeLessThanOrEqual(85);
  });

  it("should keep the custom time font size when it fits and shrink it when it does not (auto)", () => {
    const panelEl = () =>
      fixture.nativeElement.querySelector(".timer-panel") as HTMLElement;
    const run = (w: number, h: number) => {
      fixture.componentRef.setInput("widget", {
        widgetType: "timer",
        scaleMode: "auto",
        customSettings: { timeFontSize: 60 },
      } as any);
      fixture.detectChanges();
      Object.defineProperty(panelEl(), "clientWidth", {
        value: w,
        configurable: true,
      });
      Object.defineProperty(panelEl(), "clientHeight", {
        value: h,
        configurable: true,
      });
      (component as any).lastFittedWidth = -1;
      (component as any).fitText();
      return parseInt(
        panelEl().style.getPropertyValue("--timer-font-size"),
        10,
      );
    };
    expect(run(2000, 600)).toBe(60);
    expect(run(120, 90)).toBeLessThan(60);
  });

  it("should use the custom time font size as-is in fixed scale mode", () => {
    fixture.componentRef.setInput("widget", {
      widgetType: "timer",
      scaleMode: "fixed",
      customSettings: { timeFontSize: 70 },
    } as any);
    fixture.detectChanges();
    (component as any).fitText();
    const panel = fixture.nativeElement.querySelector(".timer-panel");
    expect(panel.style.getPropertyValue("--timer-font-size")).toBe("70px");
  });

  describe("editor mode mock time formatting", () => {
    it("should display mock time according to timeDisplayFormat in editor mode", async () => {
      fixture.componentRef.setInput("isEditor", true);

      // Default dynamic format
      fixture.componentRef.setInput("widget", {
        widgetType: "timer",
        customSettings: { timeDisplayFormat: "dynamic" },
      });
      fixture.detectChanges();
      expect(await harness.getTimeText()).toBe("2:03");

      // mm_ss format
      fixture.componentRef.setInput("widget", {
        widgetType: "timer",
        customSettings: { timeDisplayFormat: "mm_ss" },
      });
      fixture.detectChanges();
      expect(await harness.getTimeText()).toBe("02:03");

      // m_ss format
      fixture.componentRef.setInput("widget", {
        widgetType: "timer",
        customSettings: { timeDisplayFormat: "m_ss" },
      });
      fixture.detectChanges();
      expect(await harness.getTimeText()).toBe("2:03");

      // hh_mm_ss format
      fixture.componentRef.setInput("widget", {
        widgetType: "timer",
        customSettings: { timeDisplayFormat: "hh_mm_ss" },
      });
      fixture.detectChanges();
      expect(await harness.getTimeText()).toBe("00:02:03");

      // seconds format
      fixture.componentRef.setInput("widget", {
        widgetType: "timer",
        customSettings: { timeDisplayFormat: "seconds" },
      });
      fixture.detectChanges();
      expect(await harness.getTimeText()).toBe("123");
    });

    it("should display subseconds in editor mode when subsecondMode is always", async () => {
      fixture.componentRef.setInput("isEditor", true);
      fixture.componentRef.setInput("widget", {
        widgetType: "timer",
        customSettings: {
          timeDisplayFormat: "mm_ss",
          timeSubsecondMode: "always",
          timeSubsecondDecimals: 2,
        },
      });
      fixture.detectChanges();
      expect(await harness.getTimeText()).toBe("02:03.45");
    });

    it("should prioritize formattedTime input over mock time even in editor mode", async () => {
      fixture.componentRef.setInput("isEditor", true);
      fixture.componentRef.setInput("formattedTime", "99:99");
      fixture.componentRef.setInput("widget", {
        widgetType: "timer",
        customSettings: { timeDisplayFormat: "hh_mm_ss" },
      });
      fixture.detectChanges();
      expect(await harness.getTimeText()).toBe("99:99");
    });
  });

  it("should render with timer-panel and timer-text classes for styling", () => {
    fixture.componentRef.setInput("formattedTime", "01:23");
    fixture.detectChanges();
    const timerPanel = fixture.nativeElement.querySelector(".timer-panel");
    const timerText = fixture.nativeElement.querySelector(".timer-text");
    expect(timerPanel).toBeTruthy();
    expect(timerText).toBeTruthy();
    expect(timerText.textContent.trim()).toBe("01:23");
  });

  it("should apply timer-warmup class during warmup state", () => {
    fixture.componentRef.setInput("formattedTime", "01:23");
    fixture.componentRef.setInput("isWarmup", true);
    fixture.detectChanges();
    const timerText = fixture.nativeElement.querySelector(".timer-text");
    expect(timerText.classList.contains("timer-warmup")).toBe(true);
    expect(timerText.classList.contains("timer-auto")).toBe(false);
  });

  it("should apply timer-warmup class during cooldown state", () => {
    fixture.componentRef.setInput("formattedTime", "01:23");
    fixture.componentRef.setInput("isWarmup", false);
    fixture.componentRef.setInput("isCooldown", true);
    fixture.detectChanges();
    const timerText = fixture.nativeElement.querySelector(".timer-text");
    expect(timerText.classList.contains("timer-warmup")).toBe(true);
    expect(timerText.classList.contains("timer-auto")).toBe(false);
  });

  it("should apply timer-auto class during auto-start/auto-advance (not warmup or cooldown)", () => {
    fixture.componentRef.setInput("formattedTime", "01:23");
    fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_START");
    fixture.componentRef.setInput("isWarmup", false);
    fixture.componentRef.setInput("isCooldown", false);
    fixture.componentRef.setInput("showCountdownOverlay", false);
    fixture.detectChanges();
    const timerText = fixture.nativeElement.querySelector(".timer-text");
    expect(timerText.classList.contains("timer-auto")).toBe(true);
    expect(timerText.classList.contains("timer-warmup")).toBe(false);
  });

  it("should not apply timer-auto class during countdown overlay", () => {
    fixture.componentRef.setInput("formattedTime", "01:23");
    fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_START");
    fixture.componentRef.setInput("isWarmup", false);
    fixture.componentRef.setInput("showCountdownOverlay", true);
    fixture.detectChanges();
    const timerText = fixture.nativeElement.querySelector(".timer-text");
    expect(timerText.classList.contains("timer-auto")).toBe(false);
  });

  it("should not apply timer-auto class during warmup even with auto status", () => {
    fixture.componentRef.setInput("formattedTime", "01:23");
    fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_START");
    fixture.componentRef.setInput("isWarmup", true);
    fixture.componentRef.setInput("showCountdownOverlay", false);
    fixture.detectChanges();
    const timerText = fixture.nativeElement.querySelector(".timer-text");
    expect(timerText.classList.contains("timer-warmup")).toBe(true);
    expect(timerText.classList.contains("timer-auto")).toBe(false);
  });

  it("should not apply timer-auto class during cooldown even with auto status", () => {
    fixture.componentRef.setInput("formattedTime", "01:23");
    fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_ADVANCING");
    fixture.componentRef.setInput("isWarmup", false);
    fixture.componentRef.setInput("isCooldown", true);
    fixture.componentRef.setInput("showCountdownOverlay", false);
    fixture.detectChanges();
    const timerText = fixture.nativeElement.querySelector(".timer-text");
    expect(timerText.classList.contains("timer-warmup")).toBe(true);
    expect(timerText.classList.contains("timer-auto")).toBe(false);
  });

  it("should fallback to RaceTimeService when inputs are not provided", async () => {
    const mockRaceTimeService = {
      formattedTime: "04:56.7",
      formattedTime$: of("04:56.7"),
      autoStatusLabel: "RD_AUTO_ADVANCING",
      autoStatusLabel$: of("RD_AUTO_ADVANCING"),
      isWarmup: true,
      isWarmup$: of(true),
      isCooldown: false,
      isCooldown$: of(false),
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RacedayTimerComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: RaceTimeService, useValue: mockRaceTimeService },
      ],
    }).compileComponents();

    const localFixture = TestBed.createComponent(RacedayTimerComponent);
    const localHarness = await TestbedHarnessEnvironment.harnessForFixture(
      localFixture,
      RacedayTimerHarness,
    );
    localFixture.detectChanges();

    expect(await localHarness.getTimeText()).toBe("04:56.7");
    expect(await localHarness.getStatusLabel()).toBe("RD_AUTO_ADVANCING");
    expect(await localHarness.getWarmupLabel()).toBe("RD_WARMUP");
    expect(await localHarness.getCooldownLabel()).toBeNull();
  });

  it("prioritizes interpolatedFormattedTime$ over formattedTime$ from RaceTimeService", async () => {
    const mockRaceTimeService = {
      formattedTime: "04:56.7",
      formattedTime$: of("04:56.7"),
      interpolatedFormattedTime$: of("04:56.25"),
      autoStatusLabel: "",
      autoStatusLabel$: of(""),
      isWarmup: false,
      isWarmup$: of(false),
      isCooldown: false,
      isCooldown$: of(false),
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RacedayTimerComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: RaceTimeService, useValue: mockRaceTimeService },
      ],
    }).compileComponents();

    const localFixture = TestBed.createComponent(RacedayTimerComponent);
    const localHarness = await TestbedHarnessEnvironment.harnessForFixture(
      localFixture,
      RacedayTimerHarness,
    );
    localFixture.detectChanges();

    expect(await localHarness.getTimeText()).toBe("04:56.25");
  });

  it("does not update serviceFormattedTime signal when interpolatedFormattedTime$ ticks", () => {
    const formattedSubject = new BehaviorSubject<string>("01:00.00");
    const interpolatedSubject = new BehaviorSubject<string>("01:00.00");
    const mockService = {
      formattedTime: "01:00.00",
      formattedTime$: formattedSubject.asObservable(),
      interpolatedFormattedTime$: interpolatedSubject.asObservable(),
      autoStatusLabel: "",
      autoStatusLabel$: of(""),
      isWarmup: false,
      isWarmup$: of(false),
      isCooldown: false,
      isCooldown$: of(false),
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [RacedayTimerComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: RaceTimeService, useValue: mockService },
      ],
    });

    const localFixture = TestBed.createComponent(RacedayTimerComponent);
    localFixture.detectChanges();

    const timerTextEl = localFixture.nativeElement.querySelector(".timer-text");
    expect(timerTextEl.textContent.trim()).toBe("01:00.00");

    // The internal signal must track authoritative formattedTime$, NOT the 60fps interpolated stream
    expect((localFixture.componentInstance as any).serviceFormattedTime()).toBe(
      "01:00.00",
    );

    // Emit 60fps tick on interpolated stream
    interpolatedSubject.next("01:00.05");

    // Direct DOM text is updated in-place outside Angular
    expect(timerTextEl.textContent.trim()).toBe("01:00.05");

    // Signal must remain unchanged to avoid change detection storm (#1170, #1179)
    expect((localFixture.componentInstance as any).serviceFormattedTime()).toBe(
      "01:00.00",
    );

    // Change detection pass must preserve the interpolated text without reverting to stale 100ms time
    localFixture.detectChanges();
    expect(timerTextEl.textContent.trim()).toBe("01:00.05");
  });

  it("should fallback to RaceTimeService for isCooldown when inputs are not provided", async () => {
    const mockRaceTimeService = {
      formattedTime: "00:04.0",
      formattedTime$: of("00:04.0"),
      autoStatusLabel: "RD_AUTO_ADVANCING",
      autoStatusLabel$: of("RD_AUTO_ADVANCING"),
      isWarmup: false,
      isWarmup$: of(false),
      isCooldown: true,
      isCooldown$: of(true),
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RacedayTimerComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: RaceTimeService, useValue: mockRaceTimeService },
      ],
    }).compileComponents();

    const localFixture = TestBed.createComponent(RacedayTimerComponent);
    const localHarness = await TestbedHarnessEnvironment.harnessForFixture(
      localFixture,
      RacedayTimerHarness,
    );
    localFixture.detectChanges();

    expect(await localHarness.getTimeText()).toBe("00:04.0");
    expect(await localHarness.getStatusLabel()).toBe("RD_AUTO_ADVANCING");
    expect(await localHarness.getWarmupLabel()).toBe("RD_COOLDOWN");
    expect(await localHarness.getCooldownLabel()).toBe("RD_COOLDOWN");
  });

  it("should skip fitText layout calculations when text length and container dimensions are unchanged", () => {
    const textEl = fixture.nativeElement.querySelector(".timer-text");
    const panelEl = fixture.nativeElement.querySelector(".timer-panel");
    spyOnProperty(panelEl, "clientWidth", "get").and.returnValue(200);
    spyOnProperty(panelEl, "clientHeight", "get").and.returnValue(100);

    const setPropertySpy = spyOn(
      panelEl.style,
      "setProperty",
    ).and.callThrough();

    // First fitting
    textEl.textContent = "01:23.45";
    (component as any).fitText();
    const firstCallCount = setPropertySpy.calls.count();
    expect(firstCallCount).toBeGreaterThan(0);

    // Second fitting with identical length and dimensions ("01:23.46")
    textEl.textContent = "01:23.46";
    (component as any).fitText();

    // setProperty should not be called again because of cache hit
    expect(setPropertySpy.calls.count()).toBe(firstCallCount);

    // Third fitting with different length ("1:23.46")
    textEl.textContent = "1:23.46";
    (component as any).fitText();

    expect(setPropertySpy.calls.count()).toBeGreaterThan(firstCallCount);
  });

  it("should directly update timer textContent without angular change detection when raceTimeService emits", () => {
    const formattedSubject = new BehaviorSubject<string>("01:00.00");
    const mockService = {
      formattedTime: "01:00.00",
      formattedTime$: formattedSubject.asObservable(),
      autoStatusLabel: "",
      autoStatusLabel$: of(""),
      isWarmup: false,
      isWarmup$: of(false),
      isCooldown: false,
      isCooldown$: of(false),
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [RacedayTimerComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: RaceTimeService, useValue: mockService },
      ],
    });

    const localFixture = TestBed.createComponent(RacedayTimerComponent);
    localFixture.detectChanges();

    const timerTextEl = localFixture.nativeElement.querySelector(".timer-text");
    expect(timerTextEl.textContent.trim()).toBe("01:00.00");

    // Emit new time outside Angular
    formattedSubject.next("01:00.01");
    // Verify direct DOM update occurred without calling fixture.detectChanges()
    expect(timerTextEl.textContent.trim()).toBe("01:00.01");
  });

  it("should directly update timer textContent via interpolatedFormattedTime$ without angular change detection", () => {
    const formattedSubject = new BehaviorSubject<string>("01:00.00");
    const interpolatedSubject = new BehaviorSubject<string>("01:00.00");
    const mockService = {
      formattedTime: "01:00.00",
      formattedTime$: formattedSubject.asObservable(),
      interpolatedFormattedTime$: interpolatedSubject.asObservable(),
      autoStatusLabel: "",
      autoStatusLabel$: of(""),
      isWarmup: false,
      isWarmup$: of(false),
      isCooldown: false,
      isCooldown$: of(false),
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [RacedayTimerComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: RaceTimeService, useValue: mockService },
      ],
    });

    const localFixture = TestBed.createComponent(RacedayTimerComponent);
    localFixture.detectChanges();

    const timerTextEl = localFixture.nativeElement.querySelector(".timer-text");
    expect(timerTextEl.textContent.trim()).toBe("01:00.00");

    // Emit high-frequency interpolated tick
    interpolatedSubject.next("01:00.01");
    expect(timerTextEl.textContent.trim()).toBe("01:00.01");
  });

  it("should not re-trigger font fitting effect when time ticks with identical character length", async () => {
    const fitSpy = spyOn<any>(component, "fitText").and.callThrough();
    fitSpy.calls.reset();

    fixture.componentRef.setInput("formattedTime", "00:01.23");
    fixture.detectChanges();
    await fixture.whenStable();

    const fitCallsAfterFirst = fitSpy.calls.count();

    // Change time with same length ("00:01.24" -> 8 chars)
    fixture.componentRef.setInput("formattedTime", "00:01.24");
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fitSpy.calls.count()).toBe(fitCallsAfterFirst);

    // Change time with different length ("0:01.24" -> 7 chars)
    fixture.componentRef.setInput("formattedTime", "0:01.24");
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fitSpy.calls.count()).toBeGreaterThan(fitCallsAfterFirst);
  });

  it("should clean up timeSub and resizeObserver on destroy", () => {
    const timeSub = (component as any).timeSub;
    const observer = (component as any).resizeObserver;
    if (timeSub) {
      spyOn(timeSub, "unsubscribe").and.callThrough();
    }
    if (observer) {
      spyOn(observer, "disconnect").and.callThrough();
    }

    component.ngOnDestroy();

    if (timeSub) {
      expect(timeSub.unsubscribe).toHaveBeenCalled();
    }
  });

  describe("status text options (#1197)", () => {
    const show = (customSettings: any, key = "RD_AUTO_ADVANCING") => {
      fixture.componentRef.setInput("widget", { customSettings });
      fixture.componentRef.setInput("formattedTime", "00:45");
      fixture.componentRef.setInput("autoStatusLabel", key);
      fixture.componentRef.setInput("showCountdownOverlay", false);
      fixture.detectChanges();
      return fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement | null;
    };

    it("shows the default translated text in uppercase when nothing is set", () => {
      const label = show({});
      expect(label?.textContent?.trim()).toBe("RD_AUTO_ADVANCING");
      expect(label?.classList).not.toContain("status-label-as-typed");
    });

    it("shows the user's own Auto-Advancing and Auto-Starting text", () => {
      expect(
        show({ autoAdvancingText: "  Next heat soon  " })?.textContent?.trim(),
      ).toBe("Next heat soon");
      expect(
        show(
          { autoStartingText: "Get ready" },
          "RD_AUTO_STARTING",
        )?.textContent?.trim(),
      ).toBe("Get ready");
    });

    it("keeps other status keys translated", () => {
      expect(
        show({ autoAdvancingText: "x" }, "RD_PAUSED")?.textContent?.trim(),
      ).toBe("RD_PAUSED");
    });

    it("hides the status text when switched off", () => {
      expect(show({ showStatusText: false })).toBeNull();
    });

    it("shows the text as typed when Uppercase is off", () => {
      const label = show({ statusUppercase: false, autoAdvancingText: "soon" });
      expect(label?.classList).toContain("status-label-as-typed");
    });

    it("applies the status font family, size and colour", () => {
      const label = show({
        statusFontFamily: "Inter",
        statusFontSize: 30,
        statusTextColor: "#ff0000",
      });
      expect(label?.style.fontFamily).toContain("Inter");
      expect(label?.style.fontSize).toBe("30px");
      expect(label?.style.color).toBe("rgb(255, 0, 0)");
      const container = fixture.nativeElement.querySelector(
        ".top-label",
      ) as HTMLElement;
      expect(container.style.height).toBe("42px");
    });

    it("keeps the 24px label row without a custom size", () => {
      show({});
      const container = fixture.nativeElement.querySelector(
        ".top-label",
      ) as HTMLElement;
      expect(container.style.height).toBe("24px");
    });

    it("shows default RD_WARMUP / RD_COOLDOWN below the timer when showStatusText is enabled", async () => {
      fixture.componentRef.setInput("widget", { customSettings: {} });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      expect(await harness.getWarmupLabel()).toBe("RD_WARMUP");
      expect(await harness.getCooldownLabel()).toBeNull();

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      expect(await harness.getWarmupLabel()).toBe("RD_COOLDOWN");
      expect(await harness.getCooldownLabel()).toBe("RD_COOLDOWN");
    });

    it("shows custom warmupText and cooldownText when provided, falling back when blank", async () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          warmupText: "  Practice lap  ",
          cooldownText: "  Cool down  ",
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      expect(await harness.getWarmupLabel()).toBe("Practice lap");

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      expect(await harness.getCooldownLabel()).toBe("Cool down");

      fixture.componentRef.setInput("widget", {
        customSettings: { warmupText: "   ", cooldownText: "" },
      });
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();
      expect(await harness.getWarmupLabel()).toBe("RD_WARMUP");

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();
      expect(await harness.getCooldownLabel()).toBe("RD_COOLDOWN");
    });

    it("hides warmup and cooldown labels completely when showStatusText is false", async () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          showStatusText: false,
          warmupText: "Practice",
          cooldownText: "Rest",
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      expect(await harness.getWarmupLabel()).toBeNull();
      expect(
        fixture.nativeElement.querySelector(".timer-text.timer-warmup"),
      ).not.toBeNull();

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      expect(await harness.getWarmupLabel()).toBeNull();
      expect(await harness.getCooldownLabel()).toBeNull();
    });

    it("applies status-label-as-typed to warmup and cooldown labels when Uppercase is off", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          statusUppercase: false,
          warmupText: "Warm Up",
          cooldownText: "Cool Down",
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      const warmupEl = fixture.nativeElement.querySelector(
        ".warmup-label",
      ) as HTMLElement | null;
      expect(warmupEl?.classList).toContain("status-label-as-typed");

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      const cooldownEl = fixture.nativeElement.querySelector(
        ".cooldown-label",
      ) as HTMLElement | null;
      expect(cooldownEl?.classList).toContain("status-label-as-typed");
    });
  });

  describe("glow and inner shadow options (#1212)", () => {
    const render = (customSettings: any) => {
      fixture.componentRef.setInput("widget", { customSettings });
      fixture.componentRef.setInput("formattedTime", "0:11");
      fixture.detectChanges();
      const panel = fixture.nativeElement.querySelector(
        ".timer-panel",
      ) as HTMLElement;
      const text = fixture.nativeElement.querySelector(
        ".timer-text",
      ) as HTMLElement;
      return { panel, text };
    };

    it("keeps the glow and inner shadow by default", () => {
      const { panel, text } = render({});
      expect(getComputedStyle(text).textShadow).not.toBe("none");
      expect(getComputedStyle(panel).boxShadow).not.toBe("none");
    });

    it("can switch off the glow around the digits", () => {
      const { panel, text } = render({ timerGlow: false });
      expect(text.classList).toContain("no-glow");
      expect(getComputedStyle(text).textShadow).toBe("none");
      expect(getComputedStyle(panel).boxShadow).not.toBe("none");
    });

    it("can switch off the glow in warm-up colours too", () => {
      fixture.componentRef.setInput("isWarmup", true);
      const { text } = render({ timerGlow: false });
      expect(text.classList).toContain("timer-warmup");
      expect(getComputedStyle(text).textShadow).toBe("none");
    });

    it("can switch off the inner shadow", () => {
      const { panel, text } = render({ timerInnerShadow: false });
      expect(panel.classList).toContain("no-inner-shadow");
      expect(getComputedStyle(panel).boxShadow).toBe("none");
      expect(getComputedStyle(text).textShadow).not.toBe("none");
    });
  });

  describe("vertical alignment and pixel offset", () => {
    it("applies horizontal/vertical offsets and vertical alignment to time and status text", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          timeHorizontalOffset: 5,
          timeVerticalAlignment: "top",
          timeVerticalOffset: 8,
          statusHorizontalOffset: -4,
          statusVerticalAlignment: "bottom",
          statusVerticalOffset: -3,
        },
      });
      fixture.componentRef.setInput("formattedTime", "0:11");
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_STARTING");
      fixture.detectChanges();

      const timerText = fixture.nativeElement.querySelector(
        ".timer-text",
      ) as HTMLElement;
      const statusLabel = fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement;

      expect(timerText.style.alignItems).toBe("flex-start");
      expect(timerText.style.left).toBe("5px");
      expect(timerText.style.top).toBe("8px");
      expect(statusLabel.style.alignItems).toBe("flex-end");
      expect(statusLabel.style.left).toBe("-4px");
      expect(statusLabel.style.top).toBe("-3px");
    });
  });

  describe("per-entry status configuration (#1362)", () => {
    it("allows disabling individual status entries while keeping others visible", async () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          showAutoStartingText: false,
          showWarmupText: true,
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_STARTING");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      expect(await harness.getStatusLabel()).toBeNull();
      expect(await harness.getWarmupLabel()).toBe("RD_WARMUP");

      fixture.componentRef.setInput("widget", {
        customSettings: {
          showAutoAdvancingText: true,
          showCooldownText: false,
        },
      });
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_ADVANCING");
      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      expect(await harness.getStatusLabel()).toBe("RD_AUTO_ADVANCING");
      expect(await harness.getCooldownLabel()).toBeNull();
    });

    it("positions each of the 4 entries individually between top and bottom slots", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          autoStartingPosition: "bottom",
          warmupPosition: "top",
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_STARTING");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      const topContainer = fixture.nativeElement.querySelector(
        ".top-label",
      ) as HTMLElement;
      const bottomContainer = fixture.nativeElement.querySelector(
        ".bottom-label",
      ) as HTMLElement;

      expect(
        topContainer.querySelector(".warmup-label")?.textContent?.trim(),
      ).toBe("RD_WARMUP");
      expect(topContainer.querySelector(".status-label")).toBeNull();
      expect(
        bottomContainer.querySelector(".status-label")?.textContent?.trim(),
      ).toBe("RD_AUTO_STARTING");
      expect(bottomContainer.querySelector(".warmup-label")).toBeNull();

      fixture.componentRef.setInput("widget", {
        customSettings: {
          autoAdvancingPosition: "bottom",
          cooldownPosition: "top",
        },
      });
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_ADVANCING");
      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      expect(
        topContainer.querySelector(".cooldown-label")?.textContent?.trim(),
      ).toBe("RD_COOLDOWN");
      expect(
        bottomContainer.querySelector(".status-label")?.textContent?.trim(),
      ).toBe("RD_AUTO_ADVANCING");
    });

    it("stacks two active labels in the same slot and expands slot height", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          autoStartingPosition: "top",
          warmupPosition: "top",
          autoStartingFontSize: 20,
          warmupFontSize: 30,
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_STARTING");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.detectChanges();

      const topContainer = fixture.nativeElement.querySelector(
        ".top-label",
      ) as HTMLElement;
      expect(topContainer.querySelector(".status-label")).not.toBeNull();
      expect(topContainer.querySelector(".warmup-label")).not.toBeNull();
      // 28px (20 * 1.4) + 42px (30 * 1.4) + 2px gap = 72px
      expect(topContainer.style.height).toBe("72px");
    });

    it("applies individual font size, font family, color, and alignment to warmup and cooldown", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          warmupFontSize: 32,
          warmupFontFamily: "Orbitron",
          warmupTextColor: "#22c55e",
          warmupAlignment: "left",
          warmupHorizontalOffset: 6,
          cooldownFontSize: 26,
          cooldownFontFamily: "Inter",
          cooldownTextColor: "#f97316",
          statusFontSize: 14,
          statusTextColor: "#ff0000",
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      const bottomContainer = fixture.nativeElement.querySelector(
        ".bottom-label",
      ) as HTMLElement;
      const warmupEl = fixture.nativeElement.querySelector(
        ".warmup-label",
      ) as HTMLElement;
      expect(warmupEl.style.fontSize).toBe("32px");
      expect(warmupEl.style.fontFamily).toContain("Orbitron");
      expect(warmupEl.style.color).toBe("rgb(34, 197, 94)");
      expect(warmupEl.style.justifyContent).toBe("flex-start");
      expect(warmupEl.style.left).toBe("6px");
      // Math.ceil(32 * 1.4) = 45
      expect(bottomContainer.style.height).toBe("45px");

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      const cooldownEl = fixture.nativeElement.querySelector(
        ".cooldown-label",
      ) as HTMLElement;
      expect(cooldownEl.style.fontSize).toBe("26px");
      expect(cooldownEl.style.fontFamily).toContain("Inter");
      expect(cooldownEl.style.color).toBe("rgb(249, 115, 22)");
      // Math.ceil(26 * 1.4) = 37
      expect(bottomContainer.style.height).toBe("37px");
    });

    it("applies individual font size to autoStarting and autoAdvancing without affecting each other", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          autoStartingFontSize: 25,
          autoAdvancingFontSize: 35,
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_STARTING");
      fixture.detectChanges();

      const startLabel = fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement;
      expect(startLabel.style.fontSize).toBe("25px");

      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_ADVANCING");
      fixture.detectChanges();

      const advanceLabel = fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement;
      expect(advanceLabel.style.fontSize).toBe("35px");
      expect(
        advanceLabel.style.getPropertyValue("--timer-status-font-size"),
      ).toBe("35px");

      fixture.componentRef.setInput("widget", {
        customSettings: {
          warmupFontSize: 28,
          cooldownFontSize: 22,
        },
      });
      fixture.componentRef.setInput("autoStatusLabel", "");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      const warmupLabel = fixture.nativeElement.querySelector(
        ".warmup-label",
      ) as HTMLElement;
      expect(
        warmupLabel.style.getPropertyValue("--timer-warmup-font-size"),
      ).toBe("28px");

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      const cooldownLabel = fixture.nativeElement.querySelector(
        ".cooldown-label",
      ) as HTMLElement;
      expect(
        cooldownLabel.style.getPropertyValue("--timer-warmup-font-size"),
      ).toBe("22px");
    });

    it("applies default glow and pulse for warmup and cooldown, and glow without pulse for auto status", () => {
      fixture.componentRef.setInput("widget", { customSettings: {} });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_STARTING");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      const startEl = fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement;
      const warmupEl = fixture.nativeElement.querySelector(
        ".warmup-label",
      ) as HTMLElement;

      expect(startEl.classList).not.toContain("no-glow");
      expect(startEl.classList).not.toContain("status-label-pulse");
      expect(getComputedStyle(startEl).textShadow).not.toBe("none");
      expect(getComputedStyle(startEl).animationName).toBe("none");

      expect(warmupEl.classList).not.toContain("no-glow");
      expect(warmupEl.classList).toContain("status-label-pulse");
      expect(getComputedStyle(warmupEl).textShadow).not.toBe("none");
      expect(getComputedStyle(warmupEl).animationName).not.toBe("none");
      expect(warmupEl.style.animationDuration).toBe("1.5s");
      expect(warmupEl.style.getPropertyValue("--timer-pulse-min-opacity")).toBe(
        "0.7",
      );
      expect(warmupEl.style.getPropertyValue("--timer-pulse-max-scale")).toBe(
        "1.02",
      );

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      const cooldownEl = fixture.nativeElement.querySelector(
        ".cooldown-label",
      ) as HTMLElement;
      expect(cooldownEl.classList).not.toContain("no-glow");
      expect(cooldownEl.classList).toContain("status-label-pulse");
      expect(getComputedStyle(cooldownEl).textShadow).not.toBe("none");
    });

    it("can turn off outer glow and pulsing independently for warmup, cooldown, and auto status", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          warmupGlow: false,
          warmupPulse: false,
          cooldownGlow: false,
          cooldownPulse: false,
          autoStartingGlow: false,
          autoStartingPulse: false,
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_STARTING");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      const startEl = fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement;
      const warmupEl = fixture.nativeElement.querySelector(
        ".warmup-label",
      ) as HTMLElement;

      expect(startEl.classList).toContain("no-glow");
      expect(getComputedStyle(startEl).textShadow).toBe("none");

      expect(warmupEl.classList).toContain("no-glow");
      expect(warmupEl.classList).not.toContain("status-label-pulse");
      expect(getComputedStyle(warmupEl).textShadow).toBe("none");
      expect(getComputedStyle(warmupEl).animationName).toBe("none");

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      const cooldownEl = fixture.nativeElement.querySelector(
        ".cooldown-label",
      ) as HTMLElement;
      expect(cooldownEl.classList).toContain("no-glow");
      expect(cooldownEl.classList).not.toContain("status-label-pulse");
      expect(getComputedStyle(cooldownEl).textShadow).toBe("none");
      expect(getComputedStyle(cooldownEl).animationName).toBe("none");
    });

    it("configures outer glow color, size, intensity and pulse options per status entry", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          warmupTextColor: "#22c55e",
          warmupGlowSize: 20,
          warmupGlowIntensity: 80,
          warmupPulseDuration: 0.8,
          warmupPulseMinOpacity: 40,
          warmupPulseScale: 110,
          cooldownGlowColor: "#ff0000",
          cooldownGlowSize: 16,
          cooldownGlowIntensity: 50,
          cooldownPulseDuration: 2.5,
          cooldownPulseMinOpacity: 0,
          cooldownPulseScale: 100,
          autoStartingGlowColor: "#38bdf8",
          autoStartingGlowSize: 10,
          autoStartingGlowIntensity: 75,
          autoStartingPulse: true,
          autoStartingPulseDuration: 1.2,
          autoStartingPulseMinOpacity: 50,
          autoStartingPulseScale: 105,
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("autoStatusLabel", "RD_AUTO_STARTING");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      const startEl = fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement;
      expect(startEl.style.textShadow).toContain("10px");
      expect(startEl.style.textShadow).toContain("rgba(56, 189, 248, 0.75)");
      expect(startEl.classList).toContain("status-label-pulse");
      expect(startEl.style.animationDuration).toBe("1.2s");
      expect(startEl.style.getPropertyValue("--timer-pulse-min-opacity")).toBe(
        "0.5",
      );
      expect(startEl.style.getPropertyValue("--timer-pulse-max-scale")).toBe(
        "1.05",
      );

      // Warmup glowColor falls back to warmupTextColor (#22c55e -> rgb(34, 197, 94))
      const warmupEl = fixture.nativeElement.querySelector(
        ".warmup-label",
      ) as HTMLElement;
      expect(warmupEl.style.textShadow).toContain("20px");
      expect(warmupEl.style.textShadow).toContain("rgba(34, 197, 94, 0.8)");
      expect(warmupEl.style.animationDuration).toBe("0.8s");
      expect(warmupEl.style.getPropertyValue("--timer-pulse-min-opacity")).toBe(
        "0.4",
      );
      expect(warmupEl.style.getPropertyValue("--timer-pulse-max-scale")).toBe(
        "1.1",
      );

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      const cooldownEl = fixture.nativeElement.querySelector(
        ".cooldown-label",
      ) as HTMLElement;
      expect(cooldownEl.style.textShadow).toContain("16px");
      expect(cooldownEl.style.textShadow).toContain("rgba(255, 0, 0, 0.5)");
      expect(cooldownEl.style.animationDuration).toBe("2.5s");
      expect(
        cooldownEl.style.getPropertyValue("--timer-pulse-min-opacity"),
      ).toBe("0");
      expect(cooldownEl.style.getPropertyValue("--timer-pulse-max-scale")).toBe(
        "1",
      );
    });

    it("clamps out-of-range glow and pulse settings safely", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          warmupGlowSize: 999,
          warmupGlowIntensity: 0,
          cooldownGlowSize: -5,
          cooldownPulseDuration: 0.1,
          cooldownPulseMinOpacity: 200,
          cooldownPulseScale: 200,
        },
      });
      fixture.componentRef.setInput("formattedTime", "00:10");
      fixture.componentRef.setInput("isWarmup", true);
      fixture.componentRef.setInput("isCooldown", false);
      fixture.detectChanges();

      const warmupEl = fixture.nativeElement.querySelector(
        ".warmup-label",
      ) as HTMLElement;
      expect(warmupEl.classList).toContain("no-glow");
      expect(getComputedStyle(warmupEl).textShadow).toBe("none");

      fixture.componentRef.setInput("isWarmup", false);
      fixture.componentRef.setInput("isCooldown", true);
      fixture.detectChanges();

      const cooldownEl = fixture.nativeElement.querySelector(
        ".cooldown-label",
      ) as HTMLElement;
      expect(cooldownEl.style.textShadow).toContain("1px");
      expect(cooldownEl.style.animationDuration).toBe("0.3s");
      expect(
        cooldownEl.style.getPropertyValue("--timer-pulse-min-opacity"),
      ).toBe("1");
      expect(cooldownEl.style.getPropertyValue("--timer-pulse-max-scale")).toBe(
        "1.25",
      );
    });

    it("renders RD_ALLOW_FINISH under the timer by default and supports full configuration", async () => {
      fixture.componentRef.setInput("widget", { customSettings: {} });
      fixture.componentRef.setInput("formattedTime", "00:12");
      fixture.componentRef.setInput("isAllowFinish", true);
      fixture.detectChanges();

      expect(await harness.getAllowFinishLabel()).toBe("RD_ALLOW_FINISH");
      const bottomContainer = fixture.nativeElement.querySelector(
        ".bottom-label",
      ) as HTMLElement;
      expect(
        bottomContainer
          .querySelector(".allow-finish-label")
          ?.textContent?.trim(),
      ).toBe("RD_ALLOW_FINISH");
      expect(
        fixture.nativeElement.querySelector(".timer-text.timer-allow-finish"),
      ).not.toBeNull();

      // Custom text, top position, disabled glow/pulse, uppercase off
      fixture.componentRef.setInput("widget", {
        customSettings: {
          allowFinishText: "Finish Up",
          allowFinishPosition: "top",
          allowFinishGlow: false,
          allowFinishPulse: false,
          statusUppercase: false,
        },
      });
      fixture.detectChanges();

      const topContainer = fixture.nativeElement.querySelector(
        ".top-label",
      ) as HTMLElement;
      const labelEl = topContainer.querySelector(
        ".allow-finish-label",
      ) as HTMLElement;
      expect(labelEl?.textContent?.trim()).toBe("Finish Up");
      expect(labelEl.classList).toContain("no-glow");
      expect(labelEl.classList).toContain("status-label-as-typed");
      expect(labelEl.classList).not.toContain("status-label-pulse");

      // Hidden when showAllowFinishText is false
      fixture.componentRef.setInput("widget", {
        customSettings: { showAllowFinishText: false },
      });
      fixture.detectChanges();
      expect(await harness.getAllowFinishLabel()).toBeNull();
    });
  });
});
