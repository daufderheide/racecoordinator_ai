import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { sortCustomUisForDisplay } from "@app/components/ui-editor/ui-editor-custom-ui.helper";
import { deepCopy } from "@app/utils/clone.utils";
import { EditorLifecycleHelper } from "@app/utils/editor-lifecycle.helper";

import { buildRaceEditorContext } from "./race-editor-assistant.helper";
import { RaceEditorHeatHelper } from "./race-editor-heat.helper";
import { RaceEditorScoringHelper } from "./race-editor-scoring.helper";
import { RaceEditorSections } from "./race-editor-ui.helper";

/** Returns the initial expanded-section flags for Race Editor. */
export function createDefaultRaceEditorSections(): RaceEditorSections {
  return {
    general: true,
    practice_format: true,
    start_method: true,
    scoring: true,
    points_scoring: true,
    season_points: true,
    heats: true,
    fuel_analog: true,
    fuel_digital: true,
    team: true,
    groups: true,
    crash_and_learn: true,
    tech_flags: true,
    media_images: true,
    media_audio: true,
  };
}

/** Creates the empty plot-visibility sets for analog and digital fuel graphs. */
export function createInitialHiddenPlots() {
  return {
    analog_usage: new Set<string>(),
    analog_pit: new Set<string>(),
    digital_usage: new Set<string>(),
    digital_pit: new Set<string>(),
  };
}

/** Builds the Race Editor UndoManager configured with deep clone & sequence sync. */
export function createRaceUndoManager(host: any): UndoManager<any> {
  return new UndoManager<any>(
    {
      clonner: (race) => deepCopy(race),
      equalizer: (a, b) => JSON.stringify(a) === JSON.stringify(b),
      applier: (race) => {
        const currentId = host.editingRace?.entity_id;
        host.editingRace = race;
        if (currentId && host.editingRace) {
          host.editingRace.entity_id = currentId;
        }
        host.syncSequenceTextFromModel();
      },
    },
    () => host.editingRace,
  );
}

/** Builds the EditorLifecycleHelper wired to Race Editor validation and autosave. */
export function createRaceLifecycleHelper(host: any): EditorLifecycleHelper {
  return new EditorLifecycleHelper({
    cdr: host.cdr,
    translationService: host.translationService,
    getUnsavedReasons: () => host.getUnsavedReasons(),
    undoManager: host.undoManager,
    hasChanges: () => host.hasChanges(),
    isSaveValid: () =>
      Boolean(
        host.editingRace?.name?.trim() &&
        !host.isNameDuplicate() &&
        !host.isRotationInvalid &&
        !host.isStepUpInvalid,
      ),
    isSaving: () => host.isSaving,
    onAutoSave: () => host.updateRace(true),
    logger: host.logger,
  });
}

/** Runs ngOnInit data loading, connection setup, and subscriptions for Race Editor. */
export function initRaceEditorHost(host: any): void {
  host.updateScale();
  host.loadExpanderState();
  host.assistantService?.registerContext(buildRaceEditorContext(host));
  host.initDriverCount();
  host.initRouteHandling();

  host.loadTracks();
  host.loadLayouts();
  host.loadMediaAssets();
  host.loadRaces();
  host.loadCustomRotationAssets();

  host.connectionMonitor.startMonitoring();
  host.monitorConnection();
  host.raceConnectionService.connect();

  host.subscriptions.push(
    host.undoManager.stateCommitted$.subscribe((event: any) => {
      if (
        event.type === "push" ||
        event.type === "undo" ||
        event.type === "redo"
      ) {
        host.autoSaveRace();
      }
    }),
  );

  host.subscriptions.push(
    host.translationService
      .getTranslationsLoaded()
      .subscribe((loaded: boolean) => {
        if (loaded && host.layouts.length > 0) {
          host.layouts = sortCustomUisForDisplay(
            host.layouts,
            host.translationService,
          );
          host.cdr.markForCheck();
        }
      }),
  );
}

/** Tears down Race Editor connections, subscriptions, and UndoManager on destroy. */
export function destroyRaceEditorHost(host: any): void {
  host.assistantService?.unregisterContext("race-editor");
  RaceEditorHeatHelper.cleanup(host);
  host.raceConnectionService.disconnect();
  host.connectionMonitor.stopMonitoring();
  if (host.connectionSubscription) {
    host.connectionSubscription.unsubscribe();
  }
  host.subscriptions.forEach((s: any) => s.unsubscribe());
  host.undoManager.destroy();
}

/** Validates, synchronizes derived fields, and pushes undo state for Race Editor. */
export function captureRaceEditorState(host: any): void {
  RaceEditorScoringHelper.validateWarmupTimes(host.editingRace);
  RaceEditorScoringHelper.validateHeatConfigurations(host.editingRace);
  host.enforceFuelRules();
  host.syncSelectedCustomRotationAsset();
  host.syncHeatPositionPoints();
  RaceEditorScoringHelper.syncHeatScoringProperties(host.editingRace);
  host.undoManager.captureState();
  if (host.driverCount > 0) {
    host.loadHeats();
  }
}
