import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayPredictionTableComponent } from "./raceday-prediction-table.component";

describe("RacedayPredictionTableComponent", () => {
  let component: RacedayPredictionTableComponent;
  let fixture: ComponentFixture<RacedayPredictionTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayPredictionTableComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayPredictionTableComponent);
    component = fixture.componentInstance;
  });

  it("should render sorted pre-race projections even when realtime snapshots exist and drill into driver results on click", () => {
    const parent = {
      ensurePredictionDataLoaded: jasmine.createSpy(
        "ensurePredictionDataLoaded",
      ),
      openDriverResults: jasmine.createSpy("openDriverResults"),
      predictionRecord: {
        pre_race: {
          projected_standings: [
            {
              driver_id: "d2",
              driver_name: "Bob",
              projected_rank: 2,
              projected_laps: 40,
              projected_time_seconds: 120,
              win_probability: 0.3,
              podium_probability: 0.7,
            },
            {
              driver_id: "d1",
              driver_name: "Alice",
              projected_rank: 1,
              projected_laps: 44,
              projected_time_seconds: 118,
              win_probability: 0.7,
              podium_probability: 0.9,
            },
          ],
        },
        realtime_snapshots: [
          {
            projected_standings: [
              {
                driver_id: "d2",
                driver_name: "Bob",
                projected_rank: 1,
                projected_laps: 48,
                projected_time_seconds: 112,
                win_probability: 0.95,
                podium_probability: 1.0,
                empirical_laps: 15,
              },
              {
                driver_id: "d1",
                driver_name: "Alice",
                projected_rank: 2,
                projected_laps: 41,
                projected_time_seconds: 125,
                win_probability: 0.05,
                podium_probability: 0.8,
                empirical_laps: 15,
              },
            ],
          },
        ],
      },
      evaluationRecord: {
        driver_evaluations: [{ driver_id: "d1", actual_rank: 1 }],
      },
    };
    fixture.componentRef.setInput("parent", parent);
    fixture.detectChanges();

    expect(parent.ensurePredictionDataLoaded).toHaveBeenCalled();
    expect(component.projections[0].driver_id).toBe("d1");
    expect(component.projections[0].win_probability).toBe(0.7);
    expect(component.projections[0].empirical_laps).toBeUndefined();
    expect(component.getActualRank("d1")).toBe(1);

    component.onSelectDriver(component.projections[0]);
    expect(parent.openDriverResults).toHaveBeenCalledWith("d1");
    expect(
      fixture.nativeElement.querySelectorAll(".prob-bar-fill.win-fill").length,
    ).toBe(2);
    expect(
      fixture.nativeElement.querySelectorAll(".prob-bar-fill.podium-fill")
        .length,
    ).toBe(2);
  });

  it("should return empty list when pre_race standings are empty even if realtime snapshots exist", () => {
    const parent = {
      ensurePredictionDataLoaded: jasmine.createSpy(
        "ensurePredictionDataLoaded",
      ),
      predictionRecord: {
        pre_race: { projected_standings: [] },
        realtime_snapshots: [
          {
            projected_standings: [
              {
                driver_id: "d1",
                driver_name: "Alice",
                projected_rank: 1,
                projected_laps: 44,
                projected_time_seconds: 118,
                win_probability: 0.7,
                podium_probability: 0.9,
              },
            ],
          },
        ],
      },
    };
    fixture.componentRef.setInput("parent", parent);
    fixture.detectChanges();

    expect(component.projections).toEqual([]);
  });

  it("should render info banner, implied pace, evaluation cards, diagnostic hovercard, and expandWithContent", () => {
    const parent = {
      ensurePredictionDataLoaded: jasmine.createSpy(
        "ensurePredictionDataLoaded",
      ),
      openDriverResults: jasmine.createSpy("openDriverResults"),
      predictionRecord: {
        pre_race: {
          projected_standings: [
            {
              driver_id: "d1",
              driver_name: "Driver 3B",
              projected_rank: 1,
              projected_laps: 100,
              projected_time_seconds: 390,
              win_probability: 0.99,
              podium_probability: 1.0,
              prior_median_lap_time: 3.9,
              prior_std_dev: 0.12,
              historical_laps: 50,
              simulated_wins: 990,
              total_simulations: 1000,
            },
          ],
        },
        realtime_snapshots: [],
      },
      evaluationRecord: {
        brier_score: 0.04,
        rank_mae: 0.5,
        lap_projection_mae: 1.2,
        driver_evaluations: [],
      },
    };
    fixture.componentRef.setInput("parent", parent);
    fixture.componentRef.setInput("widget", {
      id: "w-pr-table",
      widgetType: "prediction-table",
      x: 40,
      y: 122,
      width: 1840,
      height: 900,
      zIndex: 106,
      customSettings: {
        showProjectedTime: false,
        showActualRank: false,
        expandWithContent: true,
      },
    } as any);
    fixture.detectChanges();

    const rootEl: HTMLElement = fixture.nativeElement;
    expect(
      rootEl.querySelector(".prediction-table-widget")?.classList,
    ).toContain("expand-with-content");
    expect(rootEl.querySelector(".prediction-info-banner")).toBeTruthy();
    expect(
      rootEl.querySelectorAll(".records-dashboard .record-card").length,
    ).toBe(3);
    expect(rootEl.querySelector("tr.gold-row")).toBeTruthy();
    expect(
      rootEl
        .querySelector(".diagnostic-trigger .material-icons")
        ?.textContent?.trim(),
    ).toBe("science");
    expect(rootEl.querySelector(".pace-subtext")?.textContent).toContain(
      "3.90",
    );

    const triggerEl = rootEl.querySelector(
      ".driver-cell-wrapper",
    ) as HTMLElement;
    triggerEl.dispatchEvent(new MouseEvent("mouseenter"));
    fixture.detectChanges();
    const popoverEl = rootEl.querySelector(".diagnostic-card-popover");
    expect(popoverEl).toBeTruthy();
    expect(
      rootEl.querySelector(".prediction-table-widget .diagnostic-card-popover"),
    ).toBeNull();

    triggerEl.dispatchEvent(new MouseEvent("mouseleave"));
    fixture.detectChanges();
    expect(rootEl.querySelector(".diagnostic-card-popover")).toBeNull();

    (rootEl.querySelector("tr.prediction-row") as HTMLElement).click();
    expect(parent.openDriverResults).toHaveBeenCalledWith("d1");
  });

  it("clamps diagnostic hovercard inside the visible viewport when hovering near bottom of a tall page", () => {
    const wrapper = document.createElement("div");
    wrapper.className = "dashboard-wrapper";
    const canvas = document.createElement("div");
    canvas.className = "scalable-content";
    spyOn(wrapper, "getBoundingClientRect").and.returnValue({
      top: 0,
      bottom: 700,
      left: 0,
      right: 1280,
      width: 1280,
      height: 700,
    } as DOMRect);
    spyOn(canvas, "getBoundingClientRect").and.returnValue({
      top: -500,
      bottom: 2000,
      left: 0,
      right: 1280,
      width: 1280,
      height: 2500,
    } as DOMRect);

    const parent = {
      scale: 0.5,
      ensurePredictionDataLoaded: jasmine.createSpy(
        "ensurePredictionDataLoaded",
      ),
      openDriverResults: jasmine.createSpy("openDriverResults"),
      predictionRecord: {
        pre_race: {
          projected_standings: [
            {
              driver_id: "d1",
              driver_name: "Bottom Driver",
              projected_rank: 1,
              projected_laps: 50,
              projected_time_seconds: 200,
              win_probability: 0.5,
              podium_probability: 0.9,
            },
          ],
        },
        realtime_snapshots: [],
      },
    };
    fixture.componentRef.setInput("parent", parent);
    wrapper.appendChild(canvas);
    canvas.appendChild(fixture.nativeElement);
    document.body.appendChild(wrapper);
    fixture.detectChanges();

    try {
      const triggerEl = fixture.nativeElement.querySelector(
        ".driver-cell-wrapper",
      ) as HTMLElement;
      spyOn(triggerEl, "getBoundingClientRect").and.returnValue({
        top: 660,
        bottom: 690,
        left: 100,
        right: 300,
        width: 200,
        height: 30,
      } as DOMRect);

      component.onDriverHover(
        { currentTarget: triggerEl } as unknown as MouseEvent,
        component.projections[0],
      );

      // maxBottom in canvas coordinates = ((700 - 10) - (-500)) / 0.5 = 2380
      // With initialHeight 460 and measured popover clamping, popoverTop <= 2380 - 460 = 1920
      expect(component.popoverTop).toBeLessThanOrEqual(1920);
      const popEl = fixture.nativeElement.querySelector(
        ".diagnostic-card-popover",
      ) as HTMLElement;
      expect(popEl).toBeTruthy();
      expect(popEl.getBoundingClientRect().bottom).toBeLessThanOrEqual(700);
    } finally {
      wrapper.remove();
    }
  });

  it("prefers participant nickname over full name in table and hovercard when active race participants exist", () => {
    const parent = {
      ensurePredictionDataLoaded: jasmine.createSpy(
        "ensurePredictionDataLoaded",
      ),
      isReviewingPastRace: false,
      participants: [
        {
          objectId: "rp1",
          driver: {
            entity_id: "d1",
            name: "David Smith",
            nickname: "Speedy",
          },
        },
        {
          objectId: "rp2",
          team: { entity_id: "t1", name: "The Boys" },
          driver: { entity_id: "d2", name: "Member", nickname: "Mem" },
        },
      ],
      predictionRecord: {
        pre_race: {
          projected_standings: [
            {
              driver_id: "d1",
              driver_name: "David Smith",
              projected_rank: 1,
              projected_laps: 50,
              projected_time_seconds: 200,
              win_probability: 0.6,
              podium_probability: 0.9,
            },
            {
              driver_id: "t1",
              driver_name: "Team Fallback",
              projected_rank: 2,
              projected_laps: 48,
              projected_time_seconds: 210,
              win_probability: 0.4,
              podium_probability: 0.8,
            },
          ],
        },
        realtime_snapshots: [],
      },
    };
    fixture.componentRef.setInput("parent", parent);
    fixture.detectChanges();

    const names = Array.from(
      fixture.nativeElement.querySelectorAll(".driver-name"),
    ).map((el: any) => el.textContent.trim());
    expect(names).toEqual(["Speedy", "The Boys"]);

    const triggerEl = fixture.nativeElement.querySelector(
      ".driver-cell-wrapper",
    ) as HTMLElement;
    triggerEl.dispatchEvent(new MouseEvent("mouseenter"));
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector(".popover-driver-name")
        ?.textContent?.trim(),
    ).toBe("Speedy");
  });

  it("enables expand-with-content in UI editor view mode and disables it when customizing", () => {
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      isLayoutCustomizing: false,
    });
    fixture.componentRef.setInput("widget", {
      id: "w-pr-table-editor",
      widgetType: "prediction-table",
      x: 40,
      y: 122,
      width: 1840,
      height: 900,
      customSettings: {
        expandWithContent: true,
      },
    } as any);
    fixture.detectChanges();

    expect(component.isExpandWithContent).toBeTrue();
    expect(
      fixture.nativeElement.querySelector(".prediction-table-widget")
        ?.classList,
    ).toContain("expand-with-content");

    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      isLayoutCustomizing: true,
    });
    fixture.detectChanges();

    expect(component.isExpandWithContent).toBeFalse();
    expect(
      fixture.nativeElement.querySelector(".prediction-table-widget")
        ?.classList,
    ).not.toContain("expand-with-content");
  });
});
