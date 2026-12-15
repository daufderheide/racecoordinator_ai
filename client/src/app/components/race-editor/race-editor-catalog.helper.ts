import { ChangeDetectorRef } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { Subscription } from "rxjs";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { sortCustomUisForDisplay } from "@app/components/ui-editor/ui-editor-custom-ui.helper";
import { DataService } from "@app/data.service";
import { AssetType, normalizeAssetType } from "@app/models/asset";
import { CustomUI } from "@app/models/custom-ui";
import { DEFAULT_CUSTOM_UI_ID } from "@app/models/race-media";
import { Track } from "@app/models/track";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { TranslationService } from "@app/services/translation.service";
import { deepCopy } from "@app/utils/clone.utils";

import { RaceEditorNormalizationHelper } from "./race-editor-normalization.helper";

export interface RaceCatalogHost {
  tracks: Track[];
  layouts: CustomUI[];
  mediaAssets: any[];
  soundAssets: any[];
  editingRace: any;
  originalRace: any;
  defaultRaceName: string;
  isNavigationApproved: boolean;
  isLoading: boolean;
  driverCount: number;
  isReverting: boolean;
  isSwitchingSelection: boolean;
  undoManager: UndoManager<any>;
  subscriptions: Subscription[];
  route: ActivatedRoute;
  router: Router;
  dataService: DataService;
  translationService: TranslationService;
  navigationService: NavigationService;
  logger: LoggerService;
  cdr: ChangeDetectorRef;
  focusNameInput(): void;
  syncHeatPositionPoints(): void;
  enforceFuelRules(): void;
  syncSelectedCustomRotationAsset(): void;
  syncSequenceTextFromModel(): void;
  hasChanges(): boolean;
  confirmDiscard(): Promise<boolean>;
  startNewRace(): void;
  loadRace(id: string): void;
  saveDriverCount(): void;
  loadDriverCount(): void;
}

export class RaceEditorCatalogHelper {
  static getDefaultLayoutId(layouts: CustomUI[]): string {
    if (!layouts || layouts.length === 0) {
      return DEFAULT_CUSTOM_UI_ID;
    }
    const defaultLayout = layouts.find(
      (l) => l.is_default || l.entity_id === DEFAULT_CUSTOM_UI_ID,
    );
    return (defaultLayout || layouts[0]).entity_id;
  }

  static loadLayouts(host: RaceCatalogHost): void {
    host.dataService.getCustomUIs().subscribe({
      next: (layouts) => {
        host.layouts = sortCustomUisForDisplay(
          layouts || [],
          host.translationService,
        );
        if (
          host.editingRace &&
          !host.editingRace.layout_id &&
          host.layouts.length > 0
        ) {
          host.editingRace.layout_id = this.getDefaultLayoutId(host.layouts);
        }
        host.cdr.detectChanges();
      },
      error: (err) => {
        host.logger.error("Failed to load layouts", err);
      },
    });
  }

  static loadMediaAssets(host: RaceCatalogHost): void {
    host.dataService.listAssets().subscribe({
      next: (assets) => {
        const allAssets = assets || [];
        host.mediaAssets = allAssets.filter((a: any) => {
          const norm = normalizeAssetType(a.type);
          const t = a.type ? String(a.type).toLowerCase() : "";
          return (
            t === "image" ||
            t === "image_set" ||
            norm === AssetType.AUDIO ||
            t === "audio_set" ||
            (a.audioEntries && a.audioEntries.length > 0) ||
            (a.audio_entries && a.audio_entries.length > 0)
          );
        });
        host.soundAssets = host.mediaAssets.filter((a: any) => {
          const norm = normalizeAssetType(a.type);
          const t = a.type ? String(a.type).toLowerCase() : "";
          return (
            norm === AssetType.AUDIO ||
            t === "audio_set" ||
            (a.audioEntries && a.audioEntries.length > 0) ||
            (a.audio_entries && a.audio_entries.length > 0)
          );
        });
        host.cdr.detectChanges();
      },
      error: (err) => {
        host.logger.error("Failed to load assets", err);
      },
    });
  }

