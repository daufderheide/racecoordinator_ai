import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { TranslationService } from "@app/services/translation.service";
import { TranslationServiceMock } from "@app/testing/translation-service.mock";

import { RacedayDriverOverallStandingComponent } from "./raceday-driver-overall-standing.component";

describe("RacedayDriverOverallStandingComponent", () => {
  let component: RacedayDriverOverallStandingComponent;
  let fixture: ComponentFixture<RacedayDriverOverallStandingComponent>;

  const baseWidget: AbsoluteWidgetNode = {
    id: "w-dr-overall-standing",
    widgetType: "driver-overall-standing",
    x: 40,
    y: 484,
    width: 1840,
    height: 220,
    zIndex: 106,
    customSettings: { expandWithContent: true },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayDriverOverallStandingComponent],
      providers: [
        { provide: TranslationService, useClass: TranslationServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayDriverOverallStandingComponent);
    component = fixture.componentInstance;
  });

  it("displays the driver's overall row and optional prediction evaluation card", () => {
    const d1 = Driver.createDefault("d1", "Noah Jack", "Boy Wonder");
    const d2 = Driver.createDefault("d2", "Alice", "The Girls");
    const p1 = new RaceParticipant(
      "p1",
      d1,
      2,
      23.59,
      94.113,
      3.047,
      4.092,
      4.25,
      23.59,
      2,
      100,
      10.778,
      5.1,
    );
    const p2 = new RaceParticipant(
      "p2",
      d2,
      1,
      25,
      90,
      3.0,
      3.6,
      3.6,
      25,
      1,
      100,
    );

    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "d1",
      participants: [p2, p1],
      heats: [],
      evaluationRecord: {
        driver_evaluations: [
          {
            driver_id: "d1",
            pre_race_win_prob: 0.42,
            projected_rank: 3,
            actual_rank: 2,
            projected_laps: 22,
            actual_laps: 24,
          },
        ],
      },
    });
    fixture.detectChanges();

    expect(component.overallRow?.rank).toBe(2);
    expect(component.overallRow?.gap1st).toBe(10.778);
    expect(
      fixture.nativeElement.querySelector(".prediction-section"),
    ).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain("42%");
  });

  it("opens and closes overall trajectory comparison dialog", () => {
    const d1 = Driver.createDefault("d1", "Noah Jack", "Boy Wonder");
    const d2 = Driver.createDefault("d2", "Alice", "The Girls");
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
      3.5,
      3.5,
      3.5,
      3.5,
      2,
      2,
      100,
    );
    const hd1 = new DriverHeatData("hd1", p1, 0, d1);
    hd1.addLapTime(1, 3.05, 3.05, 3.05, 3.05, 1, "d1", false);
    const hd2 = new DriverHeatData("hd2", p2, 1, d2);
    hd2.addLapTime(1, 3.5, 3.5, 3.5, 3.5, 1, "d2", false);
    const heat = new Heat("h1", 1, [hd1, hd2], ["hd1", "hd2"], true);

    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "d1",
      participants: [p1, p2],
      heats: [heat],
    });
    fixture.detectChanges();

    component.openOverallTrajectory();
    expect(component.showTrajectoryModal).toBeTrue();
    expect(component.trajectoryDriverAName).toBe("Boy Wonder");
    expect(component.trajectoryReferenceOptions.length).toBe(1);

    component.closeTrajectoryDialog();
    expect(component.showTrajectoryModal).toBeFalse();
  });
});
