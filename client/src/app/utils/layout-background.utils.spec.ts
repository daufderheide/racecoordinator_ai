import {
  buildLayoutGradientCss,
  buildLayoutPatternLayer,
  DEFAULT_RACEDAY_BACKGROUND_GRADIENT,
  DEFAULT_RESULTS_BACKGROUND_IMAGE,
  isCustomLayoutBackground,
  isResultsDefaultBackgroundActive,
  LAYOUT_BACKGROUND_PRESETS,
  resolveLayoutBackgroundAssetUrl,
  resolveLayoutBackgroundStyle,
} from "./layout-background.utils";

describe("layout-background.utils", () => {
  it("resolves default raceday gradient and results default image", () => {
    const raceday = resolveLayoutBackgroundStyle(undefined);
    expect(raceday.isDefaultMode).toBeTrue();
    expect(raceday.isCustom).toBeFalse();
    expect(raceday.baseStyle["background-image"]).toBe(
      DEFAULT_RACEDAY_BACKGROUND_GRADIENT,
    );

    const results = resolveLayoutBackgroundStyle(undefined, {
      purpose: "race-results",
    });
    expect(results.isDefaultMode).toBeTrue();
    expect(results.baseStyle["background-image"]).toBe(
      DEFAULT_RESULTS_BACKGROUND_IMAGE,
    );
    expect(results.baseStyle["background-position"]).toBe("center center");

    const heatResults = resolveLayoutBackgroundStyle(undefined, {
      purpose: "heat-results",
    });
    expect(heatResults.baseStyle["background-position"]).toBe("center top");
  });

  it("identifies custom backgrounds including effects on default mode", () => {
    expect(isCustomLayoutBackground(undefined)).toBeFalse();
    expect(isCustomLayoutBackground({ mode: "default" })).toBeFalse();
    expect(
      isCustomLayoutBackground({ mode: "solid", color: "#000000" }),
    ).toBeTrue();
    expect(
      isCustomLayoutBackground({
        mode: "default",
        effects: { blur: 6 },
      }),
    ).toBeTrue();
    expect(
      isCustomLayoutBackground({
        mode: "default",
        effects: { brightness: 100, contrast: 100, saturation: 100 },
      }),
    ).toBeFalse();
    expect(
      isResultsDefaultBackgroundActive({ mode: "default" }, "race-results"),
    ).toBeTrue();
    expect(
      isResultsDefaultBackgroundActive(
        { mode: "solid", color: "#112233" },
        "race-results",
      ),
    ).toBeFalse();
  });

  it("resolves solid colors with opacity and transparent keyword", () => {
    const transparent = resolveLayoutBackgroundStyle({
      mode: "solid",
      color: "transparent",
      opacity: 50,
    });
    expect(transparent.isTransparent).toBeTrue();
    expect(transparent.hostBackgroundColor).toBe("transparent");
    expect(transparent.baseStyle["background-color"]).toBe("transparent");

    const translucent = resolveLayoutBackgroundStyle({
      mode: "solid",
      color: "#c81e1e",
      opacity: 40,
    });
    expect(translucent.isTransparent).toBeFalse();
    expect(translucent.baseStyle["background-color"]).toBe(
      "rgba(200, 30, 30, 0.4)",
    );
  });

  it("builds linear, radial, and conic gradients with 2 or 3 stops", () => {
    expect(
      buildLayoutGradientCss({
        gradientType: "linear",
        gradientAngle: 120,
        gradientStartColor: "#111111",
        gradientCenterColor: "#222222",
        gradientEndColor: "#333333",
        gradientSpread: 20,
      }),
    ).toBe("linear-gradient(120deg, #111111 30%, #222222 50%, #333333 70%)");

    expect(
      buildLayoutGradientCss({
        gradientType: "radial",
        gradientPosition: "top left",
        gradientStartColor: "#111111",
        gradientEndColor: "#333333",
      }),
    ).toBe("radial-gradient(circle at top left, #111111 0%, #333333 100%)");

    expect(
      buildLayoutGradientCss({
        gradientType: "conic",
        gradientAngle: 45,
        gradientPosition: "center",
        gradientStartColor: "#111111",
        gradientEndColor: "#333333",
      }),
    ).toBe("conic-gradient(from 45deg at center, #111111 0%, #333333 100%)");
  });

  it("resolves image URLs, fit modes, tint overlay, filters, patterns, glows, and vignette", () => {
    expect(
      resolveLayoutBackgroundAssetUrl(
        "assets/uploads/track.png",
        "http://localhost:7070/",
      ),
    ).toBe("http://localhost:7070/assets/uploads/track.png");
    expect(
      resolveLayoutBackgroundAssetUrl(
        "assets/images/race_results_bg.png",
        "http://localhost:7070",
      ),
    ).toBe("/assets/images/race_results_bg.png");

    const resolved = resolveLayoutBackgroundStyle(
      {
        mode: "image",
        imageUrl: "assets/uploads/track.png",
        imageFit: "tile",
        imagePosition: "bottom right",
        imageOpacity: 80,
        tintColor: "#ef4444",
        tintOpacity: 30,
        blendMode: "overlay",
        effects: {
          blur: 10,
          brightness: 80,
          contrast: 110,
          saturation: 125,
          pattern: "carbon",
          patternOpacity: 40,
          patternScale: 100,
          glowPrimaryColor: "#38bdf8",
          glowSecondaryColor: "#a855f7",
          glowIntensity: 50,
          vignetteColor: "#000000",
          vignetteIntensity: 60,
        },
      },
      { serverUrl: "http://localhost:7070" },
    );

    expect(resolved.baseStyle["background-image"]).toContain(
      "http://localhost:7070/assets/uploads/track.png",
    );
    expect(resolved.baseStyle["background-repeat"]).toBe("repeat");
    expect(resolved.baseStyle["background-size"]).toBe("auto");
    expect(resolved.baseStyle["opacity"]).toBe("0.8");
    expect(resolved.baseStyle["filter"]).toBe(
      "blur(10px) brightness(80%) contrast(110%) saturate(125%)",
    );
    expect(resolved.baseStyle["transform"]).toContain("scale(");
    expect(resolved.tintStyle).toEqual({
      "background-color": "rgba(239, 68, 68, 0.3)",
      "mix-blend-mode": "overlay",
    });
    expect(resolved.glowStyle?.["background-image"]).toContain(
      "rgba(56, 189, 248, 0.5)",
    );
    expect(resolved.glowStyle?.["background-image"]).toContain(
      "rgba(168, 85, 247, 0.5)",
    );
    expect(resolved.patternStyle?.["background-size"]).toBe("24px 24px");
    expect(resolved.patternStyle?.["opacity"]).toBe("0.4");
    expect(resolved.vignetteStyle?.["background-image"]).toContain(
      "rgba(0, 0, 0, 0.6)",
    );
  });

  it("supports all pattern presets and curated presets list", () => {
    for (const pattern of [
      "grid",
      "carbon",
      "stripes",
      "checkered",
      "dots",
      "scanlines",
    ] as const) {
      const layer = buildLayoutPatternLayer(pattern, 30, 150);
      expect(layer).not.toBeNull();
      expect(layer!["opacity"]).toBe("0.3");
    }
    expect(buildLayoutPatternLayer("none", 30, 100)).toBeNull();
    expect(LAYOUT_BACKGROUND_PRESETS.length).toBeGreaterThanOrEqual(7);
  });

  it("uses legacy default backgrounds for driver-view and driver-station variants while allowing customization", () => {
    const driverViewDefault = resolveLayoutBackgroundStyle(undefined, {
      defaultVariant: "driver-view",
    });
    expect(driverViewDefault.isDefaultMode).toBeTrue();
    expect(driverViewDefault.isCustom).toBeFalse();
    expect(driverViewDefault.isTransparent).toBeFalse();
    expect(driverViewDefault.hostBackgroundColor).toBe(
      "var(--surface-card, #1e293b)",
    );
    expect(driverViewDefault.baseStyle["background-color"]).toBe(
      "var(--surface-card, #1e293b)",
    );
    expect(driverViewDefault.baseStyle["background-image"]).toBeUndefined();

    const driverStationDefault = resolveLayoutBackgroundStyle(undefined, {
      defaultVariant: "driver-station",
    });
    expect(driverStationDefault.isDefaultMode).toBeTrue();
    expect(driverStationDefault.isCustom).toBeFalse();
    expect(driverStationDefault.isTransparent).toBeTrue();
    expect(driverStationDefault.hostBackgroundColor).toBe("transparent");
    expect(driverStationDefault.baseStyle["background-color"]).toBe(
      "transparent",
    );
    expect(driverStationDefault.baseStyle["background-image"]).toBeUndefined();

    const customizedStation = resolveLayoutBackgroundStyle(
      {
        mode: "solid",
        color: "#0f766e",
        effects: { vignetteIntensity: 40 },
      },
      { defaultVariant: "driver-station" },
    );
    expect(customizedStation.isCustom).toBeTrue();
    expect(customizedStation.baseStyle["background-color"]).toBe("#0f766e");
    expect(customizedStation.vignetteStyle).not.toBeNull();
  });
});
