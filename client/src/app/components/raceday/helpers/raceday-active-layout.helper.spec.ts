import { CustomUI } from "@app/models/custom-ui";
import { Settings } from "@app/models/settings";

import { RacedayActiveLayoutHelper } from "./raceday-active-layout.helper";

describe("RacedayActiveLayoutHelper", () => {
  function createHost(overrides: any = {}) {
    const settings = new Settings();
    settings.racedayLayout = {
      baseWidth: 1920,
      baseHeight: 1080,
      widgets: [
        {
          id: "fallback-w",
          widgetType: "timer",
          x: 0,
          y: 0,
          width: 100,
          height: 50,
          zIndex: 1,
        },
      ],
    };

    const host: any = {
      isUIEditorMode: () => false,
      activeCustomUi: () => null,
      editingSettings: () => undefined,
      settingsService: {
        getSettingsSnapshot: () => settings,
        getSettings: () => settings,
      },
      race: {
        layout_id: "custom-ui-1",
      },
      customUiService: {
        getCustomUI: () => undefined,
      },
      track: { lanes: [{}, {}, {}, {}] },
      isDriverStationLayout: false,
      isDriverStation: false,
      isPracticeLayout: false,
      parsedThemeLayouts: new Map<string, any>(),
      invalidateGridCache: jasmine.createSpy("invalidateGridCache"),
      getDefaultLayout: jasmine
        .createSpy("getDefaultLayout")
        .and.returnValue({ widgets: [] }),
      updateScale: jasmine.createSpy("updateScale"),
      loadColumns: jasmine.createSpy("loadColumns"),
      sortHeatDrivers: jasmine.createSpy("sortHeatDrivers"),
      updateAudioRelevance: jasmine.createSpy("updateAudioRelevance"),
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
      get currentRacedayLayout() {
        return RacedayActiveLayoutHelper.getCurrentRacedayLayout(this);
      },
      ...overrides,
    };
    return host;
  }

  describe("lane colours", () => {
    const lanes = [
      { background_color: "#ff0000", foreground_color: "#ffffff" },
      { background_color: "#0000ff", foreground_color: "#ffff00" },
    ];

    it("previews lane 1's colours in the layout editor", () => {
      const host = createHost({
        isUIEditorMode: () => true,
        activeLane: undefined,
        track: { lanes },
      });
      expect(RacedayActiveLayoutHelper.getActiveLaneBackgroundColor(host)).toBe(
        "#ff0000",
      );
      expect(RacedayActiveLayoutHelper.getActiveLaneForegroundColor(host)).toBe(
        "#ffffff",
      );
    });

    it("uses the driver station's own lane outside the editor", () => {
      const host = createHost({ activeLane: lanes[1], track: { lanes } });
      expect(RacedayActiveLayoutHelper.getActiveLaneBackgroundColor(host)).toBe(
        "#0000ff",
      );
      expect(RacedayActiveLayoutHelper.getActiveLaneForegroundColor(host)).toBe(
        "#ffff00",
      );
    });

    it("falls back to white and black without a lane", () => {
      const host = createHost({ activeLane: undefined, track: { lanes: [] } });
      expect(RacedayActiveLayoutHelper.getColourLane(host)).toBeUndefined();
      expect(RacedayActiveLayoutHelper.getActiveLaneBackgroundColor(host)).toBe(
        "#ffffff",
      );
      expect(RacedayActiveLayoutHelper.getActiveLaneForegroundColor(host)).toBe(
        "#000000",
      );
      host.isUIEditorMode = () => true;
      expect(RacedayActiveLayoutHelper.getActiveLaneBackgroundColor(host)).toBe(
        "#ffffff",
      );
    });
  });

  it("invalidates memoized fallback layout when CustomUiService finishes loading CustomUI", () => {
    let loadedUi: CustomUI | undefined = undefined;
    const host = createHost({
      customUiService: {
        getCustomUI: (id: string) =>
          id === "custom-ui-1" ? loadedUi : undefined,
      },
    });

    // Initial lookup before CustomUiService finishes fetching /api/custom-ui
    const initialLayout =
      RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(initialLayout?.widgets?.[0]?.id).toBe("fallback-w");

    // Simulate CustomUiService completing async fetch and emitting customUIs$
    loadedUi = {
      entity_id: "custom-ui-1",
      name: "Custom UI",
      is_default: false,
      layoutJson: JSON.stringify({
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "custom-w",
            widgetType: "leaderboard",
            x: 10,
            y: 20,
            width: 300,
            height: 200,
          },
        ],
      }),
    };

    RacedayActiveLayoutHelper.updateRacedayLayout(host);

    expect(host.layout?.widgets?.[0]?.id).toBe("custom-w");
    expect(host.lastClonedLayoutRef?.widgets?.[0]?.id).toBe("custom-w");
    expect(host.updateScale).toHaveBeenCalled();
    expect(host.loadColumns).toHaveBeenCalled();
    expect(host.cdr.markForCheck).toHaveBeenCalled();
  });

  it("detects CustomUI layoutJson updates even if updateRacedayLayout was not called first", () => {
    const ui: CustomUI = {
      entity_id: "custom-ui-1",
      name: "Custom UI",
      is_default: false,
      layoutJson: JSON.stringify({
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "v1-w",
            widgetType: "timer",
            x: 0,
            y: 0,
            width: 100,
            height: 50,
          },
        ],
      }),
    };
    const host = createHost({
      customUiService: {
        getCustomUI: () => ui,
      },
    });

    const first = RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(first?.widgets?.[0]?.id).toBe("v1-w");

    // Mutate layoutJson on the same CustomUI instance
    ui.layoutJson = JSON.stringify({
      baseWidth: 1920,
      baseHeight: 1080,
      widgets: [
        { id: "v2-w", widgetType: "flag", x: 0, y: 0, width: 100, height: 50 },
      ],
    });

    const second = RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(second?.widgets?.[0]?.id).toBe("v2-w");
  });

  it("uses driver_station_ui_layout_rc_ai for driver station when active theme uses a desktop UI layout", () => {
    const desktopUi: CustomUI = {
      entity_id: "default_ui_layout_rc_ai",
      name: "RC AI",
      is_default: true,
      layoutJson: JSON.stringify({
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "desktop-w",
            widgetType: "leaderboard",
            x: 0,
            y: 0,
            width: 500,
            height: 300,
          },
        ],
      }),
    };
    const driverStationUi: CustomUI = {
      entity_id: "driver_station_ui_layout_rc_ai",
      name: "Driver Station",
      is_default: true,
      layoutJson: JSON.stringify({
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "ds-w",
            widgetType: "timer",
            x: 0,
            y: 0,
            width: 200,
            height: 100,
          },
        ],
      }),
    };
    const host = createHost({
      isDriverStation: true,
      race: {
        layout_id: "default_ui_layout_rc_ai",
      },
      customUiService: {
        getCustomUI: (id: string) =>
          id === "driver_station_ui_layout_rc_ai" ? driverStationUi : desktopUi,
      },
    });

    const layout = RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(layout?.widgets?.[0]?.id).toBe("ds-w");
  });

  it("resolves built-in windowRole layout and explicit layoutId from CustomUiService", () => {
    const heatUi: CustomUI = {
      entity_id: "heat_results_ui_layout_rc_ai",
      name: "Heat Results",
      is_default: true,
      layoutJson: JSON.stringify({
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "hr-w",
            widgetType: "leaderboard",
            x: 0,
            y: 0,
            width: 500,
            height: 300,
          },
        ],
      }),
    };
    const explicitUi: CustomUI = {
      entity_id: "custom_layout_2",
      name: "Custom Pit Board",
      is_default: false,
      layoutJson: JSON.stringify({
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "explicit-w",
            widgetType: "flag",
            x: 0,
            y: 0,
            width: 200,
            height: 200,
          },
        ],
      }),
    };
    const host = createHost({
      activeWindowRole: "heat-results",
      race: {
        layout_id: "default_ui_layout_rc_ai",
      },
      customUiService: {
        getCustomUI: (id: string) =>
          id === "heat_results_ui_layout_rc_ai"
            ? heatUi
            : id === "custom_layout_2"
              ? explicitUi
              : undefined,
      },
    });

    const roleLayout = RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(roleLayout?.widgets?.[0]?.id).toBe("hr-w");
    expect(
      RacedayActiveLayoutHelper.resolveEffectiveCustomUi(host)?.entity_id,
    ).toBe("heat_results_ui_layout_rc_ai");

    host.route = { snapshot: { queryParams: { layoutId: "custom_layout_2" } } };
    const explicitLayout =
      RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(explicitLayout?.widgets?.[0]?.id).toBe("explicit-w");
  });

  it("merges race and layout driver audio overrides with layout winning per key", () => {
    const host = createHost({
      race: {
        layout_id: "default_ui_layout_rc_ai",
        driver_audio_overrides: {
          lapAudio: { type: "tts", url: "", text: "Race lap" },
          bestLapAudio: { type: "preset", url: "race_best.wav", text: "" },
        },
      },
      customUiService: {
        getCustomUI: () => ({
          entity_id: "default_ui_layout_rc_ai",
          name: "Default",
          is_default: true,
          driver_audio_overrides: {
            bestLapAudio: { type: "tts", url: "", text: "Layout best" },
          },
        }),
      },
    });

    const merged = RacedayActiveLayoutHelper.resolveDriverAudioOverrides(host);
    expect(merged).toEqual({
      lapAudio: { type: "tts", url: "", text: "Race lap" },
      bestLapAudio: { type: "tts", url: "", text: "Layout best" },
    });
  });

  it("does not fall back to racedayLayout while CustomUiService is still initializing for a windowRole or layoutId", () => {
    let initialized = false;
    let eloUi: CustomUI | undefined = undefined;
    const host = createHost({
      activeWindowRole: "elo-rankings",
      customUiService: {
        isInitialized: () => initialized,
        getCustomUI: (id: string) =>
          id === "elo_rankings_ui_layout_rc_ai" ? eloUi : undefined,
      },
    });

    expect(RacedayActiveLayoutHelper.isWaitingForTargetLayout(host)).toBeTrue();
    const pendingLayout =
      RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(pendingLayout?.widgets).toEqual([]);

    // Also applies when an explicit layoutId query param is present
    const explicitHost = createHost({
      route: { snapshot: { queryParams: { layoutId: "custom_layout_2" } } },
      customUiService: {
        isInitialized: () => false,
        getCustomUI: () => undefined,
      },
    });
    expect(
      RacedayActiveLayoutHelper.isWaitingForTargetLayout(explicitHost),
    ).toBeTrue();
    expect(
      RacedayActiveLayoutHelper.getCurrentRacedayLayout(explicitHost)?.widgets,
    ).toEqual([]);

    // Main raceday window without windowRole/layoutId/driverStation is not blocked
    const mainHost = createHost({
      customUiService: {
        isInitialized: () => false,
        getCustomUI: () => undefined,
      },
    });
    expect(
      RacedayActiveLayoutHelper.isWaitingForTargetLayout(mainHost),
    ).toBeFalse();
    expect(
      RacedayActiveLayoutHelper.getCurrentRacedayLayout(mainHost)?.widgets?.[0]
        ?.id,
    ).toBe("fallback-w");

    // Once CustomUiService finishes initializing, the target layout resolves cleanly
    initialized = true;
    eloUi = {
      entity_id: "elo_rankings_ui_layout_rc_ai",
      name: "ELO Rankings",
      is_default: true,
      layoutJson: JSON.stringify({
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "elo-w",
            widgetType: "elo-table",
            x: 0,
            y: 0,
            width: 800,
            height: 600,
          },
        ],
      }),
    };
    RacedayActiveLayoutHelper.updateRacedayLayout(host);
    expect(
      RacedayActiveLayoutHelper.isWaitingForTargetLayout(host),
    ).toBeFalse();
    expect(host.layout?.widgets?.[0]?.id).toBe("elo-w");
  });
});
