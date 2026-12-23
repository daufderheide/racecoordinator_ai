import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Race } from "@app/models/race";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { Heat } from "@app/race/heat";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayHeatInfoComponent } from "./raceday-heat-info.component";
import { RacedayHeatInfoHarness } from "./testing/raceday-heat-info.harness";

describe("RacedayHeatInfoComponent", () => {
  let component: RacedayHeatInfoComponent;
  let fixture: ComponentFixture<RacedayHeatInfoComponent>;
  let harness: RacedayHeatInfoHarness;

  beforeEach(async () => {
    mockTranslationService.translate.and.callFake(
      (key: string, params?: any) => {
        if (key === "RD_HEAT_OF_TOTAL" && params) {
          return `${params.current} of ${params.total}`;
        }
        return key;
      },
    );

    await TestBed.configureTestingModule({
      imports: [RacedayHeatInfoComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayHeatInfoComponent);
    component = fixture.componentInstance;
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      RacedayHeatInfoHarness,
    );
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should display empty content when inputs are missing", async () => {
    expect(await harness.getLabel()).toBe("");
    expect(await harness.getHeatStatus()).toBe("");
  });

  it("should display heat info when inputs are provided", async () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("race", {
      group_options: { enabled: false },
    } as Race);

    fixture.detectChanges();

    expect(await harness.getLabel()).toBe("RD_HEAT:");
    expect((await harness.getHeatStatus()).trim()).toBe("3 of 6");
  });

  it("should show an infinite total for any race with infinite_times_through", async () => {
    fixture.componentRef.setInput("heat", { heatNumber: 5, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("race", {
      practice: false,
      heat_times_through: 2,
      infinite_times_through: true,
      group_options: { enabled: false },
    } as Race);

    fixture.detectChanges();

    expect((await harness.getHeatStatus()).trim()).toBe("5 of ∞");
  });

  // https://github.com/daufderheide/racecoordinator_ai/issues/471
  it("should show an infinite total for an unlimited practice", async () => {
    fixture.componentRef.setInput("heat", { heatNumber: 5, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("race", {
      practice: true,
      heat_times_through: 0,
      group_options: { enabled: false },
    } as Race);

    fixture.detectChanges();

    expect((await harness.getHeatStatus()).trim()).toBe("5 of ∞");
  });

  it("should show the real total for a practice with times through set", async () => {
    fixture.componentRef.setInput("heat", { heatNumber: 5, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("race", {
      practice: true,
      heat_times_through: 3,
      group_options: { enabled: false },
    } as Race);

    fixture.detectChanges();

    expect((await harness.getHeatStatus()).trim()).toBe("5 of 6");
  });

  it("should display group details when group options are enabled", async () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 2 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("race", {
      group_options: { enabled: true },
    } as Race);

    fixture.detectChanges();

    expect(await harness.getLabel()).toBe("RD_HEAT:");
    expect((await harness.getHeatStatus()).trim()).toBe(
      "3 of 6 - RE_GROUPS_LABEL: 3",
    );
  });

  it("should display custom group name when group names are specified", async () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 1 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("race", {
      group_options: { enabled: true, names: ["Novice Group", "Pro Group"] },
    } as Race);

    fixture.detectChanges();

    expect((await harness.getHeatStatus()).trim()).toBe("3 of 6 - Pro Group");
  });

  it("should apply custom font size and fallback when scaleMode is custom", () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      scaleMode: "",
      customSettings: {
        labelFontSize: 19,
        valueFontSize: 25,
      },
    } as any);
    fixture.detectChanges();
    (component as any).fitText();

    const labelEl: HTMLElement =
      fixture.nativeElement.querySelector(".label-text");
    const valueEl: HTMLElement =
      fixture.nativeElement.querySelector(".value-text");
    expect(labelEl.style.fontSize).toBe("19px");
    expect(valueEl.style.fontSize).toBe("25px");

    const panelEl: HTMLElement =
      fixture.nativeElement.querySelector(".info-section");
    expect(panelEl.style.getPropertyValue("--header-label-font-size")).toBe(
      "19px",
    );
    expect(panelEl.style.getPropertyValue("--header-value-font-size")).toBe(
      "25px",
    );

    // Test fallback when customSettings lacks font sizes
    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      scaleMode: "",
      customSettings: {},
    } as any);
    fixture.detectChanges();
    (component as any).fitText();

    expect(labelEl.style.fontSize).toBe("13px");
    expect(valueEl.style.fontSize).toBe("18px");
  });

  it("should apply custom font sizes even when scaleMode is auto", () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      scaleMode: "auto",
      customSettings: {
        labelFontSize: 19,
        valueFontSize: 25,
      },
    } as any);
    fixture.detectChanges();
    (component as any).fitText();

    const labelEl: HTMLElement =
      fixture.nativeElement.querySelector(".label-text");
    const valueEl: HTMLElement =
      fixture.nativeElement.querySelector(".value-text");
    expect(labelEl.style.fontSize).toBe("19px");
    expect(valueEl.style.fontSize).toBe("25px");

    const panelEl: HTMLElement =
      fixture.nativeElement.querySelector(".info-section");
    expect(panelEl.style.getPropertyValue("--header-label-font-size")).toBe(
      "19px",
    );
    expect(panelEl.style.getPropertyValue("--header-value-font-size")).toBe(
      "25px",
    );
  });

  it("should not apply inline font size and auto-scale when scaleMode is auto and customSettings lacks font sizes", () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      scaleMode: "auto",
      customSettings: {},
    } as any);
    fixture.detectChanges();

    const labelEl: HTMLElement =
      fixture.nativeElement.querySelector(".label-text");
    const valueEl: HTMLElement =
      fixture.nativeElement.querySelector(".value-text");
    expect(labelEl.style.fontSize).toBe("");
    expect(valueEl.style.fontSize).toBe("");
  });

  it("should calculate corresponding font size when only labelFontSize or valueFontSize is provided", () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      scaleMode: "auto",
      customSettings: {
        labelFontSize: 20,
      },
    } as any);
    fixture.detectChanges();
    (component as any).fitText();

    const panelEl: HTMLElement =
      fixture.nativeElement.querySelector(".info-section");
    expect(panelEl.style.getPropertyValue("--header-label-font-size")).toBe(
      "20px",
    );
    expect(panelEl.style.getPropertyValue("--header-value-font-size")).toBe(
      `${Math.floor(20 / (55 / 80))}px`,
    );

    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      scaleMode: "auto",
      customSettings: {
        valueFontSize: 30,
      },
    } as any);
    fixture.detectChanges();
    (component as any).fitText();

    expect(panelEl.style.getPropertyValue("--header-label-font-size")).toBe(
      `${Math.floor(30 * (55 / 80))}px`,
    );
    expect(panelEl.style.getPropertyValue("--header-value-font-size")).toBe(
      "30px",
    );
  });

  it("should apply custom font sizes when scaleMode is fixed", () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      scaleMode: "fixed",
      customSettings: {
        labelFontSize: 22,
        valueFontSize: 28,
      },
    } as any);
    fixture.detectChanges();
    (component as any).fitText();

    const labelEl: HTMLElement =
      fixture.nativeElement.querySelector(".label-text");
    const valueEl: HTMLElement =
      fixture.nativeElement.querySelector(".value-text");
    expect(labelEl.style.fontSize).toBe("22px");
    expect(valueEl.style.fontSize).toBe("28px");

    const panelEl: HTMLElement =
      fixture.nativeElement.querySelector(".info-section");
    expect(panelEl.style.getPropertyValue("--header-label-font-size")).toBe(
      "22px",
    );
    expect(panelEl.style.getPropertyValue("--header-value-font-size")).toBe(
      "28px",
    );
  });

  it("should apply background color when configured in customSettings or widget", () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      customSettings: {
        backgroundColor: "#123456",
      },
    } as any);
    fixture.detectChanges();

    const panelEl: HTMLElement =
      fixture.nativeElement.querySelector(".info-section");
    expect(panelEl.style.backgroundColor).toBe("rgb(18, 52, 86)");
    expect(component.effectiveBackgroundColor()).toBe("#123456");
  });

  it("should apply line alignment, vertical alignment, and horizontal/vertical offset via PartTextStyleDirective", () => {
    fixture.componentRef.setInput("heat", { heatNumber: 3, group: 0 } as Heat);
    fixture.componentRef.setInput("totalHeats", 6);
    fixture.componentRef.setInput("widget", {
      id: "w-heat",
      widgetType: "heat-info",
      customSettings: {
        lineAlignment: "left",
        lineHorizontalOffset: 3,
        lineVerticalAlignment: "top",
        lineVerticalOffset: 4,
      },
    } as any);
    fixture.detectChanges();

    const panelEl: HTMLElement =
      fixture.nativeElement.querySelector(".info-section");
    expect(panelEl.style.justifyContent).toBe("flex-start");
    expect(panelEl.style.alignItems).toBe("flex-start");
    expect(panelEl.style.left).toBe("3px");
    expect(panelEl.style.top).toBe("4px");
  });

  describe("configurable label options (#1311)", () => {
    it("displays custom label text when configured and falls back to default when blank", async () => {
      fixture.componentRef.setInput("heat", {
        heatNumber: 2,
        group: 0,
      } as Heat);
      fixture.componentRef.setInput("totalHeats", 8);
      fixture.componentRef.setInput("race", {
        group_options: { enabled: false },
      } as Race);
      fixture.componentRef.setInput("widget", {
        id: "w-heat",
        widgetType: "heat-info",
        customSettings: {
          customLabel: "  Session:  ",
        },
      } as any);
      fixture.detectChanges();

      expect(await harness.getLabel()).toBe("Session:");
      expect((await harness.getHeatStatus()).trim()).toBe("2 of 8");

      fixture.componentRef.setInput("widget", {
        id: "w-heat",
        widgetType: "heat-info",
        customSettings: {
          customLabel: "   ",
        },
      } as any);
      fixture.detectChanges();

      expect(await harness.getLabel()).toBe("RD_HEAT:");
    });

    it("removes the label element completely when showLabel is false", async () => {
      fixture.componentRef.setInput("heat", {
        heatNumber: 2,
        group: 0,
      } as Heat);
      fixture.componentRef.setInput("totalHeats", 8);
      fixture.componentRef.setInput("race", {
        group_options: { enabled: false },
      } as Race);
      fixture.componentRef.setInput("widget", {
        id: "w-heat",
        widgetType: "heat-info",
        scaleMode: "auto",
        customSettings: {
          showLabel: false,
          customLabel: "Session",
        },
      } as any);
      fixture.detectChanges();
      (component as any).fitText();

      expect(fixture.nativeElement.querySelector(".label-text")).toBeNull();
      expect(await harness.getLabel()).toBe("");
      expect((await harness.getHeatStatus()).trim()).toBe("2 of 8");
    });
  });
});
