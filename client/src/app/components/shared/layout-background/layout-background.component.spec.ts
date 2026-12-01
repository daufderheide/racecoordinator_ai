import { ComponentFixture, TestBed } from "@angular/core/testing";

import { LayoutBackgroundComponent } from "./layout-background.component";

describe("LayoutBackgroundComponent", () => {
  let fixture: ComponentFixture<LayoutBackgroundComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LayoutBackgroundComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(LayoutBackgroundComponent);
  });

  it("renders default gradient layer when background is unset", () => {
    fixture.detectChanges();
    const base = fixture.nativeElement.querySelector(
      ".layout-bg-base",
    ) as HTMLElement;
    expect(base.style.backgroundImage).toContain("linear-gradient");
    expect(
      fixture.nativeElement.querySelector(".layout-bg-pattern"),
    ).toBeNull();
  });

  it("renders checkerboard preview only in editor mode when transparent", () => {
    fixture.componentRef.setInput("background", {
      mode: "solid",
      color: "transparent",
      opacity: 0,
    });
    fixture.detectChanges();
    const root = fixture.nativeElement.querySelector(
      ".layout-background-root",
    ) as HTMLElement;
    expect(root.classList.contains("is-transparent-preview")).toBeFalse();

    fixture.componentRef.setInput("showCheckerboardOnTransparent", true);
    fixture.detectChanges();
    expect(root.classList.contains("is-transparent-preview")).toBeTrue();
  });

  it("renders tint, glow, pattern, and vignette overlay layers when configured", () => {
    fixture.componentRef.setInput("background", {
      mode: "image",
      imageUrl: "assets/uploads/bg.png",
      tintColor: "#ef4444",
      tintOpacity: 40,
      blendMode: "multiply",
      effects: {
        pattern: "carbon",
        patternOpacity: 35,
        glowPrimaryColor: "#38bdf8",
        glowIntensity: 50,
        vignetteIntensity: 60,
      },
    });
    fixture.componentRef.setInput("serverUrl", "http://localhost:7070");
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(".layout-bg-tint"),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(".layout-bg-glow"),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(".layout-bg-pattern"),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(".layout-bg-vignette"),
    ).not.toBeNull();
  });
});
