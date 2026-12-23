import { AnchorPoint } from "@app/components/raceday/column_definition";
import { RacedayRuntimeFlowHelper } from "@app/components/raceday/helpers/raceday-runtime-flow.helper";
import { RacedayWindowContextHelper } from "@app/components/raceday/helpers/raceday-window-context.helper";
import { LaneViewMigrationHelper } from "@app/components/raceday/utils/lane-view-migration.helper";
import { mergeDriverAudioOverrides } from "@app/components/shared/driver-audio-config/driver-audio-overrides.helper";
import { isLegacyDriverStationUiName } from "@app/components/ui-editor/ui-editor-crud.helper";
import { CustomUI } from "@app/models/custom-ui";
import { AudioConfig } from "@app/models/driver";
import {
  DEFAULT_CUSTOM_UI_ID,
  DRIVER_STATION_CUSTOM_UI_ID,
} from "@app/models/race-media";
import { LayoutConfig, Settings } from "@app/models/settings";

export class RacedayActiveLayoutHelper {
  static resolveEffectiveCustomUi(host: any): CustomUI | undefined {
    if (host.isUIEditorMode?.() && host.activeCustomUi?.()) {
      return host.activeCustomUi() ?? undefined;
    }
    const isDriverStation = Boolean(
      host.isDriverStationLayout || host.isDriverStation || host.isDriverView,
    );
    const windowRole = host.activeWindowRole || host.windowRole || "";
    const explicitLayoutId =
      host.route?.snapshot?.queryParams?.["layoutId"] || "";
    return RacedayActiveLayoutHelper.resolveCustomUiForLayout(
      host,
      isDriverStation,
      windowRole,
      explicitLayoutId,
    );
  }

  /**
   * Resolves effective driver audio overrides with precedence:
   * driver defaults < race overrides < layout overrides.
   */
  static resolveDriverAudioOverrides(host: any): Record<string, AudioConfig> {
    const race = host.race || host.raceService?.getRace?.();
    const layout = RacedayActiveLayoutHelper.resolveEffectiveCustomUi(host);
    return mergeDriverAudioOverrides(
      race?.driver_audio_overrides ?? race?.driverAudioOverrides,
      layout?.driver_audio_overrides ?? layout?.driverAudioOverrides,
    );
  }

