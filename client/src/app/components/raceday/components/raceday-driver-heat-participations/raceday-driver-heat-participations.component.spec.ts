import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { TranslationService } from "@app/services/translation.service";
import { TranslationServiceMock } from "@app/testing/translation-service.mock";

import { RacedayDriverHeatParticipationsComponent } from "./raceday-driver-heat-participations.component";

describe("RacedayDriverHeatParticipationsComponent", () => {
  let component: RacedayDriverHeatParticipationsComponent;
  let fixture: ComponentFixture<RacedayDriverHeatParticipationsComponent>;

  const baseWidget: AbsoluteWidgetNode = {
    id: "w-dr-heat-participations",
    widgetType: "driver-heat-participations",
    x: 40,
    y: 724,
    width: 1840,
    height: 740,
    zIndex: 106,
    customSettings: { expandWithContent: true },
  };

  function makeScenario() {
    const d1 = Driver.createDefault("d1", "Noah Jack", "Boy Wonder");
    const d2 = Driver.createDefault("d2", "Alice", "The Girls");
    const p1 = new RaceParticipant(
      "p1",
      d1,
      2,
      2,
      7.0,
      3.05,
      3.5,
      3.5,
      2,
      2,
      100,
    );
    const p2 = new RaceParticipant(
      "p2",
      d2,
      1,
      2,
      6.4,
      3.0,
      3.2,
      3.2,
      1,
      1,
      100,
    );

    const hd1h1 = new DriverHeatData("hd1_1", p1, 3, d1);
    hd1h1.rank = 2;
    hd1h1.addLapTime(
      1,
      3.047,
      3.047,
      3.047,
      3.047,
      1,
      "d1",
      false,
      undefined,
      [1.05, 1.997],
    );
    const hd2h1 = new DriverHeatData("hd2_1", p2, 0, d2);
    hd2h1.rank = 1;
    hd2h1.addLapTime(1, 3.0, 3.0, 3.0, 3.0, 1, "d2", false);

    const hd1h2 = new DriverHeatData("hd1_2", p1, 0, d1);
    hd1h2.rank = 1;
    hd1h2.addLapTime(1, 3.953, 3.953, 3.953, 3.953, 1, "d1", false);

    const h1 = new Heat("h1", 1, [hd2h1, hd1h1], ["hd2_1", "hd1_1"], true);
    const h2 = new Heat("h2", 2, [hd1h2], ["hd1_2"], false);
    const race = {
      track: {
        lanes: [
          { background_color: "#ef4444", foreground_color: "#fff" },
          { background_color: "#fff", foreground_color: "#000" },
          { background_color: "#3b82f6", foreground_color: "#fff" },
          { background_color: "#eab308", foreground_color: "#000" },
        ],
      },
      group_options: { enabled: false, names: [] },
    };
    return { heats: [h2, h1], participants: [p1, p2], race };
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayDriverHeatParticipationsComponent],
      providers: [
        { provide: TranslationService, useClass: TranslationServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayDriverHeatParticipationsComponent);
    component = fixture.componentInstance;
  });

  it("renders driver heats sorted by heatNumber with the first heat expanded", () => {
    const { heats, participants, race } = makeScenario();
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "d1",
      heats,
      participants,
      race,
    });
    fixture.detectChanges();

    expect(component.driverHeats.length).toBe(2);
    expect(component.driverHeats[0].heat.heatNumber).toBe(1);
    expect(component.driverHeats[1].heat.heatNumber).toBe(2);
    expect(component.isExpanded("h1")).toBeTrue();
    expect(component.isExpanded("h2")).toBeFalse();
    expect(
      fixture.nativeElement.querySelectorAll("app-heat-driver-expander").length,
    ).toBe(2);
  });

  it("toggles heat cards and opens heat trajectory dialog", () => {
    const { heats, participants, race } = makeScenario();
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "d1",
      heats,
      participants,
      race,
    });
    fixture.detectChanges();

    component.toggleHeat("h1");
    expect(component.isExpanded("h1")).toBeFalse();
    component.toggleHeat("h2");
    expect(component.isExpanded("h2")).toBeTrue();

    component.openHeatTrajectory(component.driverHeats[0]);
    expect(component.showTrajectoryModal).toBeTrue();
    expect(component.trajectoryReferenceOptions.length).toBe(1);
    component.closeTrajectoryDialog();
    expect(component.showTrajectoryModal).toBeFalse();
  });

  it("shows empty message when no heats exist for the driver outside UI editor", () => {
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "missing",
      heats: [],
      participants: [],
    });
    fixture.detectChanges();

    expect(component.driverHeats.length).toBe(0);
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
      fixture.nativeElement.querySelector(".driver-heat-participations-widget")
        ?.classList,
    ).toContain("expand-with-content");

    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      isLayoutCustomizing: true,
      heats: [],
    });
    fixture.detectChanges();

    expect(component.isExpandWithContent).toBeFalse();
    expect(
      fixture.nativeElement.querySelector(".driver-heat-participations-widget")
        ?.classList,
    ).not.toContain("expand-with-content");
  });
});
