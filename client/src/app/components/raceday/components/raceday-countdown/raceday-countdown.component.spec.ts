import { ComponentFixture, TestBed } from "@angular/core/testing";
import { RACE_SLOT_KEYS } from "@app/models/race-media";
import { AbsoluteWidgetNode } from "@app/models/settings";

import { RacedayCountdownComponent } from "./raceday-countdown.component";

describe("RacedayCountdownComponent", () => {
  let component: RacedayCountdownComponent;
  let fixture: ComponentFixture<RacedayCountdownComponent>;

  const defaultWidget: AbsoluteWidgetNode = {
    id: "widget-countdown",
    widgetType: "countdown",
    x: 460,
    y: 390,
    width: 1000,
    height: 250,
    zIndex: 2000,
    scaleMode: "auto",
    customSettings: {
      orientation: "horizontal",
      lampScale: 1.0,
      blurArea: "fullscreen",
      blurAmount: 50,
    },
  };

  const mockParent = {
    showCountdownOverlay: false,
    countdownLamps: [
      { url: "red-on.png", state: "on" },
      { url: "red-on.png", state: "on" },
      { url: "red-dim.png", state: "dim" },
    ],
    layout: { baseWidth: 1920, baseHeight: 1080 },
    resolveAssetUrlBySlot: (slot: string) => `${slot}.png`,
    getAssetUrl: (name: string) => `${name}.png`,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayCountdownComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayCountdownComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("widget", defaultWidget);
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput("isCustomizing", false);
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should be hidden when showCountdownOverlay is false and not customizing", () => {
    expect(component.isVisible).toBeFalse();
    const overlay = fixture.nativeElement.querySelector(".countdown-overlay");
    expect(overlay).toBeNull();
  });

  it("should be visible when showCountdownOverlay is true", () => {
    const activeParent = { ...mockParent, showCountdownOverlay: true };
    fixture.componentRef.setInput("parent", activeParent);
    fixture.detectChanges();

    expect(component.isVisible).toBeTrue();
    const overlay = fixture.nativeElement.querySelector(".countdown-overlay");
    expect(overlay).not.toBeNull();

    const lamps = fixture.nativeElement.querySelectorAll(".start-lamp");
    expect(lamps.length).toBe(3);
    expect(lamps[0].classList.contains("on")).toBeTrue();
    expect(lamps[1].classList.contains("on")).toBeTrue();
    expect(lamps[2].classList.contains("on")).toBeFalse();
  });

  it("should be visible with preview lamps when isCustomizing is true", () => {
    const idleParent = {
      ...mockParent,
      showCountdownOverlay: false,
      countdownLamps: [],
    };
    fixture.componentRef.setInput("parent", idleParent);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    expect(component.isVisible).toBeTrue();
    const overlay = fixture.nativeElement.querySelector(".countdown-overlay");
    expect(overlay).not.toBeNull();

    const lamps = fixture.nativeElement.querySelectorAll(".start-lamp");
    expect(lamps.length).toBe(5);
    // Half red ('on'), half green ('go')
    expect(lamps[0].classList.contains("on")).toBeTrue();
    expect(lamps[1].classList.contains("on")).toBeTrue();
    expect(lamps[2].classList.contains("on")).toBeTrue();
    expect(lamps[3].classList.contains("go")).toBeTrue();
    expect(lamps[4].classList.contains("go")).toBeTrue();
  });

  it("should be visible with preview lamps when isPreview is true and not customizing", () => {
    const idleParent = {
      ...mockParent,
      showCountdownOverlay: false,
      countdownLamps: [],
    };
    fixture.componentRef.setInput("parent", idleParent);
    fixture.componentRef.setInput("isCustomizing", false);
    fixture.componentRef.setInput("isPreview", true);
    fixture.detectChanges();

    expect(component.isVisible).toBeTrue();
    const root = fixture.nativeElement.querySelector(".countdown-widget-root");
    expect(root.classList.contains("active")).toBeTrue();
    expect(root.classList.contains("edit-mode")).toBeFalse();
    const overlay = fixture.nativeElement.querySelector(".countdown-overlay");
    expect(overlay).not.toBeNull();
    const lamps = fixture.nativeElement.querySelectorAll(".start-lamp");
    expect(lamps.length).toBe(5);
  });

  it("should render vertically when orientation is vertical", () => {
    const verticalWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        orientation: "vertical",
      },
    };
    fixture.componentRef.setInput("widget", verticalWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    expect(component.isVertical).toBeTrue();
    const lampsContainer =
      fixture.nativeElement.querySelector(".lamps-container");
    expect(lampsContainer.classList.contains("vertical")).toBeTrue();
  });

  it("should support legacy unmigrated scaleVersion 1 (based on 120px) for backward compatibility", () => {
    // When scaleVersion is missing or 1, scale multiplies 120px
    const legacyWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        lampScale: 1.5,
      },
    };
    fixture.componentRef.setInput("widget", legacyWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    expect(component.scaleVersion).toBe(1);
    expect(component.startLampStyles).toEqual({
      width: "180px",
      height: "180px",
      "max-width": "none",
      "max-height": "none",
    });
  });

  it("should apply lamp scale relative to container fit size when scaleVersion is 2", () => {
    // When lampScale is 1.5 (> 1.0) with scaleVersion 2, it scales 150% of base fit size (155px * 1.5 = 233px)
    const scaledWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        scaleVersion: 2,
        lampScale: 1.5,
      },
    };
    fixture.componentRef.setInput("widget", scaledWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    expect(component.scaleVersion).toBe(2);
    expect(component.startLampStyles).toEqual({
      width: "233px",
      height: "233px",
      "max-width": "none",
      "max-height": "none",
    });

    // When lampScale is 0.5 (<= 1.0), it scales to 50% (155px * 0.5 = 78px) and maintains max-width/height at 100%
    const smallWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        scaleVersion: 2,
        lampScale: 0.5,
      },
    };
    fixture.componentRef.setInput("widget", smallWidget);
    fixture.detectChanges();

    expect(component.startLampStyles).toEqual({
      width: "78px",
      height: "78px",
      "max-width": "100%",
      "max-height": "100%",
    });
  });

  it("should configure fullscreen blur backdrop styles", () => {
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const styles = component.blurBackdropStyles;
    expect(styles["backdrop-filter"]).toBeUndefined();
    expect(styles["background"]).toBe(
      "radial-gradient(circle, rgba(0, 0, 0, 0.40) 0%, rgba(0, 0, 0, 0.80) 100%)",
    );
    expect(styles["left"]).toBe(`${(-460 / 1000) * 100}%`);
    expect(styles["top"]).toBe(`${(-390 / 250) * 100}%`);
    expect(styles["width"]).toBe(`${(1920 / 1000) * 100}%`);
    expect(styles["height"]).toBe(`${(1080 / 250) * 100}%`);
  });

  it("should configure widget-area blur backdrop styles", () => {
    const widgetAreaWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        blurArea: "widget",
      },
    };
    fixture.componentRef.setInput("widget", widgetAreaWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const styles = component.blurBackdropStyles;
    expect(styles["left"]).toBe("0");
    expect(styles["top"]).toBe("0");
    expect(styles["width"]).toBe("100%");
    expect(styles["height"]).toBe("100%");
  });

  it("should configure custom-area blur backdrop styles", () => {
    const customAreaWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        blurArea: "custom",
        blurCustomX: 200,
        blurCustomY: 100,
        blurCustomWidth: 800,
        blurCustomHeight: 400,
      },
    };
    fixture.componentRef.setInput("widget", customAreaWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const styles = component.blurBackdropStyles;
    expect(styles["left"]).toBe(`${((200 - 460) / 1000) * 100}%`);
    expect(styles["top"]).toBe(`${((100 - 390) / 250) * 100}%`);
    expect(styles["width"]).toBe(`${(800 / 1000) * 100}%`);
    expect(styles["height"]).toBe(`${(400 / 250) * 100}%`);
  });

  it("should hide blur backdrop when blurArea is none or blurAmount is 0", () => {
    const noBlurWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        blurArea: "none",
      },
    };
    fixture.componentRef.setInput("widget", noBlurWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    expect(component.blurBackdropStyles).toEqual({ display: "none" });

    const zeroAmountWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        blurAmount: 0,
      },
    };
    fixture.componentRef.setInput("widget", zeroAmountWidget);
    fixture.detectChanges();
    expect(component.blurBackdropStyles).toEqual({ display: "none" });
  });

  it("should apply fully opaque background when blurAmount is 100", () => {
    const opaqueWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        blurAmount: 100,
      },
    };
    fixture.componentRef.setInput("widget", opaqueWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const styles = component.blurBackdropStyles;
    expect(styles["background"]).toBe("rgba(0, 0, 0, 1)");
    expect(styles["backdrop-filter"]).toBeUndefined();
  });

  it("should calculate subtle radial-gradient and omit backdrop-filter for low blur amounts to prevent GPU texture mirroring", () => {
    const lowAmountWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        blurAmount: 13,
      },
    };
    fixture.componentRef.setInput("widget", lowAmountWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const styles = component.blurBackdropStyles;
    expect(styles["backdrop-filter"]).toBeUndefined();
    expect(styles["-webkit-backdrop-filter"]).toBeUndefined();
    expect(styles["background"]).toBe(
      "radial-gradient(circle, rgba(0, 0, 0, 0.10) 0%, rgba(0, 0, 0, 0.21) 100%)",
    );
  });

  it("should calculate dynamic lamp size when lampSizingMode is fit", () => {
    const fitWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      width: 1000,
      height: 250,
      customSettings: {
        ...defaultWidget.customSettings,
        lampSizingMode: "fit",
        previewLampCount: 5,
      },
    };
    fixture.componentRef.setInput("parent", {
      ...mockParent,
      countdownLamps: [],
    });
    fixture.componentRef.setInput("widget", fitWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    expect(component.lampSizingMode).toBe("fit");
    const styles = component.startLampStyles;
    expect(styles["width"]).toBeDefined();
    expect(styles["height"]).toBeDefined();
    expect(parseInt(styles["width"], 10)).toBeGreaterThan(50);
    expect(component.lampsContainerStyles["gap"]).toBeDefined();

    // With 10 lamps, size should scale down proportionally
    const fit10Widget: AbsoluteWidgetNode = {
      ...fitWidget,
      customSettings: {
        ...fitWidget.customSettings,
        previewLampCount: 10,
      },
    };
    fixture.componentRef.setInput("widget", fit10Widget);
    fixture.detectChanges();
    const styles10 = component.startLampStyles;
    expect(parseInt(styles10["width"], 10)).toBeLessThan(
      parseInt(styles["width"], 10),
    );
    expect(component.displayLamps.length).toBe(10);
  });

  it("should calculate dynamic lamp size in vertical orientation when fit", () => {
    const verticalFitWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      width: 250,
      height: 1000,
      customSettings: {
        ...defaultWidget.customSettings,
        orientation: "vertical",
        lampSizingMode: "fit",
        previewLampCount: 5,
      },
    };
    fixture.componentRef.setInput("widget", verticalFitWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const styles = component.startLampStyles;
    expect(styles["width"]).toBeDefined();
    expect(parseInt(styles["width"], 10)).toBeGreaterThan(50);
  });

  it("should default glowEffect to true, glowIntensity to 100, glowRedOverlap to 30, and glowGreenOverlap to 25", () => {
    expect(component.glowEffect).toBeTrue();
    expect(component.glowIntensity).toBe(100);
    expect(component.glowRedOverlap).toBe(30);
    expect(component.glowGreenOverlap).toBe(25);
    expect(component.glowOverlap).toBe(30);
  });

  it("should respect custom glowEffect, glowIntensity, glowRedOverlap, and glowGreenOverlap settings", () => {
    const customGlowWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        glowEffect: false,
        glowIntensity: 60,
        glowRedOverlap: 40,
        glowGreenOverlap: 80,
      },
    };
    fixture.componentRef.setInput("widget", customGlowWidget);
    fixture.detectChanges();

    expect(component.glowEffect).toBeFalse();
    expect(component.glowIntensity).toBe(60);
    expect(component.glowRedOverlap).toBe(40);
    expect(component.glowGreenOverlap).toBe(80);
    expect(component.glowOverlap).toBe(40);
  });

  it("should fallback glowRedOverlap to glowOverlap when glowRedOverlap is omitted", () => {
    const legacyGlowWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        glowOverlap: 35,
      },
    };
    fixture.componentRef.setInput("widget", legacyGlowWidget);
    fixture.detectChanges();

    expect(component.glowRedOverlap).toBe(35);
    expect(component.glowOverlap).toBe(35);
  });

  it("should dynamically scale illuminated lamps based on glowRedOverlap and glowGreenOverlap settings independently", () => {
    const onLamp = { url: "red-on.png", state: "on" };
    const goLamp = { url: "green.png", state: "go" };

    // Default (30% red, 25% green): red is 1.075, green is 1.100
    expect(component.getLampStyles(onLamp)["transform"]).toBe("scale(1.075)");
    expect(component.getLampStyles(goLamp)["transform"]).toBe("scale(1.100)");

    // Independent overlap settings: red = 0, green = 50
    const independentWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        glowEffect: true,
        glowRedOverlap: 0,
        glowGreenOverlap: 50,
      },
    };
    fixture.componentRef.setInput("widget", independentWidget);
    fixture.detectChanges();
    expect(component.getLampStyles(onLamp)["transform"]).toBe("scale(1.000)");
    expect(component.getLampStyles(goLamp)["transform"]).toBe("scale(1.200)");

    // Independent overlap settings: red = 50, green = 0
    const reverseWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        glowEffect: true,
        glowRedOverlap: 50,
        glowGreenOverlap: 0,
      },
    };
    fixture.componentRef.setInput("widget", reverseWidget);
    fixture.detectChanges();
    expect(component.getLampStyles(onLamp)["transform"]).toBe("scale(1.125)");
    expect(component.getLampStyles(goLamp)["transform"]).toBe("scale(1.000)");
  });

  it("should provide consistent gap and glow clearance padding in lampsContainerStyles when glowEffect is true", () => {
    // Custom mode with glow
    const containerStylesCustom = component.lampsContainerStyles;
    expect(containerStylesCustom["gap"]).toBeDefined();
    expect(parseInt(containerStylesCustom["gap"], 10)).toBeGreaterThan(0);
    expect(containerStylesCustom["padding"]).toBe("30px"); // 20px glow radius + 10px

    // Custom mode with lampScale > 1.0 removes container max-width/height clamping
    const scaledCustomWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        lampScale: 1.5,
      },
    };
    fixture.componentRef.setInput("widget", scaledCustomWidget);
    fixture.detectChanges();
    expect(component.lampsContainerStyles["max-width"]).toBe("none");
    expect(component.lampsContainerStyles["max-height"]).toBe("none");

    // Fit mode with glow
    const fitWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        lampSizingMode: "fit",
        glowEffect: true,
        glowIntensity: 100,
      },
    };
    fixture.componentRef.setInput("widget", fitWidget);
    fixture.detectChanges();

    const containerStylesFit = component.lampsContainerStyles;
    expect(containerStylesFit["gap"]).toBeDefined();
    expect(parseInt(containerStylesFit["gap"], 10)).toBeGreaterThan(0);
    expect(containerStylesFit["padding"]).toBeDefined();
    expect(containerStylesFit["max-width"]).toBeUndefined();
  });

  it("should maintain consistent gap and revert to standard padding when glowEffect is false", () => {
    // Custom mode with glowEffect disabled
    const noGlowCustomWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        glowEffect: false,
      },
    };
    fixture.componentRef.setInput("widget", noGlowCustomWidget);
    fixture.detectChanges();
    expect(component.lampsContainerStyles["gap"]).toBeDefined();
    expect(component.lampsContainerStyles["padding"]).toBe("10px");

    // Fit mode with glowEffect disabled
    const noGlowFitWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        lampSizingMode: "fit",
        glowEffect: false,
      },
    };
    fixture.componentRef.setInput("widget", noGlowFitWidget);
    fixture.detectChanges();
    const fitStyles = component.lampsContainerStyles;
    expect(fitStyles["gap"]).toBeDefined();
    expect(parseInt(fitStyles["gap"], 10)).toBeGreaterThan(0);
  });

  it("should apply outer glow filter in getLampStyles for on (red) and go (green) lamps when glowEffect is true", () => {
    const dimLamp = { url: "red-dim.png", state: "dim" };
    const onLamp = { url: "red-on.png", state: "on" };
    const goLamp = { url: "green.png", state: "go" };

    // Unilluminated: unmodified, no filter
    const dimStyles = component.getLampStyles(dimLamp);
    expect(dimStyles["filter"]).toBeUndefined();

    // Red on: contains red drop shadow
    const onStyles = component.getLampStyles(onLamp);
    expect(onStyles["filter"]).toBeDefined();
    expect(onStyles["filter"]).toContain("rgba(255, 30, 30");

    // Green go: contains green drop shadow
    const goStyles = component.getLampStyles(goLamp);
    expect(goStyles["filter"]).toBeDefined();
    expect(goStyles["filter"]).toContain("rgba(0, 255, 70");
  });

  it("should NOT apply outer glow filter in getLampStyles when glowEffect is false", () => {
    const noGlowWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        glowEffect: false,
      },
    };
    fixture.componentRef.setInput("widget", noGlowWidget);
    fixture.detectChanges();

    const onLamp = { url: "red-on.png", state: "on" };
    const goLamp = { url: "green.png", state: "go" };

    expect(component.getLampStyles(onLamp)["filter"]).toBeUndefined();
    expect(component.getLampStyles(goLamp)["filter"]).toBeUndefined();
  });

  it("should render DOM elements with has-glow class when glowEffect is true and without when false", () => {
    const activeParent = {
      ...mockParent,
      showCountdownOverlay: true,
      countdownLamps: [
        { url: "red-on.png", state: "on" },
        { url: "green.png", state: "go" },
        { url: "red-dim.png", state: "dim" },
      ],
    };
    fixture.componentRef.setInput("parent", activeParent);
    fixture.detectChanges();

    const lamps = fixture.nativeElement.querySelectorAll(".start-lamp");
    expect(lamps.length).toBe(3);
    expect(lamps[0].classList.contains("has-glow")).toBeTrue();
    expect(lamps[0].classList.contains("on")).toBeTrue();
    expect(lamps[1].classList.contains("has-glow")).toBeTrue();
    expect(lamps[1].classList.contains("go")).toBeTrue();
    expect(lamps[2].classList.contains("has-glow")).toBeTrue();
    expect(lamps[2].classList.contains("on")).toBeFalse();
    expect(lamps[2].classList.contains("go")).toBeFalse();

    // Disable glowEffect
    const noGlowWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        glowEffect: false,
      },
    };
    fixture.componentRef.setInput("widget", noGlowWidget);
    fixture.detectChanges();

    const noGlowLamps = fixture.nativeElement.querySelectorAll(".start-lamp");
    expect(noGlowLamps[0].classList.contains("has-glow")).toBeFalse();
    expect(noGlowLamps[1].classList.contains("has-glow")).toBeFalse();
    expect(noGlowLamps[2].classList.contains("has-glow")).toBeFalse();
  });

  it("should use bundled default asset paths when parent and race have no matching assets", () => {
    fixture.componentRef.setInput("parent", null);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const lamps = component.displayLamps;
    expect(lamps.length).toBeGreaterThan(0);
    expect(lamps[0].url).toBe("assets/images/defaults/start_red_on.png");
    expect(lamps[lamps.length - 1].url).toBe(
      "assets/images/defaults/start_green.png",
    );
  });

  it("should resolve race custom asset with model.entityId in resolveLampUrl", () => {
    const parentWithProtoAssets = {
      race: {
        slots: {
          [RACE_SLOT_KEYS.LAMP_RED_ON]: "custom-red-proto-id",
          [RACE_SLOT_KEYS.LAMP_GREEN]: "custom-green-proto-id",
        },
      },
      assets: [
        {
          model: { entityId: "custom-red-proto-id" },
          url: "assets/custom-square-red.png",
        },
        {
          model: { entityId: "custom-green-proto-id" },
          url: "assets/custom-square-green.png",
        },
      ],
      getFullUrl: (url: string) => `http://localhost:7070/${url}`,
    };
    fixture.componentRef.setInput("parent", parentWithProtoAssets);
    fixture.componentRef.setInput("isCustomizing", true);

    fixture.detectChanges();
    const lamps = component.displayLamps;
    expect(lamps.length).toBeGreaterThan(0);
    expect(lamps[0].url).toBe(
      "http://localhost:7070/assets/custom-square-red.png",
    );
    expect(lamps[lamps.length - 1].url).toBe(
      "http://localhost:7070/assets/custom-square-green.png",
    );
  });

  it("should apply fade-in class when fadeIn is true (default) and omit it when false", () => {
    const activeParent = { ...mockParent, showCountdownOverlay: true };
    fixture.componentRef.setInput("parent", activeParent);
    fixture.detectChanges();

    expect(component.fadeIn).toBeTrue();
    const overlay = fixture.nativeElement.querySelector(".countdown-overlay");
    const backdrop = fixture.nativeElement.querySelector(
      ".countdown-blur-backdrop",
    );
    expect(overlay.classList.contains("fade-in")).toBeTrue();
    expect(backdrop.classList.contains("fade-in")).toBeTrue();

    const noFadeWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        fadeIn: false,
      },
    };
    fixture.componentRef.setInput("widget", noFadeWidget);
    fixture.detectChanges();

    expect(component.fadeIn).toBeFalse();
    expect(overlay.classList.contains("fade-in")).toBeFalse();
    expect(backdrop.classList.contains("fade-in")).toBeFalse();
  });

  it("should respect maxLamps and fallback to previewLampCount", () => {
    expect(component.maxLamps).toBe(5);

    const customWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        maxLamps: 7,
      },
    };
    fixture.componentRef.setInput("widget", customWidget);
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.componentRef.setInput("parent", null);
    fixture.detectChanges();

    expect(component.maxLamps).toBe(7);
    expect(component.displayLamps.length).toBe(7);

    // Fallback to previewLampCount
    const legacyWidget: AbsoluteWidgetNode = {
      ...defaultWidget,
      customSettings: {
        ...defaultWidget.customSettings,
        previewLampCount: 4,
      },
    };
    fixture.componentRef.setInput("widget", legacyWidget);
    fixture.detectChanges();

    expect(component.maxLamps).toBe(4);
    expect(component.displayLamps.length).toBe(4);
  });

  it("should return memoized style object instances when inputs have not changed", () => {
    const lamp = { url: "red-on.png", state: "on" };
    const styles1 = component.getLampStyles(lamp);
    const styles2 = component.getLampStyles(lamp);
    expect(styles1).toBe(styles2);

    const start1 = component.startLampStyles;
    const start2 = component.startLampStyles;
    expect(start1).toBe(start2);

    const container1 = component.lampsContainerStyles;
    const container2 = component.lampsContainerStyles;
    expect(container1).toBe(container2);

    const blur1 = component.blurBackdropStyles;
    const blur2 = component.blurBackdropStyles;
    expect(blur1).toBe(blur2);
  });

  describe("timed lamp layers (#1367)", () => {
    const live = (extra: any) => {
      fixture.componentRef.setInput("parent", {
        ...mockParent,
        showCountdownOverlay: true,
        ...extra,
      });
      fixture.detectChanges();
    };

    it("shows one red lamp per lamp, each revealed at its own time", () => {
      const at = performance.now();
      live({ redRevealAts: [at - 500, at + 500, at + 1500] });
      expect(component.redRevealAts.length).toBe(3);
      const reds = fixture.nativeElement.querySelectorAll(
        ".red-reveal-layer img.start-lamp.on",
      );
      expect(reds.length).toBe(3);
      expect(reds[0].getAttribute("src")).toBe("lamp.red.on.png");
    });

    it("has no red layer without one time per lamp", () => {
      live({ redRevealAts: [performance.now()] });
      expect(component.redRevealAts).toEqual([]);
      expect(
        fixture.nativeElement.querySelector(".red-reveal-layer"),
      ).toBeNull();
    });

    it("has no timed layers while customizing", () => {
      fixture.componentRef.setInput("isCustomizing", true);
      live({ redRevealAts: [1, 2, 3], goRevealAt: 5 });
      expect(component.redRevealAts).toEqual([]);
      expect(component.goRevealAt).toBe(0);
    });

    it("reuses the red and green lamp lists between checks", () => {
      live({ redRevealAts: [1, 2, 3], goRevealAt: 5 });
      expect(component.redLamps).toBe(component.redLamps);
      expect(component.goLamps).toBe(component.goLamps);
      expect(component.goLamps[0]).toEqual({
        url: "lamp.green.png",
        state: "go",
      });
    });

    it("shows the green layer when Go is scheduled", () => {
      live({ goRevealAt: performance.now() + 1000 });
      const greens = fixture.nativeElement.querySelectorAll(
        ".go-reveal-layer img.start-lamp.go",
      );
      expect(greens.length).toBe(3);
    });
  });
});
