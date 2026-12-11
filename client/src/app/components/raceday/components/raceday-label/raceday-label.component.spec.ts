import { ComponentFixture, TestBed } from "@angular/core/testing";
import { BehaviorSubject } from "rxjs";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { RaceTimeService } from "@app/services/race-time.service";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayLabelComponent } from "./raceday-label.component";

describe("RacedayLabelComponent", () => {
  let component: RacedayLabelComponent;
  let fixture: ComponentFixture<RacedayLabelComponent>;
  let clock: BehaviorSubject<string>;

  beforeEach(async () => {
    clock = new BehaviorSubject("--");
    mockTranslationService.translate.and.callFake((key: string) => key);

    await TestBed.configureTestingModule({
      imports: [RacedayLabelComponent],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: RaceTimeService,
          useValue: { interpolatedFormattedTime$: clock.asObservable() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayLabelComponent);
    component = fixture.componentInstance;
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  function setLabelSettings(customSettings: Record<string, unknown>): void {
    fixture.componentRef.setInput("widget", {
      id: "record-label",
      widgetType: "label",
      x: 0,
      y: 0,
      width: 200,
      height: 40,
      zIndex: 1,
      customSettings,
    } satisfies AbsoluteWidgetNode);
  }

  it("renders an updated live record holder and displays the configured empty value", () => {
    setLabelSettings({
      recordField: "raceRecordScoreNickname",
      emptyValueMode: "text",
      emptyValueText: "Awaiting record",
    });
    fixture.detectChanges();
    const text: HTMLElement =
      fixture.nativeElement.querySelector(".label-widget-text");
    expect(text.textContent).toBe("Awaiting record");

    fixture.componentRef.setInput("recordValue", "Team Orange");
    fixture.detectChanges();
    expect(text.textContent).toBe("Team Orange");

    fixture.componentRef.setInput("recordValue", "---");
    fixture.detectChanges();
    expect(text.textContent).toBe("Awaiting record");
  });

  it("renders window context label values and fallback for WINDOW_CONTEXT_LABEL_FIELDS", () => {
    setLabelSettings({
      labelSource: "record",
      recordField: "seasonDrops",
    });
    fixture.detectChanges();
    const text: HTMLElement =
      fixture.nativeElement.querySelector(".label-widget-text");
    expect(text.textContent).toBe("--");

    fixture.componentRef.setInput("recordValue", "Drops: 2");
    fixture.detectChanges();
    expect(text.textContent).toBe("Drops: 2");
  });

  it("formats live numeric values and uses the Records placeholder for missing data", () => {
    setLabelSettings({ recordField: "heatBestTime", recordDecimals: 2 });
    fixture.componentRef.setInput("recordValue", 4.217);
    expect(component.displayText()).toBe("4.22");
    fixture.componentRef.setInput("recordValue", 0);
    expect(component.displayText()).toBe("--.---");
    fixture.componentRef.setInput("recordValue", 1_000_000);
    expect(component.displayText()).toBe("--.---");

    setLabelSettings({ recordField: "raceRecordScore", recordDecimals: 0 });
    fixture.componentRef.setInput("recordValue", 100.5);
    expect(component.displayText()).toBe("101");
    fixture.componentRef.setInput("recordValue", 0);
    expect(component.displayText()).toBe("--");
  });

  it("retains ordinary label text for layouts without a recognized source", () => {
    setLabelSettings({ text: "Records" });
    expect(component.displayText()).toBe("Records");
    setLabelSettings({ text: "Records", recordField: "unknownFutureField" });
    expect(component.displayText()).toBe("Records");
  });

  it("follows the interpolated clock only while the live timer source is selected", () => {
    setLabelSettings({ text: "Clock" });
    fixture.detectChanges();
    expect(clock.observed).toBeFalse();

    setLabelSettings({ text: "Clock", labelSource: "raceTimer" });
    fixture.detectChanges();
    expect(clock.observed).toBeTrue();
    expect(component.displayText()).toBe("--");

    for (const time of ["1:23", "9.87", "0"]) {
      clock.next(time);
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector(".label-widget-text").textContent,
      ).toBe(time);
    }

    setLabelSettings({ text: "Clock" });
    fixture.detectChanges();
    expect(clock.observed).toBeFalse();
    expect(component.displayText()).toBe("Clock");
  });

  it("shows sample time in the editor and releases a live subscription on destroy", () => {
    setLabelSettings({ labelSource: "raceTimer" });
    fixture.componentRef.setInput("isEditor", true);
    fixture.detectChanges();
    clock.next("0:08.42");
    expect(clock.observed).toBeFalse();
    expect(component.displayText()).toBe("2:03");

    fixture.componentRef.setInput("isEditor", false);
    fixture.detectChanges();
    expect(clock.observed).toBeTrue();
    expect(component.displayText()).toBe("0:08.42");
    fixture.destroy();
    expect(clock.observed).toBeFalse();
  });

  it("should return correct flex alignment for getJustify", () => {
    expect(component.getJustify("left")).toBe("flex-start");
    expect(component.getJustify("start")).toBe("flex-start");
    expect(component.getJustify("right")).toBe("flex-end");
    expect(component.getJustify("end")).toBe("flex-end");
    expect(component.getJustify("center")).toBe("center");
    expect(component.getJustify(undefined)).toBe("center");
  });

  it("should return flipped flex alignment for getJustify when vertical", () => {
    const vertWidget: AbsoluteWidgetNode = {
      id: "label-vert",
      widgetType: "label",
      x: 10,
      y: 20,
      width: 40,
      height: 200,
      zIndex: 10,
      customSettings: {
        text: "Vertical Label",
        vertical: true,
      },
    };
    fixture.componentRef.setInput("widget", vertWidget);
    expect(component.isVertical()).toBeTrue();
    expect(component.getJustify("left")).toBe("flex-end");
    expect(component.getJustify("start")).toBe("flex-end");
    expect(component.getJustify("right")).toBe("flex-start");
    expect(component.getJustify("end")).toBe("flex-start");
    expect(component.getJustify("center")).toBe("center");
  });

  it("should render text and styles from widget settings", () => {
    const mockWidget: AbsoluteWidgetNode = {
      id: "label-1",
      widgetType: "label",
      x: 10,
      y: 20,
      width: 200,
      height: 40,
      zIndex: 10,
      customSettings: {
        text: "Custom Leaderboard",
        fontSize: 22,
        fontFamily: "Arial",
        textColor: "#ff0000",
        backgroundColor: "#00ff00",
        fontBold: true,
        fontItalic: true,
        alignment: "right",
        showBorder: true,
        borderColor: "#0000ff",
        borderWidth: 2,
        borderRadius: 8,
      },
    };

    fixture.componentRef.setInput("widget", mockWidget);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement.querySelector(
      ".raceday-label-widget",
    );
    expect(el).toBeTruthy();
    expect(el.textContent?.trim()).toBe("Custom Leaderboard");
    expect(el.style.fontSize).toBe("22px");
    expect(el.style.fontFamily).toBe("Arial");
    expect(el.style.fontWeight).toBe("bold");
    expect(el.style.fontStyle).toBe("italic");
    expect(el.style.justifyContent).toBe("flex-end");
    expect(el.style.borderStyle).toBe("solid");
    expect(el.style.borderWidth).toBe("2px");
    expect(el.style.borderRadius).toBe("8px");
  });

  it("should preserve fixed fontSize and nowrap when scaleMode is fixed", () => {
    const fixedWidget: AbsoluteWidgetNode = {
      id: "label-fixed",
      widgetType: "label",
      x: 10,
      y: 20,
      width: 100,
      height: 40,
      zIndex: 10,
      scaleMode: "fixed",
      customSettings: {
        text: "Very Long Text That Exceeds Width",
        fontSize: 24,
      },
    };

    fixture.componentRef.setInput("widget", fixedWidget);
    fixture.detectChanges();

    expect(component.isScaleAuto()).toBeFalse();
    expect(component.effectiveFont().fontSize).toBe(24);
    expect(component.effectiveFont().shouldWrap).toBeFalse();

    const el: HTMLElement = fixture.nativeElement.querySelector(
      ".raceday-label-widget",
    );
    expect(el.classList.contains("scale-auto")).toBeFalse();
    expect(el.classList.contains("label-wrap")).toBeFalse();
    expect(el.style.fontSize).toBe("24px");
  });

  it("should auto-scale and wrap text when scaleMode is auto and space allows multi-line", () => {
    const autoWidget: AbsoluteWidgetNode = {
      id: "label-auto",
      widgetType: "label",
      x: 10,
      y: 20,
      width: 120,
      height: 60,
      zIndex: 10,
      scaleMode: "auto",
      customSettings: {
        text: "Grid Title Multi Word",
        fontSize: 24,
      },
    };

    fixture.componentRef.setInput("widget", autoWidget);
    fixture.detectChanges();

    expect(component.isScaleAuto()).toBeTrue();
    const eff = component.effectiveFont();
    expect(eff.fontSize).toBeGreaterThan(0);

    const el: HTMLElement = fixture.nativeElement.querySelector(
      ".raceday-label-widget",
    );
    expect(el.classList.contains("scale-auto")).toBeTrue();
  });

  it("should scale down single line text when text has no spaces in auto scaleMode", () => {
    const autoWidget: AbsoluteWidgetNode = {
      id: "label-auto-single",
      widgetType: "label",
      x: 10,
      y: 20,
      width: 80,
      height: 30,
      zIndex: 10,
      scaleMode: "auto",
      customSettings: {
        text: "SuperLongWordWithoutSpaces",
        fontSize: 24,
      },
    };

    fixture.componentRef.setInput("widget", autoWidget);
    fixture.detectChanges();

    expect(component.isScaleAuto()).toBeTrue();
    const eff = component.effectiveFont();
    expect(eff.shouldWrap).toBeFalse();
    expect(eff.fontSize).toBeLessThan(24);
  });

  it("applies backgroundOpacity to customSettings.backgroundColor, widget.backgroundColor, and the default background", () => {
    setLabelSettings({
      text: "Last Lap",
      backgroundColor: "#333333",
      backgroundOpacity: 0,
    });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement.querySelector(
      ".raceday-label-widget",
    );
    expect(component.effectiveBackgroundColor()).toBe("rgba(51, 51, 51, 0)");
    expect(el.style.backgroundColor).toBe("rgba(51, 51, 51, 0)");

    setLabelSettings({
      text: "Best Lap",
      backgroundColor: "#c81e1e",
      backgroundOpacity: 50,
    });
    fixture.detectChanges();
    expect(component.effectiveBackgroundColor()).toBe("rgba(200, 30, 30, 0.5)");
    expect(el.style.backgroundColor).toBe("rgba(200, 30, 30, 0.5)");

    setLabelSettings({
      text: "Default Opacity Zero",
      backgroundOpacity: 0,
    });
    fixture.detectChanges();
    expect(component.effectiveBackgroundColor()).toBe("rgba(15, 23, 42, 0)");
    expect(el.style.backgroundColor).toBe("rgba(15, 23, 42, 0)");

    fixture.componentRef.setInput("widget", {
      id: "label-top-bg",
      widgetType: "label",
      x: 0,
      y: 0,
      width: 200,
      height: 40,
      zIndex: 1,
      backgroundColor: "#112233",
      customSettings: {
        text: "Top-level BG",
        backgroundOpacity: 25,
      },
    } satisfies AbsoluteWidgetNode);
    fixture.detectChanges();
    expect(component.effectiveBackgroundColor()).toBe("rgba(17, 34, 51, 0.25)");
    expect(el.style.backgroundColor).toBe("rgba(17, 34, 51, 0.25)");
  });

  it("applies unified typography, vertical alignment, and horizontal/vertical offset on inner text without moving the container", () => {
    setLabelSettings({
      text: "Heat",
      letterSpacing: 4,
      textTransform: "uppercase",
      fontItalic: true,
      horizontalOffset: -3,
      verticalAlignment: "top",
      verticalOffset: 6,
    });
    fixture.detectChanges();

    const container = fixture.nativeElement.querySelector(
      ".raceday-label-widget",
    ) as HTMLElement;
    const span = fixture.nativeElement.querySelector(
      ".label-widget-text",
    ) as HTMLElement;
    expect(container.style.alignItems).toBe("flex-start");
    expect(container.style.letterSpacing).toBe("4px");
    expect(container.style.textTransform).toBe("uppercase");
    expect(container.style.fontStyle).toBe("italic");
    expect(container.style.left).toBe("");
    expect(container.style.top).toBe("");
    expect(span.style.position).toBe("relative");
    expect(span.style.left).toBe("-3px");
    expect(span.style.top).toBe("6px");
  });

  it("translates textKey when text is empty and applies gradient, glow, backdrop blur, and decorative pointer-events", () => {
    setLabelSettings({
      text: "",
      textKey: "RD_WIN_RACE_RESULTS",
      backgroundGradient: "linear-gradient(90deg, #00e5ff 0%, #d500f9 100%)",
      boxShadow: "0 0 8px rgba(0, 229, 255, 0.8)",
      textShadow: "0 0 10px rgba(0, 229, 255, 0.6)",
      backdropBlur: 12,
      decorative: true,
    });
    fixture.detectChanges();

    const container = fixture.nativeElement.querySelector(
      ".raceday-label-widget",
    ) as HTMLElement;
    const span = fixture.nativeElement.querySelector(
      ".label-widget-text",
    ) as HTMLElement;
    expect(span.textContent).toBe("RD_WIN_RACE_RESULTS");
    expect(container.style.background).toContain("linear-gradient");
    expect(container.style.boxShadow).toContain("rgba(0, 229, 255, 0.8)");
    expect(container.style.textShadow).toContain("rgba(0, 229, 255, 0.6)");
    expect(container.style.pointerEvents).toBe("none");

    fixture.componentRef.setInput("isEditor", true);
    fixture.detectChanges();
    expect(container.style.pointerEvents).toBe("");
  });
});
