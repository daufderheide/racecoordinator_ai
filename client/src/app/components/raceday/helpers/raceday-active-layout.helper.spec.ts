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
      themeService: {
        getActiveTheme: () => ({
          entity_id: "theme-1",
          uiId: "custom-ui-1",
        }),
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
      themeService: {
        getActiveTheme: () => ({
          entity_id: "default_classic_rc_ai",
          uiId: "default_ui_layout_rc_ai",
        }),
      },
      customUiService: {
        getCustomUI: (id: string) =>
          id === "driver_station_ui_layout_rc_ai" ? driverStationUi : desktopUi,
      },
    });

    const layout = RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(layout?.widgets?.[0]?.id).toBe("ds-w");
  });

  it("keeps activeTheme and resolves built-in windowRole layout from CustomUiService", () => {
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
      themeService: {
        getActiveTheme: () => ({
          entity_id: "my_custom_theme",
          uiId: "default_ui_layout_rc_ai",
        }),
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
      RacedayActiveLayoutHelper.resolveEffectiveTheme(host)?.entity_id,
    ).toBe("my_custom_theme");

    host.route = { snapshot: { queryParams: { layoutId: "custom_layout_2" } } };
    const explicitLayout =
      RacedayActiveLayoutHelper.getCurrentRacedayLayout(host);
    expect(explicitLayout?.widgets?.[0]?.id).toBe("explicit-w");
  });
});
