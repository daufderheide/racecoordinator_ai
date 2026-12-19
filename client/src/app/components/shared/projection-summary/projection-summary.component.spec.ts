import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { PredictionSnapshot } from "@app/services/race-prediction.service";
import { TranslationService } from "@app/services/translation.service";

import { ProjectionSummaryComponent } from "./projection-summary.component";

describe("ProjectionSummaryComponent", () => {
  let component: ProjectionSummaryComponent;
  let fixture: ComponentFixture<ProjectionSummaryComponent>;

  const snapshot: PredictionSnapshot = {
    heat_index: 0,
    completed_laps: 0,
    win_probabilities: { d1: 0.72, d2: 0.28 },
    podium_probabilities: { d1: 0.96, d2: 0.84 },
    projected_standings: [
      {
        driver_id: "d2",
        driver_name: "Bob",
        projected_rank: 2,
        projected_laps: 40,
        projected_time_seconds: 168.4,
        win_probability: 0.28,
        podium_probability: 0.84,
        historical_laps: 0,
        total_simulations: 1000,
      },
      {
        driver_id: "d1",
        driver_name: "Ann",
        projected_rank: 1,
        projected_laps: 40,
        projected_time_seconds: 156.0,
        win_probability: 0.72,
        podium_probability: 0.96,
        historical_laps: 120,
        total_simulations: 1000,
      },
    ],
    heat_forecasts: [],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectionSummaryComponent, TranslatePipe],
      providers: [
        {
          provide: TranslationService,
          useValue: {
            translate: (key: string, params?: Record<string, unknown>) =>
              params
                ? `${key} ${Object.keys(params)
                    .sort()
                    .map((k) => `${k}=${params[k]}`)
                    .join(" ")}`
                : key,
            getTranslation: (key: string) => key,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectionSummaryComponent);
    component = fixture.componentInstance;
  });

  it("prompts to pick a race when no race is selected", () => {
    fixture.componentRef.setInput("hasRace", false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      "RDL_PROJECTIONS_NO_RACE",
    );
  });

  it("prompts to add drivers when no drivers are selected", () => {
    fixture.componentRef.setInput("hasRace", true);
    fixture.componentRef.setInput("hasDrivers", false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      "RDL_PROJECTIONS_NO_DRIVERS",
    );
  });

  it("shows loading state while computing projections", () => {
    fixture.componentRef.setInput("hasRace", true);
    fixture.componentRef.setInput("hasDrivers", true);
    fixture.componentRef.setInput("loading", true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      "RDL_PROJECTIONS_LOADING",
    );
  });

  it("explains when no historical track data exists for any driver", () => {
    fixture.componentRef.setInput("hasRace", true);
    fixture.componentRef.setInput("hasDrivers", true);
    fixture.componentRef.setInput("prediction", {
      ...snapshot,
      projected_standings: [
        {
          driver_id: "d1",
          driver_name: "Ann",
          projected_rank: -1,
          projected_laps: -1,
          projected_time_seconds: -1,
          win_probability: -1,
          podium_probability: -1,
          total_simulations: 0,
        },
      ],
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      "RDL_PROJECTIONS_NO_HISTORY",
    );
  });

  it("renders sorted projections with time for lap races and laps for timed races", () => {
    fixture.componentRef.setInput("hasRace", true);
    fixture.componentRef.setInput("hasDrivers", true);
    fixture.componentRef.setInput("raceName", "Sprint");
    fixture.componentRef.setInput("isTimedRace", false);
    fixture.componentRef.setInput("prediction", snapshot);
    fixture.componentRef.setInput(
      "resolveDriverName",
      (id: string, fallback: string) =>
        id === "d1" ? "Ann (Rocket)" : fallback,
    );
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll("tbody tr");
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain("Ann (Rocket)");
    expect(rows[0].textContent).toContain("72%");
    expect(rows[0].textContent).toContain("96%");
    expect(rows[0].textContent).toContain("156.0s");
    expect(rows[0].getAttribute("title")).toContain("RDL_PROJ_ROW_SUMMARY ");
    expect(rows[1].getAttribute("title")).toContain(
      "RDL_PROJ_ROW_SUMMARY_COLD",
    );

    fixture.componentRef.setInput("isTimedRace", true);
    fixture.detectChanges();
    const timedRows = fixture.nativeElement.querySelectorAll("tbody tr");
    expect(timedRows[0].textContent).toContain("40.0");
  });

  it("emits refresh when the refresh button is clicked", () => {
    const spy = jasmine.createSpy("refresh");
    component.refresh.subscribe(spy);
    fixture.componentRef.setInput("hasRace", true);
    fixture.componentRef.setInput("hasDrivers", true);
    fixture.componentRef.setInput("prediction", snapshot);
    fixture.detectChanges();

    fixture.nativeElement
      .querySelector("#projection-summary-refresh-btn")
      .click();
    expect(spy).toHaveBeenCalled();
  });

  it("displays DEMO badge when showing demo history and allows switching between Real and Demo", () => {
    const modeSpy = jasmine.createSpy("modeChange");
    component.modeChange.subscribe(modeSpy);
    fixture.componentRef.setInput("hasRace", true);
    fixture.componentRef.setInput("hasDrivers", true);
    fixture.componentRef.setInput("prediction", snapshot);
    fixture.componentRef.setInput("isDemo", true);
    fixture.componentRef.setInput("hasRealData", true);
    fixture.componentRef.setInput("hasDemoData", true);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector(
      "#projection-summary-demo-badge",
    );
    expect(badge).not.toBeNull();
    expect(badge.textContent.trim()).toBe("RDL_PROJ_BADGE_DEMO");

    const toggleBtn = fixture.nativeElement.querySelector(
      "#projection-summary-scope-toggle",
    );
    expect(toggleBtn).not.toBeNull();
    expect(toggleBtn.textContent.trim()).toBe("RDL_PROJ_SWITCH_REAL");
    toggleBtn.click();
    expect(modeSpy).toHaveBeenCalledWith("real");

    fixture.componentRef.setInput("isDemo", false);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#projection-summary-demo-badge"),
    ).toBeNull();
    fixture.nativeElement
      .querySelector("#projection-summary-scope-toggle")
      .click();
    expect(modeSpy).toHaveBeenCalledWith("demo");
  });
});
