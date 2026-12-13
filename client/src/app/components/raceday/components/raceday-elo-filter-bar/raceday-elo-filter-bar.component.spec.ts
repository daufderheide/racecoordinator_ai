import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayEloFilterBarComponent } from "./raceday-elo-filter-bar.component";

describe("RacedayEloFilterBarComponent", () => {
  let component: RacedayEloFilterBarComponent;
  let fixture: ComponentFixture<RacedayEloFilterBarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayEloFilterBarComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayEloFilterBarComponent);
    component = fixture.componentInstance;
  });

  it("should switch ELO scope and view filter through parent host", () => {
    const parent = {
      eloScope: "driver",
      eloViewFilter: "all",
      setEloScope: jasmine.createSpy("setEloScope"),
      setEloViewFilter: jasmine.createSpy("setEloViewFilter"),
    };
    fixture.componentRef.setInput("parent", parent);
    fixture.detectChanges();

    component.setScope("team");
    expect(parent.setEloScope).toHaveBeenCalledWith("team");

    component.onViewFilterChange("race");
    expect(parent.setEloViewFilter).toHaveBeenCalledWith("race");
  });
});
