import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayLapHistoryListComponent } from "./raceday-lap-history-list.component";

describe("RacedayLapHistoryListComponent", () => {
  let component: RacedayLapHistoryListComponent;
  let fixture: ComponentFixture<RacedayLapHistoryListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayLapHistoryListComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayLapHistoryListComponent);
    component = fixture.componentInstance;
  });

  function makeHeatDriver(
    objectId: string,
    laneIndex: number,
    laps: Array<{
      time: number;
      driverId?: string;
      isDrift?: boolean;
      segments?: number[];
    }>,
    teamName?: string,
  ): DriverHeatData {
    const driver = {
      entity_id: objectId,
      name: `Driver ${objectId}`,
      nickname: `Nick-${objectId}`,
    } as any;
    const participant = {
      objectId,
      driver,
      team: teamName ? { name: teamName, drivers: [driver] } : undefined,
    } as any;
    const hd = new DriverHeatData(objectId, participant, laneIndex, driver);
    (hd as any)._lapsWithDetails = laps.map((l) => ({
      time: l.time,
      driverId: l.driverId ?? objectId,
      isDrift: Boolean(l.isDrift),
      segments: l.segments,
    }));
    (hd as any)._bestLapTime = Math.min(...laps.map((l) => l.time));
    return hd;
  }

  it("should render laps and segments for lane driverSource on selected heat", () => {
    const lane0 = makeHeatDriver("p1", 0, [
      { time: 4.5, segments: [1.5, 3.0] },
      { time: 4.1, isDrift: true, segments: [1.4, 2.7] },
    ]);
    const lane1 = makeHeatDriver("p2", 1, [
      { time: 5.2, segments: [2.0, 3.2] },
    ]);

    fixture.componentRef.setInput("parent", {
      heats: [
        { heatNumber: 1, heatDrivers: [lane0, lane1] },
        { heatNumber: 2, heatDrivers: [lane1] },
      ],
    });
    fixture.componentRef.setInput("selectedHeatIndex", 0);
    fixture.componentRef.setInput("widget", {
      id: "lhl-1",
      widgetType: "lap-history-list",
      x: 0,
      y: 0,
      width: 600,
      height: 200,
      customSettings: {
        driverSource: "lane",
        heatSource: "selected",
        targetIndex: 0,
        expandWithContent: true,
      },
    });
    fixture.detectChanges();

    expect(component.laps.length).toBe(2);
    expect(component.bestLapTime).toBe(4.1);
    const cards = fixture.nativeElement.querySelectorAll(".lap-history-card");
    expect(cards.length).toBe(2);
    expect(
      fixture.nativeElement
        .querySelector(".lap-history-time.is-best")
        ?.textContent?.trim(),
    ).toBe("4.100");
    expect(
      fixture.nativeElement.querySelectorAll(".lap-history-segment-pill")
        .length,
    ).toBe(4);
    expect(
      fixture.nativeElement.querySelector(".lap-history-drift"),
    ).toBeTruthy();
  });

  it("should resolve hostDriver by activeDriverId across participants", () => {
    const d1 = makeHeatDriver("p1", 0, [{ time: 4.8 }], "Team Alpha");
    const d2 = makeHeatDriver("p2", 1, [{ time: 3.9 }], "Team Beta");

    fixture.componentRef.setInput("parent", {
      activeDriverId: "p2",
      participants: [d1.participant, d2.participant],
      heats: [{ heatNumber: 1, heatDrivers: [d1, d2] }],
    });
    fixture.componentRef.setInput("selectedHeatIndex", 0);
    fixture.componentRef.setInput("widget", {
      id: "lhl-2",
      widgetType: "lap-history-list",
      x: 0,
      y: 0,
      width: 600,
      height: 200,
      customSettings: {
        driverSource: "hostDriver",
        heatSource: "selected",
      },
    });
    fixture.detectChanges();

    expect(component.laps.length).toBe(1);
    expect(component.laps[0].time).toBe(3.9);
    expect(component.getDriverName("p2")).toBe("Nick-p2");
  });

  it("should show mock laps in UI editor mode when no live data exists", () => {
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
    });
    fixture.componentRef.setInput("widget", {
      id: "lhl-3",
      widgetType: "lap-history-list",
      x: 0,
      y: 0,
      width: 600,
      height: 200,
      customSettings: {},
    });
    fixture.detectChanges();

    expect(component.laps.length).toBe(3);
  });

  it("enables expand-with-content in view mode and disables it when customizing layout", () => {
    fixture.componentRef.setInput("widget", {
      id: "lhl-4",
      widgetType: "lap-history-list",
      x: 0,
      y: 0,
      width: 600,
      height: 184,
      customSettings: {
        expandWithContent: true,
      },
    });
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      isLayoutCustomizing: false,
    });
    fixture.detectChanges();

    expect(component.isExpandWithContent).toBeTrue();
    expect(
      fixture.nativeElement.querySelector(".lap-history-list-widget")
        ?.classList,
    ).toContain("expand-with-content");

    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      isLayoutCustomizing: true,
    });
    fixture.detectChanges();

    expect(component.isExpandWithContent).toBeFalse();
    expect(
      fixture.nativeElement.querySelector(".lap-history-list-widget")
        ?.classList,
    ).not.toContain("expand-with-content");
  });
});
