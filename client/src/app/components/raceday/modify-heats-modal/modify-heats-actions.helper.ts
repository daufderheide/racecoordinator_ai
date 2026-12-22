import { CdkDragDrop } from "@angular/cdk/drag-drop";
import { ActivatedRoute, Router } from "@angular/router";
import { forkJoin, Subscription } from "rxjs";
import {
  UndoEventType,
  UndoManager,
} from "@app/components/shared/undo-redo-controls/undo-manager";
import { DataService } from "@app/data.service";
import { Driver } from "@app/models/driver";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Team } from "@app/models/team";
import { Track } from "@app/models/track";
import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceService } from "@app/services/race.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { TranslationService } from "@app/services/translation.service";

import { ModifyHeatsService } from "./modify-heats.service";
import { performLaneCheck } from "./modify-heats-lane-check.helper";
import { ModifyHeatsLaneChoiceController } from "./modify-heats-lane-choice.controller";
import {
  areModifyHeatsStatesEqual,
  assignStepNumbers,
  buildDropListConnections,
  cloneHeat,
  filterDatabaseParticipants,
  filterDriverPool,
  HeatCardBounds,
  inferBoundariesFromDrivers,
  isHardValidationError,
  ModifyHeatsState,
} from "./modify-heats-modal.utils";
import {
  applyTeammateChange,
  calculateStepUpPool,
  cloneInitialHeats,
  HeatDragDropController,
  loadAndRegisterDrivers,
  loadAndRegisterTeams,
  removeDriverFromHeatState,
  removeHeatFromState,
} from "./modify-heats-ui.helper";
import {
  executeModifyHeatsSave,
  executeRegenerateHeats,
} from "./modify-heats-validation.helper";

export function createModifyHeatsUndoManager(
  getState: () => ModifyHeatsState,
  applyState: (state: ModifyHeatsState) => void,
): UndoManager<ModifyHeatsState> {
  return new UndoManager<ModifyHeatsState>(
    {
      clonner: (state) => ({
        heats: state.heats.map((h) => cloneHeat(h)),
        participants: [...state.participants],
      }),
      equalizer: areModifyHeatsStatesEqual,
      applier: applyState,
    },
    getState,
  );
}

export function createLaneChoiceController(cfg: {
  getLocalHeats: () => Heat[];
  getRace: () => Race | undefined;
  getTrack: () => Track | undefined;
  getCurrentHeatNumber: () => number;
  isHeatStarted: (h: Heat) => boolean;
  getCustomGroupName: (grpIdx: number) => string;
  translationService: TranslationService;
  raceService: any;
}): ModifyHeatsLaneChoiceController {
  return new ModifyHeatsLaneChoiceController({
    getLocalHeats: cfg.getLocalHeats,
    getRace: cfg.getRace,
    getTrack: cfg.getTrack,
    getCurrentHeatNumber: cfg.getCurrentHeatNumber,
    isHeatStarted: cfg.isHeatStarted,
    getCustomGroupName: cfg.getCustomGroupName,
    getDefaultGroupLabel: (grpIdx) =>
      cfg.translationService.translate("RD_FILTER_GROUP_N", { n: grpIdx + 1 }),
    hasCompletedGroup: (grpIdx) =>
      cfg.raceService.hasCompletedLaneChoiceGroup?.(grpIdx) ?? false,
    getCompletedGroupPicks: (grpIdx) =>
      cfg.raceService.getCompletedLaneChoiceGroupPicks?.(grpIdx),
    recordCompletedGroup: (grpIdx, picks) =>
      cfg.raceService.recordLaneChoiceGroupCompleted?.(grpIdx, picks),
  });
}

export interface AutoSaveConfig {
  localHeats: Heat[];
  localParticipants: RaceParticipant[];
  track: Track;
  isHeatStarted: (h: Heat) => boolean;
  dataService: DataService;
  undoManager: UndoManager<ModifyHeatsState>;
  onSuccess: () => void;
  onFailure: () => void;
  onComplete: () => void;
}

export function executeAutoSave(cfg: AutoSaveConfig): void {
  executeModifyHeatsSave(
    cfg.localHeats,
    cfg.track,
    cfg.isHeatStarted,
    cfg.localParticipants,
    cfg.dataService,
    () => {
      cfg.undoManager.resetTracking({
        heats: cfg.localHeats,
        participants: cfg.localParticipants,
      });
      cfg.onSuccess();
    },
    cfg.onFailure,
    cfg.onComplete,
  );
}