  static loadTracks(host: RaceCatalogHost): void {
    host.dataService.getTracks().subscribe({
      next: (tracks) => {
        host.tracks = (tracks || []).map(
          (t) =>
            new Track({
              entity_id: t.entity_id,
              name: t.name,
              num_track_sections: t.num_track_sections || 100,
              lanes: t.lanes || [],
              has_digital_fuel: t.has_digital_fuel ?? false,
              has_per_lane_relays: t.has_per_lane_relays ?? false,
              has_main_relay: t.has_main_relay ?? false,
              arduino_configs: t.arduino_configs,
            }),
        );
        if (
          host.editingRace &&
          host.editingRace.entity_id === "new" &&
          !host.editingRace.track_entity_id &&
          host.tracks.length > 0
        ) {
          host.editingRace.track_entity_id = host.tracks[0].entity_id;
          host.syncHeatPositionPoints();
          host.originalRace = deepCopy(host.editingRace);
          host.undoManager.initialize(host.editingRace);
        } else if (host.editingRace) {
          host.syncHeatPositionPoints();
        }
        host.enforceFuelRules();
        setTimeout(() => host.cdr.detectChanges(), 0);
      },
      error: (error: any) => {
        host.logger.error("Failed to load tracks", error);
      },
    });
  }

  static createNewRace(host: RaceCatalogHost): void {
    host.isNavigationApproved = false;
    host.defaultRaceName = "";
    host.focusNameInput();
    const trackId = host.tracks.length > 0 ? host.tracks[0].entity_id : "";
    const layoutId = this.getDefaultLayoutId(host.layouts);
    host.editingRace = RaceEditorNormalizationHelper.createDefaultRaceTemplate(
      trackId,
      layoutId,
    );
    host.syncHeatPositionPoints();
    host.originalRace = deepCopy(host.editingRace);
    host.undoManager.initialize(host.editingRace);
    host.syncSelectedCustomRotationAsset();
    host.syncSequenceTextFromModel();
    host.isLoading = false;
    setTimeout(() => host.cdr.detectChanges(), 0);
  }

  static initDriverCount(host: RaceCatalogHost): void {
    const driverCountParam =
      host.route.snapshot.queryParamMap.get("driverCount");
    if (driverCountParam) {
      const parsed = parseInt(driverCountParam, 10);
      if (!isNaN(parsed) && parsed > 0) {
        host.driverCount = parsed;
        host.saveDriverCount();
      } else {
        host.loadDriverCount();
      }
    } else {
      host.loadDriverCount();
    }
  }

  static loadDefaultRace(host: RaceCatalogHost): void {
    const lastEdited = host.navigationService.getLastEditedId("race");
    if (lastEdited) {
      host.loadRace(lastEdited);
    } else {
      host.loadRace("");
    }
  }

  static initRouteHandling(host: RaceCatalogHost): void {
    if (host.route.queryParamMap) {
      host.subscriptions.push(
        host.route.queryParamMap.subscribe((paramMap) => {
          this.handleParamMap(host, paramMap);
        }),
      );
    } else {
      const id = host.route.snapshot.queryParamMap.get("id");
      this.routeToRace(host, id);
    }
  }

  private static handleParamMap(host: RaceCatalogHost, paramMap: any): void {
    if (host.isReverting) {
      host.isReverting = false;
      return;
    }
    const isEditorRoute =
      !host.router.url ||
      host.router.url === "/" ||
      host.router.url.startsWith("/race-editor") ||
      host.router.url.includes("mock");
    if (!isEditorRoute) {
      return;
    }
    if (host.isSwitchingSelection) {
      host.isSwitchingSelection = false;
      return;
    }
    const nextId = paramMap.get("id");
    if (nextId && nextId !== "new") {
      host.navigationService.setLastEditedId("race", nextId);
    }
    const currentId = host.editingRace?.entity_id;
    if (
      currentId &&
      nextId !== currentId &&
      host.hasChanges() &&
      !host.isNavigationApproved
    ) {
      this.promptDiscardAndNavigate(host, currentId);
    } else {
      this.routeToRace(host, nextId);
    }
  }

  private static promptDiscardAndNavigate(
    host: RaceCatalogHost,
    currentId: string,
  ): void {
    host.confirmDiscard().then((confirmed) => {
      if (confirmed) {
        const id = host.route.snapshot.queryParamMap.get("id");
        this.routeToRace(host, id);
      } else {
        host.isReverting = true;
        host.router.navigate([], {
          relativeTo: host.route,
          queryParams: {
            id: currentId,
            from: host.route.snapshot.queryParamMap.get("from"),
            returnUrl: host.route.snapshot.queryParamMap.get("returnUrl"),
          },
          queryParamsHandling: "merge",
        });
      }
    });
  }

  private static routeToRace(
    host: RaceCatalogHost,
    id: string | null | undefined,
  ): void {
    if (id === "new") {
      host.startNewRace();
    } else if (id) {
      host.loadRace(id);
    } else {
      this.loadDefaultRace(host);
    }
  }
}
