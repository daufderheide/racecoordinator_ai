import { ComponentFixture, TestBed } from "@angular/core/testing";
import { BehaviorSubject } from "rxjs";
import { TranslationService } from "@app/services/translation.service";

import { RacedaySeasonSummaryHeaderComponent } from "./raceday-season-summary-header.component";

describe("RacedaySeasonSummaryHeaderComponent", () => {
  let component: RacedaySeasonSummaryHeaderComponent;
  let fixture: ComponentFixture<RacedaySeasonSummaryHeaderComponent>;

  beforeEach(async () => {
    const mockTranslationService = {
      translations$: new BehaviorSubject<Record<string, string>>({}),
      translate: (key: string) => key,
    };

    await TestBed.configureTestingModule({
      imports: [RacedaySeasonSummaryHeaderComponent],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedaySeasonSummaryHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should render season name, drops pill, races pill, and demo badge when demo races exist", () => {
    fixture.componentRef.setInput("parent", {
      seasonName: "Sample Season",
      seasonData: {
        name: "Sample Season",
        drops: 2,
        races: [
          { race_id: "r1", race_name: "Race 1", is_demo: false },
          { race_id: "r2", race_name: "Race 2", is_demo: true },
        ],
      },
    });
    fixture.detectChanges();

    const titleEl: HTMLElement =
      fixture.nativeElement.querySelector(".season-title");
    const badgeEl: HTMLElement =
      fixture.nativeElement.querySelector(".demo-badge");
    const pills = fixture.nativeElement.querySelectorAll(".meta-pill");

    expect(titleEl.textContent?.trim()).toBe("Sample Season");
    expect(badgeEl).toBeTruthy();
    expect(badgeEl.textContent?.trim()).toBe("SE_DEMO_RACES_INCLUDED");
    expect(pills.length).toBe(2);
    expect(pills[0].textContent).toContain("SM_DROPS_COUNT:");
    expect(pills[0].textContent).toContain("2");
    expect(pills[1].textContent).toContain("SM_RACES_RUN:");
    expect(pills[1].textContent).toContain("2");
  });

  it("should hide demo badge when no races in the season are demo races", () => {
    fixture.componentRef.setInput("parent", {
      seasonData: {
        name: "Official Season",
        drops: 1,
        races: [{ race_id: "r1", race_name: "Race 1", is_demo: false }],
      },
    });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(".season-title")?.textContent?.trim(),
    ).toBe("Official Season");
    expect(fixture.nativeElement.querySelector(".demo-badge")).toBeNull();
    const pills = fixture.nativeElement.querySelectorAll(".meta-pill");
    expect(pills[0].textContent).toContain("1");
    expect(pills[1].textContent).toContain("1");
  });

  it("should provide sample preview values in UI editor mode when seasonData is absent", () => {
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      seasonData: null,
    });
    fixture.detectChanges();

    expect(component.seasonName).toBe("Sample Season");
    expect(component.hasDemoRaces).toBeTrue();
    expect(component.dropsCount).toBe(2);
    expect(component.racesRunCount).toBe(4);
  });

  it("should render no-active-season fallback outside editor when seasonData is null", () => {
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => false,
      seasonData: null,
      seasonName: "",
    });
    fixture.detectChanges();

    expect(component.seasonName).toBe("SR_NO_ACTIVE_SEASON");
    expect(component.hasDemoRaces).toBeFalse();
    expect(component.dropsCount).toBe(0);
    expect(component.racesRunCount).toBe(0);
  });
});
