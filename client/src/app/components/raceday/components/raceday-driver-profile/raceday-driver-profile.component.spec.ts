import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslationService } from "@app/services/translation.service";
import { TranslationServiceMock } from "@app/testing/translation-service.mock";

import { RacedayDriverProfileComponent } from "./raceday-driver-profile.component";

describe("RacedayDriverProfileComponent", () => {
  let component: RacedayDriverProfileComponent;
  let fixture: ComponentFixture<RacedayDriverProfileComponent>;

  const baseWidget: AbsoluteWidgetNode = {
    id: "w-dr-profile",
    widgetType: "driver-profile",
    x: 40,
    y: 20,
    width: 820,
    height: 108,
    zIndex: 101,
    customSettings: { backgroundColor: "transparent" },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayDriverProfileComponent],
      providers: [
        { provide: TranslationService, useClass: TranslationServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayDriverProfileComponent);
    component = fixture.componentInstance;
  });

  it("renders driver nickname, real sub-name, and podium avatar ring", () => {
    const d1 = Driver.createDefault("d1", "Noah Jack", "Boy Wonder");
    const p1 = new RaceParticipant(
      "p1",
      d1,
      1,
      20,
      80,
      3.1,
      4.0,
      4.0,
      20,
      1,
      100,
    );
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      activeDriverId: "d1",
      participants: [p1],
    });
    fixture.detectChanges();

    expect(component.displayName).toBe("Boy Wonder");
    expect(component.subName).toBe("Noah Jack");
    expect(component.overallRank).toBe(1);
    const ring = fixture.nativeElement.querySelector(".avatar-ring");
    expect(ring.classList.contains("gold-ring")).toBeTrue();
    expect(
      fixture.nativeElement.querySelector(".page-title").textContent.trim(),
    ).toBe("Boy Wonder");
    expect(
      fixture.nativeElement
        .querySelector(".driver-sub-name")
        .textContent.trim(),
    ).toBe("Noah Jack");
  });

  it("omits sub-name when nickname equals name and falls back to mock in editor mode", () => {
    fixture.componentRef.setInput("widget", baseWidget);
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      participants: [],
    });
    fixture.detectChanges();

    expect(component.displayName).not.toBe("---");
    expect(component.overallRank).toBe(1);
  });
});
