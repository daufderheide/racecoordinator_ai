import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { TranslationService } from "@app/services/translation.service";
import { TranslationServiceMock } from "@app/testing/translation-service.mock";

import { RacedayHeatExpandersComponent } from "./raceday-heat-expanders.component";

describe("RacedayHeatExpandersComponent", () => {
  let component: RacedayHeatExpandersComponent;
  let fixture: ComponentFixture<RacedayHeatExpandersComponent>;

  const baseWidget: AbsoluteWidgetNode = {
    id: "w-hr-expanders",
    widgetType: "heat-expanders",
    x: 40,
    y: 122,
    width: 1840,
    height: 640,
    zIndex: 106,
    customSettings: {
      expandWithContent: true,
      backgroundColor: "transparent",
    },
  };

  function makeHeat(): {
    heat: Heat;
    participants: RaceParticipant[];
    race: any;
  } {
    const d1 = Driver.createDefault("d1", "Alice", "The Girls");
    const d2 = Driver.createDefault("d2", "Bob", "Bull Dog");
    const p1 = new RaceParticipant(
      "p1",
      d1,
      1,
      1,
      3.05,
      3.05,
      3.05,
      3.05,
      1,
      1,
      100,
    );
    const p2 = new RaceParticipant(
      "p2",
      d2,
      2,
      1,
      3.4,
      3.4,
      3.4,
      3.4,
      2,
      2,
      100,
    );

    const hd1 = new DriverHeatData("hd1", p1, 0, d1);
    hd1.rank = 1;
    hd1.addLapTime(
      1,
      3.05,
      3.05,
      3.05,
      3.05,
      1,
      "d1",
      false,
      undefined,
      [1.053, 1.997],
    );

    const hd2 = new DriverHeatData("hd2", p2, 1, d2);
    hd2.rank = 2;
    hd2.addLapTime(
      1,
      3.4,
      3.4,
      3.4,
      3.4,
      1,
      "d2",
      false,
      undefined,
      [1.2, 2.2],
    );

    const heat = new Heat("h1", 1, [hd2, hd1], ["hd1", "hd2"], true);
    const race = {
      track: {
        lanes: [
          { background_color: "#ef4444", foreground_color: "#ffffff" },
          { background_color: "#e2e8f0", foreground_color: "#0f172a" },
        ],
      },
      group_options: { enabled: false, names: [] },
    };
    return { heat, participants: [p1, p2], race };
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayHeatExpandersComponent],
      providers: [
        {
          provide: TranslationService,
          useClass: TranslationServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayHeatExpandersComponent);
    component = fixture.componentInstance;
  });

  it("renders lanes sorted by laneIndex and expands the first lane by default", () => {
    const { heat, participants, race } = makeHeat();
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      heats: [heat],
      selectedHeatIndex: 0,
      participants,
      race,
    });
    fixture.detectChanges();

    expect(component.heatDataList.length).toBe(2);
    expect(component.heatDataList[0].heatDriver.objectId).toBe("hd1");
    expect(component.heatDataList[1].heatDriver.objectId).toBe("hd2");
    expect(component.isExpanded("hd1")).toBeTrue();
    expect(component.isExpanded("hd2")).toBeFalse();
    expect(
      fixture.nativeElement.querySelectorAll("app-heat-driver-expander").length,
    ).toBe(2);
  });

  it("toggles lane expansion state without resetting on live updates", () => {
    const { heat, participants, race } = makeHeat();
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      heats: [heat],
      selectedHeatIndex: 0,
      participants,
      race,
    });
    fixture.detectChanges();

    component.toggleHeat("hd1");
    component.toggleHeat("hd2");
    expect(component.isExpanded("hd1")).toBeFalse();
    expect(component.isExpanded("hd2")).toBeTrue();

    // Simulate a live lap arriving for the same heat.
    heat.heatDrivers[1].addLapTime(2, 3.1, 3.075, 3.075, 3.05, 2, "d1", false);
    fixture.detectChanges();
    expect(component.isExpanded("hd1")).toBeFalse();
    expect(component.isExpanded("hd2")).toBeTrue();
  });

  it("opens and closes ghost trajectory dialog for a selected lane", () => {
    const { heat, participants, race } = makeHeat();
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      heats: [heat],
      selectedHeatIndex: 0,
      participants,
      race,
    });
    fixture.detectChanges();

    component.openHeatTrajectory(component.heatDataList[0]);
    expect(component.showTrajectoryModal).toBeTrue();
    expect(component.trajectoryDriverAName).toBe("The Girls");
    expect(component.trajectoryReferenceOptions.length).toBe(1);

    component.closeTrajectoryDialog();
    expect(component.showTrajectoryModal).toBeFalse();
  });

  it("renders mock expanders in UI editor mode when live heats are absent", () => {
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      heats: [],
    });
    fixture.detectChanges();

    expect(component.heatDataList.length).toBeGreaterThan(0);
    expect(
      component.isExpanded(component.heatDataList[0].heatDriver.objectId),
    ).toBeTrue();
  });

  it("shows empty state when no active heat exists outside UI editor", () => {
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", { heats: [] });
    fixture.detectChanges();

    expect(component.heatDataList.length).toBe(0);
    expect(
      fixture.nativeElement.querySelector(".no-heat-data-container"),
    ).not.toBeNull();
  });

  it("enables expand-with-content in UI editor view mode and disables it when customizing", () => {
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      isLayoutCustomizing: false,
      heats: [],
    });
    fixture.detectChanges();

    expect(component.isExpandWithContent).toBeTrue();
    expect(
      fixture.nativeElement.querySelector(".heat-expanders-widget")?.classList,
    ).toContain("expand-with-content");

    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      isLayoutCustomizing: true,
      heats: [],
    });
    fixture.detectChanges();

    expect(component.isExpandWithContent).toBeFalse();
    expect(
      fixture.nativeElement.querySelector(".heat-expanders-widget")?.classList,
    ).not.toContain("expand-with-content");
  });
});
