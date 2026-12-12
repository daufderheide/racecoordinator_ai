import { ComponentFixture, TestBed } from "@angular/core/testing";
import { of, Subject } from "rxjs";
import { DataService } from "@app/data.service";
import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { RaceState } from "@app/proto/antigravity";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { TranslationService } from "@app/services/translation.service";
import { TranslationServiceMock } from "@app/testing/translation-service.mock";

import { RacedayDriverStatsComponent } from "./raceday-driver-stats.component";

describe("RacedayDriverStatsComponent", () => {
  let component: RacedayDriverStatsComponent;
  let fixture: ComponentFixture<RacedayDriverStatsComponent>;
  let raceState$: Subject<RaceState>;
  let laps$: Subject<any>;
  let getDriverStatisticsSpy: jasmine.Spy;

  const baseWidget: AbsoluteWidgetNode = {
    id: "w-dr-stats-card",
    widgetType: "driver-stats",
    x: 40,
    y: 144,
    width: 1840,
    height: 320,
    zIndex: 105,
    customSettings: { expandWithContent: true },
  };

  beforeEach(async () => {
    raceState$ = new Subject<RaceState>();
    laps$ = new Subject<any>();
    getDriverStatisticsSpy = jasmine
      .createSpy("getDriverStatistics")
      .and.returnValue(
        of({
          best_lap_time: 3.047,
          best_lap_count: 23.59,
          lane_best_lap_times: [3.112, 3.047],
          lane_best_lap_counts: [22.0, 23.59],
        }),
      );

    await TestBed.configureTestingModule({
      imports: [RacedayDriverStatsComponent],
      providers: [
        { provide: TranslationService, useClass: TranslationServiceMock },
        {
          provide: DataService,
          useValue: { getDriverStatistics: getDriverStatisticsSpy },
        },
        {
          provide: RaceConnectionService,
          useValue: { raceState$, laps$ },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayDriverStatsComponent);
    component = fixture.componentInstance;
  });

  it("loads driver statistics and renders overall highlights plus per-lane rows", () => {
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "d1",
      race: {
        entity_id: "r1",
        track: {
          lanes: [
            { background_color: "#ef4444" },
            { background_color: "#e2e8f0" },
          ],
        },
      },
    });
    fixture.detectChanges();

    expect(getDriverStatisticsSpy).toHaveBeenCalledWith("d1", "r1", false);
    const laneRows = fixture.nativeElement.querySelectorAll(".lane-stat-row");
    expect(laneRows.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain("3.047s");
    expect(fixture.nativeElement.textContent).toContain("23.59");
  });

  it("reloads statistics when race transitions to RACE_OVER", () => {
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "d1",
      race: { entity_id: "r1", track: { lanes: [] } },
    });
    fixture.detectChanges();
    expect(getDriverStatisticsSpy).toHaveBeenCalledTimes(1);

    raceState$.next(RaceState.RACE_OVER);
    expect(getDriverStatisticsSpy).toHaveBeenCalledTimes(2);
  });

  it("resolves participant objectId to canonical driver entity_id and refreshes on laps$", () => {
    const d1 = Driver.createDefault("driver_canonical_1", "Bob", "Bull Dog");
    const p1 = new RaceParticipant(
      "rp_1",
      d1,
      1,
      1,
      3.1,
      3.1,
      3.1,
      3.1,
      1,
      1,
      100,
    );
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "rp_1",
      participants: [p1],
      heats: [],
      race: { entity_id: "r1", track: { lanes: [] } },
    });
    fixture.detectChanges();

    expect(getDriverStatisticsSpy).toHaveBeenCalledWith(
      "driver_canonical_1",
      "r1",
      false,
    );

    laps$.next({});
    expect(getDriverStatisticsSpy).toHaveBeenCalledTimes(2);
  });

  it("provides mock statistics in UI editor mode", () => {
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
    });
    fixture.detectChanges();

    expect(component.activeStats.best_lap_time).toBe(3.047);
    expect(component.lanes.length).toBeGreaterThan(0);
  });
});