export interface LoadDataCallbacks {
  setAllDrivers: (drivers: Driver[]) => void;
  setAllTeams: (teams: Team[]) => void;
  onLoaded: (savedState: boolean) => void;
  onError: (err: any, savedState: boolean) => void;
}

export function loadModifyHeatsData(
  dataService: DataService,
  savedState: boolean,
  callbacks: LoadDataCallbacks,
): Subscription {
  return forkJoin({
    drivers: dataService.getDrivers(),
    teams: dataService.getTeams(),
  }).subscribe({
    next: (result: any) => {
      callbacks.setAllDrivers(loadAndRegisterDrivers(result.drivers));
      callbacks.setAllTeams(loadAndRegisterTeams(result.teams));
      callbacks.onLoaded(savedState);
    },
    error: (err: any) => {
      callbacks.onError(err, savedState);
    },
  });
}

export function extractParticipantMeta(
  p: RaceParticipant,
  translationService: TranslationService,
): string {
  const isTeam = p.team !== undefined;
  const count = isTeam ? p.team?.driverIds?.length || 0 : 0;
  const rank = p.rankValue ? `#${p.rankValue}` : "";
  const seed = p.seed ? `S${p.seed}` : "";
  const badges = [seed, rank].filter(Boolean).join(" ");
  if (isTeam) {
    return (
      `${count} ${translationService.translate("RD_DRIVERS_COUNT")}` +
      (badges ? ` • ${badges}` : "")
    );
  }
  const nickname = p.driver?.nickname ? `"${p.driver.nickname}"` : "";
  return [nickname, badges].filter(Boolean).join(" • ");
}

export function handleTeammateChange(
  localHeats: Heat[],
  heatIdx: number,
  dhd: DriverHeatData,
  eventOrValue: any,
  allDrivers: Driver[],
): boolean {
  const selectedDriverId =
    typeof eventOrValue === "string"
      ? eventOrValue
      : ((eventOrValue?.target as HTMLSelectElement)?.value ?? eventOrValue);
  return applyTeammateChange(
    localHeats,
    heatIdx,
    dhd,
    selectedDriverId,
    allDrivers,
  );
}

export function handleStepChange(heat: Heat, newStep: number): void {
  heat.step = Math.max(1, Number(newStep) || 1);
}

export function handleToggleStepUpBoundary(
  heat: Heat,
  localHeats: Heat[],
  isStepUpEnabled: boolean,
  stepUp?: number,
): void {
  heat.isStepUpBoundary = !heat.isStepUpBoundary;
  if (isStepUpEnabled) {
    assignStepNumbers(localHeats, stepUp);
  }
}

export function handleGroupChange(heat: Heat, newValue: number): boolean {
  const oldGroup = heat.group;
  const newGroupIndex = newValue - 1;
  if (newGroupIndex === oldGroup) return false;
  heat.group = newGroupIndex;
  return true;
}

export function handleExitConfirm(
  route: ActivatedRoute,
  router: Router,
  closeOutput: { emit: (val: boolean) => void },
  navigationService?: NavigationService,
): void {
  closeOutput.emit(false);
  const returnUrl = route.snapshot.queryParamMap.get("returnUrl") || "/raceday";
  const backUrl =
    navigationService?.getBackUrl?.() ?? navigationService?.getPreviousUrl?.();
  const returnPath = returnUrl.split("?")[0];
  if (
    navigationService?.canGoBack?.() &&
    backUrl &&
    backUrl.split("?")[0] === returnPath
  ) {
    navigationService.goBack();
  } else {
    router.navigateByUrl(returnUrl, { replaceUrl: true });
  }
}

export interface ModifyHeatsStreamConfig {
  raceConnectionService: any;
  undoManager: UndoManager<ModifyHeatsState>;
  laneChoiceUndoManager: UndoManager<any>;
  raceService: any;
  hasSavedState: boolean;
  isRecovering: () => boolean;
  hasUnsavedOrLocalHeats: () => boolean;
  onRaceState: (state: RaceState) => void;
  onCurrentHeat?: (heat: Heat | undefined) => void;
  onUndoRedo: (type: UndoEventType) => void;
  onHeatsInit: () => void;
  onDetectChanges: () => void;
}