  static isDriverStationLayout(host: any): boolean {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const entityId = host.activeCustomUi()!.entity_id;
      const name = host.activeCustomUi()!.name || "";
      return (
        entityId === DRIVER_STATION_CUSTOM_UI_ID ||
        isLegacyDriverStationUiName(name)
      );
    }
    return host.activeLaneIndex !== undefined;
  }

  static getActiveLane(host: any): any | undefined {
    if (host.activeLaneIndex === undefined) return undefined;
    const track =
      host.track || host.race?.track || host.raceService.getRace()?.track;
    return track?.lanes?.[host.activeLaneIndex];
  }

  /**
   * The lane whose colours the layout shows. The layout editor has no lane of its own, so it
   * previews lane 1, the lane its widgets are labelled with.
   */
  static getColourLane(host: any): any | undefined {
    const lane = host.activeLane;
    if (lane || !host.isUIEditorMode()) return lane;
    const track =
      host.track || host.race?.track || host.raceService?.getRace()?.track;
    return track?.lanes?.[0];
  }

  static getActiveLaneBackgroundColor(host: any): string {
    return (
      RacedayActiveLayoutHelper.getColourLane(host)?.background_color ||
      "#ffffff"
    );
  }

  static getActiveLaneForegroundColor(host: any): string {
    return (
      RacedayActiveLayoutHelper.getColourLane(host)?.foreground_color ||
      "#000000"
    );
  }

  static getSeasonName(host: any): string {
    return (
      (host.race as any)?.season_name ||
      (host.race as any)?.seasonName ||
      host.seasonData?.name ||
      (host.isUIEditorMode() ? "Mock Editor Season" : "")
    );
  }

  static getSeasonStandings(host: any): any[] {
    const standings =
      (host.race as any)?.season_standings ||
      (host.race as any)?.seasonStandings;
    if (standings && standings.length > 0) return standings;
    if (host.loadedSeasonStandings && host.loadedSeasonStandings.length > 0) {
      return host.loadedSeasonStandings;
    }
    return host.isUIEditorMode()
      ? [
          {
            driver_id: "d1",
            driver_name: "Mario",
            net_points: 150,
            gross_points: 175,
            races_run: 5,
            current_race_points: 25,
          },
          {
            driver_id: "d2",
            driver_name: "Luigi",
            net_points: 135,
            gross_points: 150,
            races_run: 5,
            current_race_points: 20,
          },
          {
            driver_id: "d3",
            driver_name: "Bowser",
            net_points: 120,
            gross_points: 140,
            races_run: 5,
            current_race_points: 18,
          },
          {
            driver_id: "d4",
            driver_name: "Peach",
            net_points: 110,
            gross_points: 125,
            races_run: 5,
            current_race_points: 15,
          },
          {
            driver_id: "d5",
            driver_name: "Yoshi",
            net_points: 95,
            gross_points: 105,
            races_run: 4,
            current_race_points: 12,
          },
          {
            driver_id: "d6",
            driver_name: "Donkey Kong",
            net_points: 80,
            gross_points: 90,
            races_run: 4,
            current_race_points: 10,
          },
        ]
      : [];
  }

  static getParsedCustomUiProperty(
    host: any,
    customUI: any,
    propName: string,
    fallbackVal: any,
  ): any {
    if (!customUI) return fallbackVal;
    const jsonStr = customUI[propName] as string;
    if (!jsonStr) return fallbackVal;

    if (!host.parsedThemeLayouts) {
      host.parsedThemeLayouts = new Map<string, any>();
    }
    if (!host.parsedThemeLayouts.has(jsonStr)) {
      try {
        host.parsedThemeLayouts.set(jsonStr, JSON.parse(jsonStr));
      } catch (e) {
        host.parsedThemeLayouts.set(jsonStr, fallbackVal);
      }
    }
    return host.parsedThemeLayouts.get(jsonStr);
  }

  private static resolveEditorLayout(host: any): LayoutConfig | undefined {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      if (ui.layoutJson && ui.layoutJson !== "[]") {
        return RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          ui,
          "layoutJson",
          undefined,
        );
      }
      if (host.isDriverStationLayout) {
        return JSON.parse(
          JSON.stringify(Settings.DEFAULT_DRIVER_STATION_LAYOUT),
        );
      }
      return host.isPracticeLayout
        ? host.editingSettings()?.practiceRacedayLayout ||
            JSON.parse(JSON.stringify(Settings.DEFAULT_PRACTICE_LAYOUT))
        : host.editingSettings()?.racedayLayout ||
            JSON.parse(JSON.stringify(Settings.DEFAULT_LAYOUT));
    }
    if (host.editingSettings()) {
      if (host.isDriverStationLayout || host.isDriverStation) {
        return JSON.parse(
          JSON.stringify(Settings.DEFAULT_DRIVER_STATION_LAYOUT),
        );
      }
      return host.isPracticeLayout
        ? host.editingSettings()!.practiceRacedayLayout
        : host.editingSettings()!.racedayLayout;
    }
    return undefined;
  }

  private static getSettingsReadonly(host: any): Settings {
    if (typeof host?.settingsService?.getSettingsSnapshot === "function") {
      return host.settingsService.getSettingsSnapshot();
    }
    return host?.settingsService?.getSettings?.() || new Settings();
  }

  static clearLayoutMemoization(host: any): void {
    if (host) {
      host._memoizedLayoutInfo = null;
      host.layoutCheckMemo?.invalidate?.();
    }
  }

  /**
   * Returns true when this window targets a dedicated CustomUI layout (windowRole,
   * explicit layoutId, or driver station/view) rather than the default raceday layout.
   */
  static requiresCustomUiBeforeRender(host: any): boolean {
    if (!host || host.isUIEditorMode?.()) {
      return false;
    }
    if (host._explicitRacedayLayout !== undefined) {
      return false;
    }
    const windowRole = host.activeWindowRole || host.windowRole || "";
    const explicitLayoutId =
      host.route?.snapshot?.queryParams?.["layoutId"] || "";
    const isDriverStation = Boolean(
      host.isDriverStationLayout || host.isDriverStation || host.isDriverView,
    );
    return (
      RacedayWindowContextHelper.isWindowRole(windowRole) ||
      Boolean(explicitLayoutId) ||
      isDriverStation
    );
  }

  /**
   * Returns true while a dedicated window is still waiting for CustomUiService
   * to finish its initial fetch so we never flash the main raceday layout first.
   */
  static isWaitingForTargetLayout(host: any): boolean {
    if (!RacedayActiveLayoutHelper.requiresCustomUiBeforeRender(host)) {
      return false;
    }
    const svc = host.customUiService;
    if (!svc || typeof svc.isInitialized !== "function") {
      return false;
    }
    return !svc.isInitialized();
  }

  static getCurrentRacedayLayout(host: any): LayoutConfig | undefined {
    if (host._explicitRacedayLayout !== undefined) {
      return host._explicitRacedayLayout ?? undefined;
    }
    const editorLayout = RacedayActiveLayoutHelper.resolveEditorLayout(host);
    if (editorLayout !== undefined) {
      return editorLayout;
    }
    if (RacedayActiveLayoutHelper.isWaitingForTargetLayout(host)) {
      return {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      } as LayoutConfig;
    }

    const settings = RacedayActiveLayoutHelper.getSettingsReadonly(host);
    const isDriverStation = Boolean(
      host.isDriverStationLayout || host.isDriverStation || host.isDriverView,
    );
    const isPractice = Boolean(host.isPracticeLayout);
    const windowRole = host.activeWindowRole || "";
    const explicitLayoutId =
      host.route?.snapshot?.queryParams?.["layoutId"] || "";
    const activeRace = host.race || host.raceService?.getRace?.();
    const raceLayoutId = activeRace?.layout_id || "";
    const lanesCount = host.track?.lanes?.length || 4;

    const memo = host._memoizedLayoutInfo;
    const customUI = RacedayActiveLayoutHelper.resolveCustomUiForLayout(
      host,
      isDriverStation,
      windowRole,
      explicitLayoutId,
    );
    const customUiId = customUI?.entity_id || "";
    const customUiLayoutJson = customUI?.layoutJson || "";

    if (
      memo &&
      memo.settings === settings &&
      memo.raceLayoutId === raceLayoutId &&
      memo.explicitLayoutId === explicitLayoutId &&
      memo.customUI === customUI &&
      memo.customUiId === customUiId &&
      memo.customUiLayoutJson === customUiLayoutJson &&
      memo.isDriverStation === isDriverStation &&
      memo.isPractice === isPractice &&
      memo.windowRole === windowRole &&
      memo.lanesCount === lanesCount
    ) {
      return memo.layout;
    }
    const finalLayout = RacedayActiveLayoutHelper.computeFinalRacedayLayout(
      host,
      settings,
      customUI,
      isDriverStation,
      isPractice,
      lanesCount,
    );

    host._memoizedLayoutInfo = {
      settings,
      raceLayoutId,
      explicitLayoutId,
      customUI,
      customUiId,
      customUiLayoutJson,
      isDriverStation,
      isPractice,
      windowRole,
      lanesCount,
      layout: finalLayout,
    };
    return finalLayout;
  }

  private static resolveCustomUiForLayout(
    host: any,
    isDriverStation: boolean,
    windowRole?: string,
    explicitLayoutId?: string,
  ): CustomUI | undefined {
    if (explicitLayoutId) {
      const explicitUi = host.customUiService?.getCustomUI?.(explicitLayoutId);
      if (explicitUi) {
        return explicitUi;
      }
    }
    if (isDriverStation) {
      return host.customUiService?.getCustomUI?.(DRIVER_STATION_CUSTOM_UI_ID);
    }
    if (RacedayWindowContextHelper.isWindowRole(windowRole)) {
      const targetLayoutId =
        RacedayWindowContextHelper.resolveWindowLayoutId(windowRole);
      return host.customUiService?.getCustomUI?.(targetLayoutId);
    }
    const race = host.race || host.raceService?.getRace?.();
    const layoutId = race?.layout_id || DEFAULT_CUSTOM_UI_ID;
    return host.customUiService?.getCustomUI?.(layoutId);
  }

  private static computeFinalRacedayLayout(
    host: any,
    settings: any,
    customUI: CustomUI | undefined,
    isDriverStation: boolean,
    isPractice: boolean,
    lanesCount: number,
  ): LayoutConfig | undefined {
    const fallbackLayout = isDriverStation
      ? JSON.parse(JSON.stringify(Settings.DEFAULT_DRIVER_STATION_LAYOUT))
      : isPractice
        ? settings.practiceRacedayLayout ||
          Settings.LEGACY_DEFAULT_PRACTICE_LAYOUT
        : settings.racedayLayout || Settings.LEGACY_DEFAULT_LAYOUT;
    const resolvedLayout = RacedayActiveLayoutHelper.getParsedCustomUiProperty(
      host,
      customUI,
      "layoutJson",
      fallbackLayout,
    );
    if (
      !host.isUIEditorMode?.() &&
      LaneViewMigrationHelper.hasLegacyLaneView(resolvedLayout)
    ) {
      const migration = LaneViewMigrationHelper.convertLegacyLaneViewLayout({
        layout: resolvedLayout,
        columns: host.currentRacedayColumns,
        columnLayouts: host.currentColumnLayouts,
        columnWidths: host.currentColumnWidths,
        columnAnchors: host.currentColumnAnchors,
        totalLanes: lanesCount,
        isPractice,
      });
      if (migration.migrated) {
        LaneViewMigrationHelper.migrateGapWidgets(migration.layout);
        return migration.layout;
      }
    }
    LaneViewMigrationHelper.migrateGapWidgets(resolvedLayout);
    return resolvedLayout;
  }

  static setCurrentRacedayLayout(
    host: any,
    layout: LayoutConfig | undefined,
  ): void {
    host._explicitRacedayLayout = layout;
    host._memoizedLayoutInfo = null;
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      ui.layoutJson = layout ? JSON.stringify(layout) : "";
      if (
        ui.entity_id === "default_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.racedayLayout = layout;
      } else if (
        ui.entity_id === "practice_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.practiceRacedayLayout = layout;
      }
      return;
    }
    const settings =
      host.editingSettings() || host.settingsService.getSettings();
    if (host.isPracticeLayout) settings.practiceRacedayLayout = layout;
    else settings.racedayLayout = layout;
  }

  static getCurrentRacedayColumns(host: any): string[] {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      if (ui.columnsJson) {
        return RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          ui,
          "columnsJson",
          [],
        );
      }
      return host.isPracticeLayout
        ? host.editingSettings()?.practiceRacedayColumns || []
        : host.editingSettings()?.racedayColumns || [];
    }
    if (host.editingSettings()) {
      return host.isPracticeLayout
        ? host.editingSettings()!.practiceRacedayColumns || []
        : host.editingSettings()!.racedayColumns || [];
    }
    const settings = RacedayActiveLayoutHelper.getSettingsReadonly(host);
    const customUI = RacedayActiveLayoutHelper.resolveEffectiveCustomUi(host);
    return host.isPracticeLayout
      ? RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          customUI,
          "columnsJson",
          settings.practiceRacedayColumns || [],
        )
      : RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          customUI,
          "columnsJson",
          settings.racedayColumns || [],
        );
  }

  static setCurrentRacedayColumns(host: any, cols: string[]): void {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      ui.columnsJson = JSON.stringify(cols);
      if (
        ui.entity_id === "default_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.racedayColumns = cols;
      } else if (
        ui.entity_id === "practice_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.practiceRacedayColumns = cols;
      }
      return;
    }
    const settings =
      host.editingSettings() || host.settingsService.getSettings();
    if (host.isPracticeLayout) settings.practiceRacedayColumns = cols;
    else settings.racedayColumns = cols;
  }

  static getCurrentColumnAnchors(host: any): { [key: string]: AnchorPoint } {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      if (ui.columnAnchorsJson) {
        return RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          ui,
          "columnAnchorsJson",
          {},
        );
      }
      return host.isPracticeLayout
        ? host.editingSettings()?.practiceColumnAnchors || {}
        : host.editingSettings()?.columnAnchors || {};
    }
    if (host.editingSettings()) {
      return host.isPracticeLayout
        ? host.editingSettings()!.practiceColumnAnchors || {}
        : host.editingSettings()!.columnAnchors || {};
    }
    const settings = RacedayActiveLayoutHelper.getSettingsReadonly(host);
    const customUI = RacedayActiveLayoutHelper.resolveEffectiveCustomUi(host);
    return host.isPracticeLayout
      ? RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          customUI,
          "columnAnchorsJson",
          settings.practiceColumnAnchors || {},
        )
      : RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          customUI,
          "columnAnchorsJson",
          settings.columnAnchors || {},
        );
  }

  static setCurrentColumnAnchors(
    host: any,
    anchors: { [key: string]: AnchorPoint },
  ): void {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      ui.columnAnchorsJson = JSON.stringify(anchors);
      if (
        ui.entity_id === "default_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.columnAnchors = anchors;
      } else if (
        ui.entity_id === "practice_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.practiceColumnAnchors = anchors;
      }
      return;
    }
    const settings =
      host.editingSettings() || host.settingsService.getSettings();
    if (host.isPracticeLayout) settings.practiceColumnAnchors = anchors;
    else settings.columnAnchors = anchors;
  }

  static getCurrentColumnLayouts(host: any): {
    [columnKey: string]: { [A in AnchorPoint]?: string };
  } {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      if (ui.columnLayoutsJson) {
        return RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          ui,
          "columnLayoutsJson",
          {},
        );
      }
      return host.isPracticeLayout
        ? host.editingSettings()?.practiceColumnLayouts || {}
        : host.editingSettings()?.columnLayouts || {};
    }
    if (host.editingSettings()) {
      return host.isPracticeLayout
        ? host.editingSettings()!.practiceColumnLayouts || {}
        : host.editingSettings()!.columnLayouts || {};
    }
    const settings = RacedayActiveLayoutHelper.getSettingsReadonly(host);
    const customUI = RacedayActiveLayoutHelper.resolveEffectiveCustomUi(host);
    return host.isPracticeLayout
      ? RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          customUI,
          "columnLayoutsJson",
          settings.practiceColumnLayouts || {},
        )
      : RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          customUI,
          "columnLayoutsJson",
          settings.columnLayouts || {},
        );
  }

  static setCurrentColumnLayouts(
    host: any,
    layouts: { [columnKey: string]: { [A in AnchorPoint]?: string } },
  ): void {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      ui.columnLayoutsJson = JSON.stringify(layouts);
      if (
        ui.entity_id === "default_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.columnLayouts = layouts;
      } else if (
        ui.entity_id === "practice_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.practiceColumnLayouts = layouts;
      }
      return;
    }
    const settings =
      host.editingSettings() || host.settingsService.getSettings();
    if (host.isPracticeLayout) settings.practiceColumnLayouts = layouts;
    else settings.columnLayouts = layouts;
  }

  static getCurrentColumnWidths(host: any): { [columnKey: string]: number } {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      if (ui.columnWidthsJson) {
        return RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          ui,
          "columnWidthsJson",
          {},
        );
      }
      return host.isPracticeLayout
        ? host.editingSettings()?.practiceColumnWidths || {}
        : host.editingSettings()?.columnWidths || {};
    }
    if (host.editingSettings()) {
      return host.isPracticeLayout
        ? host.editingSettings()!.practiceColumnWidths || {}
        : host.editingSettings()!.columnWidths || {};
    }
    const settings = RacedayActiveLayoutHelper.getSettingsReadonly(host);
    const customUI = RacedayActiveLayoutHelper.resolveEffectiveCustomUi(host);
    return host.isPracticeLayout
      ? RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          customUI,
          "columnWidthsJson",
          settings.practiceColumnWidths || {},
        )
      : RacedayActiveLayoutHelper.getParsedCustomUiProperty(
          host,
          customUI,
          "columnWidthsJson",
          settings.columnWidths || {},
        );
  }

  static setCurrentColumnWidths(
    host: any,
    widths: { [columnKey: string]: number },
  ): void {
    if (host.isUIEditorMode() && host.activeCustomUi()) {
      const ui = host.activeCustomUi()!;
      ui.columnWidthsJson = JSON.stringify(widths);
      if (
        ui.entity_id === "default_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.columnWidths = widths;
      } else if (
        ui.entity_id === "practice_ui_layout_rc_ai" &&
        host.editingSettings()
      ) {
        host.editingSettings()!.practiceColumnWidths = widths;
      }
      return;
    }
    const settings =
      host.editingSettings() || host.settingsService.getSettings();
    if (host.isPracticeLayout) settings.practiceColumnWidths = widths;
    else settings.columnWidths = widths;
  }

  static updateRacedayLayout(host: any): void {
    if (host.isUIEditorMode()) {
      return;
    }
    RacedayActiveLayoutHelper.clearLayoutMemoization(host);
    RacedayRuntimeFlowHelper.resetBaseline(host);
    if (host.parsedThemeLayouts) {
      host.parsedThemeLayouts.clear();
    } else {
      host.parsedThemeLayouts = new Map<string, any>();
    }
    host.invalidateGridCache();
    const nextLayout = host.currentRacedayLayout;
    if (nextLayout && nextLayout.widgets) {
      host.layout = JSON.parse(JSON.stringify(nextLayout));
      host.lastClonedLayoutRef = nextLayout;
    } else {
      host.layout = host.getDefaultLayout();
      host.lastClonedLayoutRef = null;
    }
    RacedayRuntimeFlowHelper.syncRuntimeFlow(host, false);
    host.updateScale();
    host.loadColumns();
    if (host.heat) {
      host.sortHeatDrivers();
    }
    host.updateAudioRelevance();
    host.cdr.markForCheck();
  }
}
