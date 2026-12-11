import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayHeatSelectorComponent } from "./raceday-heat-selector.component";

describe("RacedayHeatSelectorComponent", () => {
  let component: RacedayHeatSelectorComponent;
  let fixture: ComponentFixture<RacedayHeatSelectorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayHeatSelectorComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayHeatSelectorComponent);
    component = fixture.componentInstance;
  });

  it("should step between heats and notify parent", () => {
    const parent = {
      heats: [{ heatNumber: 1 }, { heatNumber: 2 }, { heatNumber: 3 }],
      selectedHeatIndex: 1,
      setSelectedHeatIndex: jasmine.createSpy("setSelectedHeatIndex"),
    };
    fixture.componentRef.setInput("parent", parent);
    fixture.detectChanges();

    expect(component.selectedIndex).toBe(1);
    component.stepHeat(1);
    expect(parent.setSelectedHeatIndex).toHaveBeenCalledWith(2);
    component.stepHeat(-1);
    expect(parent.setSelectedHeatIndex).toHaveBeenCalledWith(0);
  });
});