export function subscribeToModifyHeatsStreams(
  cfg: ModifyHeatsStreamConfig,
): Subscription[] {
  cfg.raceConnectionService.connect();
  const subs: Subscription[] = [
    cfg.raceConnectionService.raceState$.subscribe((state: RaceState) => {
      cfg.onRaceState(state);
    }),
    cfg.undoManager.stateCommitted$.subscribe((event) => {
      if (
        !cfg.isRecovering() &&
        (event.type === "undo" || event.type === "redo")
      ) {
        cfg.onUndoRedo(event.type);
        cfg.onDetectChanges();
      }
    }),
    cfg.laneChoiceUndoManager.stateCommitted$.subscribe(() => {
      cfg.onDetectChanges();
    }),
    cfg.raceService.heats$.subscribe((heats: Heat[]) => {
      if (
        heats &&
        heats.length > 0 &&
        !cfg.hasSavedState &&
        !cfg.hasUnsavedOrLocalHeats()
      ) {
        cfg.onHeatsInit();
        cfg.onDetectChanges();
      }
    }),
  ];
  if (cfg.raceService?.currentHeat$ && cfg.onCurrentHeat) {
    subs.push(
      cfg.raceService.currentHeat$.subscribe((heat: Heat | undefined) => {
        cfg.onCurrentHeat!(heat);
      }),
    );
  }
  return subs;
}

export function navigateToEditorHelper(
  path: string,
  route: ActivatedRoute,
  router: Router,
  modifyHeatsService: ModifyHeatsService,
  localHeats: Heat[],
  localParticipants: RaceParticipant[],
): void {
  modifyHeatsService.saveState(localHeats, localParticipants);
  const returnUrl =
    route.snapshot.queryParamMap.get("returnUrl") || router.url.split("?")[0];
  router.navigate([path], {
    queryParams: { from: "modify-heats", returnUrl },
  });
}

export function handleHeatMouseMove(
  index: number,
  event: MouseEvent,
  controller: HeatDragDropController,
  localHeats: Heat[],
  lastStartedIdx: number,
  isHeatStarted: (h: Heat) => boolean,
): void {
  if (controller.isDraggingHeat) {
    controller.updateCardHover(
      index,
      event,
      lastStartedIdx,
      localHeats[index],
      isHeatStarted,
    );
  }
}

export function handlePointMouseMove(
  clientX: number,
  clientY: number,
  controller: HeatDragDropController,
  localHeats: Heat[],
  lastStartedIdx: number,
  isHeatStarted: (h: Heat) => boolean,
): void {
  if (controller.isDraggingHeat) {
    controller.updatePointHover(
      clientX,
      clientY,
      localHeats,
      lastStartedIdx,
      isHeatStarted,
    );
  }
}

export function executeLaneCheck(
  localParticipants: RaceParticipant[],
  localHeats: Heat[],
  track: Track | undefined,
  translationService: TranslationService,
  isStepUpEnabled: boolean,
  race: Race | undefined,
): { allEqual: boolean; reports: any[] } {
  return performLaneCheck(
    localParticipants,
    localHeats,
    track || ({ lanes: [] } as any as Track),
    translationService,
    isStepUpEnabled,
    race,
  );
}

export function removeHeatHelper(
  localHeats: Heat[],
  index: number,
  isHeatStarted: (h: Heat) => boolean,
  stepUp: number | undefined,
  isStepUpEnabled: boolean,
): boolean {
  return removeHeatFromState(
    localHeats,
    index,
    isHeatStarted,
    stepUp,
    isStepUpEnabled,
  );
}

export function removeDriverFromHeatHelper(
  localHeats: Heat[],
  heatIdx: number,
  laneIdx: number,
  isHeatStarted: (h: Heat) => boolean,
): boolean {
  return removeDriverFromHeatState(localHeats, heatIdx, laneIdx, isHeatStarted);
}

export function handleHeatDropHelper(
  event: CdkDragDrop<Heat[]>,
  controller: HeatDragDropController,
  localHeats: Heat[],
  lastStartedIdx: number,
  isHeatStarted: (h: Heat) => boolean,
  boundsSupplier: () => HeatCardBounds[],
  isStepUpEnabled: boolean,
  stepUp: number | undefined,
): Heat[] | null {
  const result = controller.handleDrop(
    event,
    localHeats,
    lastStartedIdx,
    isHeatStarted,
    boundsSupplier,
  );
  if (result.reordered) {
    if (isStepUpEnabled) {
      assignStepNumbers(result.newHeats, stepUp);
    }
    return result.newHeats;
  }
  return null;
}

