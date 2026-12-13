import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayStatusBannerComponent } from "./raceday-status-banner.component";

describe("RacedayStatusBannerComponent", () => {
  let component: RacedayStatusBannerComponent;
  let fixture: ComponentFixture<RacedayStatusBannerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayStatusBannerComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayStatusBannerComponent);
    component = fixture.componentInstance;
  });

  it("should show pastRaceReview banner only when reviewing past race or in editor mode", () => {
    const router = jasmine.createSpyObj("Router", ["navigate"]);
    fixture.componentRef.setInput("parent", {
      isReviewingPastRace: false,
      isUIEditorMode: () => false,
      router,
    });
    fixture.detectChanges();
    expect(component.isVisible).toBeFalse();

    fixture.componentRef.setInput("parent", {
      isReviewingPastRace: true,
      isUIEditorMode: () => false,
      router,
    });
    fixture.detectChanges();
    expect(component.isVisible).toBeTrue();

    component.onReturnLive();
    expect(router.navigate).toHaveBeenCalledWith(["/race-results"]);
  });
});
