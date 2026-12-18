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

  it("defers revealing opaque image backing while preload class is active until image decodes", () => {
    const classList = document.documentElement.classList;
    const originalImage = window.Image;
    let capturedImg: any;
    class FakeImage {
      complete = false;
      naturalWidth = 0;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      decode = jasmine.createSpy("decode").and.returnValue(Promise.resolve());
      private _src = "";
      set src(value: string) {
        this._src = value;
      }
      get src(): string {
        return this._src;
      }
      constructor() {
        capturedImg = this;
      }
    }

    try {
      LayoutBackgroundComponent.clearDecodedCache();
      classList.add("rc-results-preload");
      (window as any).Image = FakeImage;

      fixture.componentRef.setInput("background", {
        mode: "image",
        imageUrl: "/assets/images/race_results_bg.png",
        color: "#06090e",
      });
      fixture.detectChanges();

      const root = fixture.nativeElement.querySelector(
        ".layout-background-root",
      ) as HTMLElement;
      expect(root.classList.contains("is-image-pending")).toBeTrue();

      capturedImg.decode.and.callFake(() => ({
        then: (cb: () => void) => cb(),
      }));
      capturedImg.onload?.();
      fixture.detectChanges();

      expect(root.classList.contains("is-image-pending")).toBeFalse();
    } finally {
      classList.remove("rc-results-preload");
      (window as any).Image = originalImage;
      LayoutBackgroundComponent.clearDecodedCache();
    }
  });
});
