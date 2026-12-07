import { ComponentFixture, TestBed } from "@angular/core/testing";
import { AbsoluteWidgetNode } from "@app/models/settings";

import { RacedayClockComponent } from "./raceday-clock.component";

describe("RacedayClockComponent", () => {
  let fixture: ComponentFixture<RacedayClockComponent>;

  const fixedDate = new Date(Date.UTC(2026, 11, 6, 14, 5, 9, 500));

  function makeWidget(
    customSettings: Record<string, any> = {},
  ): AbsoluteWidgetNode {
    return {
      id: "widget-clock-1",
      widgetType: "clock",
      x: 100,
      y: 100,
      width: 320,
      height: 140,
      zIndex: 100,
      scaleMode: "fixed",
      customSettings: {
        timezone: "UTC",
        ...customSettings,
      },
    };
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayClockComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayClockComponent);
    fixture.componentRef.setInput("currentTime", fixedDate);
  });

  it("renders a simple digital clock by default", () => {
    fixture.componentRef.setInput(
      "widget",
      makeWidget({ hourFormat: "24h", showSeconds: true }),
    );
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector(".clock-panel.mode-digital")).toBeTruthy();
    expect(el.querySelector(".clock-analog-svg")).toBeNull();
    expect(el.querySelector(".clock-part-hours")?.textContent?.trim()).toBe(
      "14",
    );
    expect(el.querySelector(".clock-part-minutes")?.textContent?.trim()).toBe(
      "05",
    );
    expect(el.querySelector(".clock-part-seconds")?.textContent?.trim()).toBe(
      "09",
    );
    expect(el.querySelector(".clock-date")).toBeNull();
  });

  it("supports hiding seconds, 12-hour AM/PM display, and custom separator", () => {
    fixture.componentRef.setInput(
      "widget",
      makeWidget({
        hourFormat: "12h",
        showSeconds: false,
        showAmPm: true,
        leadingZeroHour: false,
        timeSeparator: ".",
      }),
    );
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector(".clock-part-hours")?.textContent?.trim()).toBe(
      "2",
    );
    expect(el.querySelector(".clock-part-seconds")).toBeNull();
    expect(el.querySelector(".clock-separator")?.textContent?.trim()).toBe(".");
    expect(el.querySelector(".clock-ampm")?.textContent?.trim()).toBeTruthy();
  });

  it("renders date above, below, or inline when showDate is enabled", () => {
    fixture.componentRef.setInput(
      "widget",
      makeWidget({
        showDate: true,
        dateFormat: "iso",
        datePosition: "below",
      }),
    );
    fixture.detectChanges();
    let el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector(".clock-date-below")?.textContent?.trim()).toBe(
      "2026-12-06",
    );

    fixture.componentRef.setInput(
      "widget",
      makeWidget({
        showDate: true,
        dateFormat: "iso",
        datePosition: "above",
      }),
    );
    fixture.detectChanges();
    el = fixture.nativeElement;
    expect(el.querySelector(".clock-date-above")?.textContent?.trim()).toBe(
      "2026-12-06",
    );

    fixture.componentRef.setInput(
      "widget",
      makeWidget({
        showDate: true,
        dateFormat: "iso",
        datePosition: "inline",
      }),
    );
    fixture.detectChanges();
    el = fixture.nativeElement;
    expect(el.querySelector(".clock-date-inline")?.textContent?.trim()).toBe(
      "2026-12-06",
    );
  });

  it("renders analog clock with dial shapes, numerals, ticks, and hands", () => {
    fixture.componentRef.setInput(
      "widget",
      makeWidget({
        clockMode: "analog",
        analogStyle: "railway",
        dialShape: "rounded-square",
        numberStyle: "roman",
        tickStyle: "hours",
        handStyle: "lollipop",
        showAnalogSeconds: true,
      }),
    );
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector(".clock-panel.mode-analog")).toBeTruthy();
    expect(el.querySelector(".clock-digital-block")).toBeNull();
    const svg = el.querySelector(".clock-analog-svg")!;
    expect(svg).toBeTruthy();
    expect(svg.querySelector("rect.clock-dial-face")).toBeTruthy();
    expect(svg.querySelectorAll(".clock-dial-numerals text").length).toBe(12);
    expect(svg.querySelectorAll(".clock-dial-ticks line").length).toBe(12);
    expect(svg.querySelector(".clock-hand-second circle")).toBeTruthy();
  });

  it("renders both analog and digital in stacked, side-by-side, and overlay modes", () => {
    for (const bothLayout of ["stacked", "side-by-side", "overlay"] as const) {
      fixture.componentRef.setInput(
        "widget",
        makeWidget({
          clockMode: "both",
          bothLayout,
          hourFormat: "24h",
        }),
      );
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector(`.clock-panel.both-${bothLayout}`)).toBeTruthy();
      expect(el.querySelector(".clock-analog-svg")).toBeTruthy();
      if (bothLayout === "overlay") {
        expect(el.querySelector(".clock-analog-overlay-text")).toBeTruthy();
        expect(el.querySelector(".clock-digital-block")).toBeNull();
      } else {
        expect(el.querySelector(".clock-digital-block")).toBeTruthy();
      }
    }
  });

  it("shows timezone label and custom glow/tabular/shadow classes when enabled", () => {
    fixture.componentRef.setInput(
      "widget",
      makeWidget({
        showTimezoneLabel: true,
        digitalGlow: true,
        tabularDigits: true,
        clockInnerShadow: true,
        timeFontFamily: "Orbitron",
        timeTextColor: "#32cd32",
      }),
    );
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector(".clock-panel.has-inner-shadow")).toBeTruthy();
    expect(el.querySelector(".clock-time-row.clock-digital-glow")).toBeTruthy();
    expect(el.querySelector(".clock-time-row.clock-tabular")).toBeTruthy();
    expect(el.querySelector(".clock-timezone")?.textContent?.trim()).toBe(
      "UTC",
    );
    const timeRow = el.querySelector(".clock-time-row") as HTMLElement;
    expect(timeRow.style.fontFamily).toContain("Orbitron");
    expect(timeRow.style.color).toBe("rgb(50, 205, 50)");
  });
});