export function syncStepUpBoundaries(
  localHeats: Heat[],
  isStepUpEnabled: boolean,
  stepUp?: number,
): void {
  if (isStepUpEnabled) {
    inferBoundariesFromDrivers(localHeats);
    assignStepNumbers(localHeats, stepUp);
  }
}

export interface ModifyHeatsPoolsResult {
  driverPool: RaceParticipant[];
  stepUpPool: RaceParticipant[];
  databaseDrivers: Driver[];
  databaseTeams: Team[];
  databaseParticipants: (Driver | Team)[];
  dropListIds: string[];
}

export function refreshModifyHeatsPools(
  localHeats: Heat[],
  localParticipants: RaceParticipant[],
  allDrivers: Driver[],
  allTeams: Team[],
  stepUp: number | undefined,
  numLanes: number,
  isStepUpEnabled: boolean,
): ModifyHeatsPoolsResult {
  const dbResult = filterDatabaseParticipants(
    localParticipants,
    allDrivers,
    allTeams,
  );
  return {
    driverPool: filterDriverPool(localParticipants),
    stepUpPool: calculateStepUpPool(
      localHeats,
      stepUp || 0,
      numLanes,
      isStepUpEnabled,
    ),
    databaseDrivers: dbResult.databaseDrivers,
    databaseTeams: dbResult.databaseTeams,
    databaseParticipants: dbResult.databaseParticipants,
    dropListIds: buildDropListConnections(localHeats.length, numLanes),
  };
}

export interface PerformAutoSaveConfig {
  validationError: string | null;
  triggeredBy: UndoEventType;
  isGroupChange: boolean;
  translationService: TranslationService;
  undoManager: UndoManager<ModifyHeatsState>;
  setErrorMessage: (msg: string | undefined) => void;
  setHasUnsavedChanges: (dirty: boolean) => void;
  onLaneCheck: () => void;
  onStartSaving: () => void;
  onFailure: () => void;
  onComplete: () => void;
  localHeats: Heat[];
  localParticipants: RaceParticipant[];
  track: Track;
  isHeatStarted: (h: Heat) => boolean;
  dataService: DataService;
}

export function performAutoSave(cfg: PerformAutoSaveConfig): void {
  if (cfg.validationError) {
    cfg.setErrorMessage(cfg.validationError);
    if (
      cfg.triggeredBy === "push" &&
      !cfg.isGroupChange &&
      isHardValidationError(cfg.validationError, cfg.translationService)
    ) {
      cfg.undoManager.undo();
      cfg.undoManager.clearRedo();
    } else {
      cfg.setHasUnsavedChanges(true);
    }
    return;
  }
  cfg.setErrorMessage(undefined);
  cfg.onLaneCheck();
  cfg.onStartSaving();
  cfg.setHasUnsavedChanges(true);

  executeAutoSave({
    localHeats: cfg.localHeats,
    localParticipants: cfg.localParticipants,
    track: cfg.track,
    isHeatStarted: cfg.isHeatStarted,
    dataService: cfg.dataService,
    undoManager: cfg.undoManager,
    onSuccess: () => cfg.setHasUnsavedChanges(false),
    onFailure: cfg.onFailure,
    onComplete: cfg.onComplete,
  });
}

export interface ApplyLaneChoiceConfig {
  laneChoice: ModifyHeatsLaneChoiceController;
  localHeats: Heat[];
  isStepUpEnabled: boolean;
  stepUp?: number;
  route: ActivatedRoute;
  refreshPools: () => void;
  captureState: () => void;
  autoSave: () => void;
  exitToReturnUrl: () => void;
}

