import { ComponentFixture, TestBed } from "@angular/core/testing";

import { LastLapIndicatorComponent } from "./last-lap-indicator.component";

describe("LastLapIndicatorComponent", () => {
  let fixture: ComponentFixture<LastLapIndicatorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LastLapIndicatorComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(LastLapIndicatorComponent);
  });

  it("hides the indicator when state is none", () => {
    fixture.componentRef.setInput("state", "none");
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector(
      '[data-testid="last-lap-indicator"]',
    );
    expect(el).toBeNull();
  });

  it("renders a green up arrow when state is better and arrowDirection is up_better", () => {
    fixture.componentRef.setInput("state", "better");
    fixture.componentRef.setInput("arrowDirection", "up_better");
    fixture.componentRef.setInput("size", 24);
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector(
      '[data-testid="last-lap-indicator"]',
    ) as HTMLElement;
    expect(el).toBeTruthy();
    expect(el.classList.contains("is-better")).toBeTrue();
    expect(el.getAttribute("data-status")).toBe("better");
    expect(el.textContent?.trim()).toBe("arrow_upward");
  });

  it("renders a red down arrow when state is worse and arrowDirection is up_better", () => {
    fixture.componentRef.setInput("state", "worse");
    fixture.componentRef.setInput("arrowDirection", "up_better");
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector(
      '[data-testid="last-lap-indicator"]',
    ) as HTMLElement;
    expect(el).toBeTruthy();
    expect(el.classList.contains("is-worse")).toBeTrue();
    expect(el.getAttribute("data-status")).toBe("worse");
    expect(el.textContent?.trim()).toBe("arrow_downward");
  });

  it("inverts arrow icons when arrowDirection is down_better", () => {
    fixture.componentRef.setInput("state", "better");
    fixture.componentRef.setInput("arrowDirection", "down_better");
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector('[data-testid="last-lap-indicator"]')
        ?.textContent?.trim(),
    ).toBe("arrow_downward");

    fixture.componentRef.setInput("state", "worse");
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector('[data-testid="last-lap-indicator"]')
        ?.textContent?.trim(),
    ).toBe("arrow_upward");
  });
});
