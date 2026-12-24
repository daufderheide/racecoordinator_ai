import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { LiveDriverRating } from "@app/services/elo-rankings.service";
import { TranslationService } from "@app/services/translation.service";

import { EloSummaryComponent } from "./elo-summary.component";

describe("EloSummaryComponent", () => {
  let component: EloSummaryComponent;
  let fixture: ComponentFixture<EloSummaryComponent>;

  const row = (
    id: string,
    name: string,
    position: number,
    rating: number,
    provisional = false,
  ) =>
    ({
      kind: "driver",
      id,
      name,
      live_position: position,
      live_rating: rating,
      races: 7,
      wins: 2,
      provisional,
    }) as LiveDriverRating;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EloSummaryComponent, TranslatePipe],
      providers: [
        {
          provide: TranslationService,
          useValue: {
            translate: (key: string) => key,
            getTranslation: (key: string) => key,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EloSummaryComponent);
    component = fixture.componentInstance;
  });

  it("shows a loading text until the rankings arrive", () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain("ELO_LOADING");
  });

  it("shows the empty text without rankings", () => {
    fixture.componentRef.setInput("rankings", []);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain("ELO_EMPTY_STATE");
  });

  it("lists the drivers by position with their rating", () => {
    fixture.componentRef.setInput("rankings", [
      row("2", "Bob", 2, 1540.4),
      row("1", "Ann", 1, 1612.6, true),
    ]);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll("tbody tr");
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain("Ann");
    expect(rows[0].textContent).toContain("1,613");
    expect(rows[0].textContent).toContain("ELO_BADGE_PROVISIONAL");
    expect(rows[1].textContent).toContain("Bob");
    expect(rows[1].textContent).not.toContain("ELO_BADGE_PROVISIONAL");
  });

  it("keeps the Driver column header styling consistent with other columns in compact mode", () => {
    fixture.componentRef.setInput("compact", true);
    fixture.componentRef.setInput("rankings", [row("1", "Ann", 1, 1612.6)]);
    fixture.detectChanges();

    const headers = Array.from(
      fixture.nativeElement.querySelectorAll(".standings-table th"),
    ) as HTMLElement[];
    expect(headers.length).toBe(5);
    const rankStyle = window.getComputedStyle(headers[0]);
    const driverStyle = window.getComputedStyle(headers[1]);
    const ratingStyle = window.getComputedStyle(headers[2]);
    expect(driverStyle.fontSize).toBe(rankStyle.fontSize);
    expect(driverStyle.fontWeight).toBe(rankStyle.fontWeight);
    expect(driverStyle.fontSize).toBe(ratingStyle.fontSize);
  });

  it("asks to open ELO Explorer", () => {
    const spy = jasmine.createSpy("explore");
    component.explore.subscribe(spy);
    fixture.componentRef.setInput("rankings", []);
    fixture.detectChanges();
    fixture.nativeElement.querySelector("#elo-summary-explore-btn").click();
    expect(spy).toHaveBeenCalled();
  });
});