export function executeApplyLaneChoice(cfg: ApplyLaneChoiceConfig): void {
  if (
    !cfg.laneChoice.applyCompleteGroups(
      cfg.localHeats,
      cfg.isStepUpEnabled,
      cfg.stepUp,
    )
  ) {
    return;
  }
  cfg.refreshPools();
  cfg.captureState();
  cfg.autoSave();

  if (
    cfg.laneChoice.isMultiGroupMode() &&
    cfg.laneChoice.hasRemainingUnstartedGroups()
  ) {
    cfg.laneChoice.selectNextIncompleteGroup();
    return;
  }

  const returnUrl = cfg.route.snapshot.queryParamMap.get("returnUrl");
  if (returnUrl) {
    cfg.exitToReturnUrl();
  } else {
    cfg.laneChoice.setViewMode("grid");
  }
}

export interface InitModifyHeatsConfig {
  dataService: DataService;
  modifyHeatsService: ModifyHeatsService;
  raceConnectionService: RaceConnectionService;
  raceService: RaceService;
  undoManager: UndoManager<ModifyHeatsState>;
  laneChoiceUndoManager: UndoManager<any>;
  logger: LoggerService;
  initialHeats: Heat[];
  initialParticipants: RaceParticipant[];
  isStepUpEnabled: () => boolean;
  stepUp?: number;
  setHeatsAndParticipants: (
    heats: Heat[],
    participants: RaceParticipant[],
  ) => void;
  markDirtyFromSavedState: () => void;
  loadCars: () => void;
  setAllDrivers: (drivers: Driver[]) => void;
  setAllTeams: (teams: Team[]) => void;
  refreshAllPools: (updateDb: boolean) => void;
  onLaneCheck: () => void;
  initializeState: () => void;
  finishDataLoad: () => void;
  isRecovering: () => boolean;
  hasUnsavedOrLocalHeats: () => boolean;
  onRaceState: (state: RaceState) => void;
  onCurrentHeat: (heat: any) => void;
  onUndoRedo: (type: UndoEventType) => void;
  onDetectChanges: () => void;
}

export function initModifyHeatsLifecycle(
  cfg: InitModifyHeatsConfig,
): Subscription[] {
  cfg.dataService.openModifyHeats().subscribe({
    error: (err) =>
      cfg.logger.error("Failed to notify server of open modify heats", err),
  });

  const savedState = cfg.modifyHeatsService.restoreState();
  const heats = savedState
    ? savedState.heats
    : cloneInitialHeats(cfg.initialHeats);
  const participants = savedState
    ? savedState.participants
    : [...cfg.initialParticipants];

  syncStepUpBoundaries(heats, cfg.isStepUpEnabled(), cfg.stepUp);
  cfg.setHeatsAndParticipants(heats, participants);

  if (savedState) {
    cfg.undoManager.clearRedo();
    cfg.undoManager.captureState();
    cfg.markDirtyFromSavedState();
  }

  cfg.loadCars();
  loadModifyHeatsData(cfg.dataService, !!savedState, {
    setAllDrivers: cfg.setAllDrivers,
    setAllTeams: cfg.setAllTeams,
    onLoaded: (saved) => {
      if (!saved) {
        cfg.initializeState();
      } else {
        cfg.refreshAllPools(true);
        cfg.onLaneCheck();
      }
      cfg.finishDataLoad();
    },
    onError: (err, saved) => {
      cfg.logger.error("Failed to load database items", err);
      if (!saved) cfg.initializeState();
      cfg.finishDataLoad();
    },
  });

  return subscribeToModifyHeatsStreams({
    raceConnectionService: cfg.raceConnectionService,
    undoManager: cfg.undoManager,
    laneChoiceUndoManager: cfg.laneChoiceUndoManager,
    raceService: cfg.raceService,
    hasSavedState: !!savedState,
    isRecovering: cfg.isRecovering,
    hasUnsavedOrLocalHeats: cfg.hasUnsavedOrLocalHeats,
    onRaceState: cfg.onRaceState,
    onCurrentHeat: cfg.onCurrentHeat,
    onUndoRedo: cfg.onUndoRedo,
    onHeatsInit: cfg.initializeState,
    onDetectChanges: cfg.onDetectChanges,
  });
}

export function runRegenerateWorkflow(cfg: {
  localParticipants: RaceParticipant[];
  dataService: DataService;
  onStartSaving: () => void;
  onSuccess: (heats: Heat[]) => void;
  onError: (msg: string) => void;
  onComplete: () => void;
}): void {
  cfg.onStartSaving();
  executeRegenerateHeats(
    cfg.localParticipants,
    cfg.dataService,
    cfg.onSuccess,
    cfg.onError,
    cfg.onComplete,
  );
}
