import {
  ChangeDetectorRef,
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { Subscription } from "rxjs";
import { AddLapSectionsDialogComponent } from "@app/components/raceday/components/add-lap-sections-dialog/add-lap-sections-dialog.component";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { BrowserNavigationComponent } from "@app/components/shared/browser-navigation/browser-navigation.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import {
  GhostTrajectoryDialogComponent,
  TrajectoryReferenceOption,
} from "@app/components/shared/ghost-trajectory-dialog/ghost-trajectory-dialog.component";
import { TrajectoryReferenceHelper } from "@app/components/shared/ghost-trajectory-dialog/trajectory-reference.helper";
import {
  HeatDriverExpanderComponent,
  HeatExpanderData,
  HeatStandingsRow,
} from "@app/components/shared/heat-driver-expander/heat-driver-expander.component";
import {
  PdfExportDialogComponent,
  PdfExportOptions,
} from "@app/components/shared/pdf-export-dialog/pdf-export-dialog.component";
import {
  DriverLine,
  TwinGraphsComponent,
} from "@app/components/shared/twin-graphs/twin-graphs.component";
import { DataService } from "@app/data.service";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { isAtLeast, Role } from "@app/models/role";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceState } from "@app/proto/antigravity";
import { Heat } from "@app/race/heat";
import { AuthService } from "@app/services/auth.service";
import { PrintService } from "@app/services/print.service";
import { RaceService } from "@app/services/race.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { RaceFlagService } from "@app/services/race-flag.service";
import { RaceTimeService } from "@app/services/race-time.service";
import { SettingsService } from "@app/services/settings.service";
import {
  paceBaselineKey,
  TechFlagPaceService,
} from "@app/services/tech-flag-pace.service";
import { TranslationService } from "@app/services/translation.service";
import {
  TechFlag,
  TechFlagMemo,
  techFlagsOf,
  techFlagsShown,
} from "@app/utils/tech-flags.utils";
import { ViewerRaceEndedHandler } from "@app/utils/viewer-race-ended-handler";

import { HeatResultsLayoutComponent } from "./heat-results-layout.component";

@Component({
  standalone: true,
  selector: "app-default-heat-results",
  templateUrl: "./default-heat-results.component.html",
  styleUrls: ["./default-heat-results.component.css"],
  imports: [
    FormsModule,
    TranslatePipe,
    LocalDatePipe,
    AcknowledgementModalComponent,
    HeatDriverExpanderComponent,
    TwinGraphsComponent,
    PdfExportDialogComponent,
    BrowserNavigationComponent,
    GhostTrajectoryDialogComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    AddLapSectionsDialogComponent,
    HeatResultsLayoutComponent,
  ],
})
export class DefaultHeatResultsComponent implements OnInit, OnDestroy {
  private dataService = inject(DataService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private settingsService = inject(SettingsService);
  protected viewerRaceEndedHandler!: ViewerRaceEndedHandler;

  showPdfExportDialog = false;
  defaultIncludeBackground = true;
  showAddLapSectionsDialog = false;
  selectedHeatIndex = 0;

  get canEdit(): boolean {
    return isAtLeast(this.authService.currentRole, Role.DIRECTOR);
  }

  get heats(): Heat[] {
    return this.raceService.getHeats() || [];
  }

  get isReviewingPastRace(): boolean {
    return Boolean((this.race as any)?.historyRecordId);
  }

  get isRaceOver(): boolean {
    if (this.raceHasEnded) {
      return true;
    }
    const rs = this.raceTimeService?.raceState;
    if (rs === RaceState.RACE_OVER) {
      return true;
    }
    const raceAny = this.race as any;
    return (
      raceAny?.raceState === RaceState.RACE_OVER ||
      raceAny?.state === RaceState.RACE_OVER
    );
  }

  get selectableHeats(): Heat[] {
    const allHeats = this.heats;
    if (this.isReviewingPastRace || this.isRaceOver) {
      return allHeats;
    }
    const currHeat = this.raceService.getCurrentHeat();
    if (!currHeat) {
      return allHeats;
    }
    const currIndex = allHeats.findIndex(
      (h) =>
        h.heatNumber === currHeat.heatNumber ||
        h.objectId === currHeat.objectId,
    );
    if (currIndex >= 0) {
      return allHeats.slice(0, currIndex + 1);
    }
    const filtered = allHeats.filter(
      (h) => h.heatNumber <= currHeat.heatNumber,
    );
    return filtered.length > 0 ? filtered : allHeats;
  }

  get currentSelectableHeat(): Heat | undefined {
    return this.selectableHeats.find((heat) => this.isCurrentHeat(heat));
  }

  isCurrentHeat(h: Heat): boolean {
    if (this.isReviewingPastRace || this.isRaceOver) {
      return false;
    }
    const currHeat = this.raceService.getCurrentHeat();
    if (!currHeat) {
      return false;
    }
    return (
      h.heatNumber === currHeat.heatNumber || h.objectId === currHeat.objectId
    );
  }

  getHeatIndex(h: Heat): number {
    return this.heats.indexOf(h);
  }

  exitReview(): void {
    sessionStorage.setItem("skipIntro", "true");
    this.router.navigate(["/"]);
  }

  navigateToRaceResults(): void {
    this.router.navigate(["/race-results"]);
  }

  onHeatSelected(index: number): void {
    this.selectedHeatIndex = index;
    if (this.heats && this.heats[index]) {
      this.heat = this.heats[index];
      this.updateGraph();
      this.calculateHeatStandings();
      this.cdr.markForCheck();
    }
  }

  openAddLapSections(): void {
    this.showAddLapSectionsDialog = true;
    this.cdr.markForCheck();
  }

  onAddLapSectionsConfirm(event: any): void {
    if (event?.isBatch && event.updates) {
      const histId = (this.race as any)?.historyRecordId;
      const isDemo = Boolean((this.race as any)?.is_demo);
      if (histId) {
        this.dataService
          .updateHistoryLapSections(histId, event.updates, isDemo)
          .subscribe(() => {
            this.showAddLapSectionsDialog = false;
            this.cdr.markForCheck();
          });
      } else {
        this.dataService.updateBatchUserLaps(event.updates).subscribe(() => {
          this.showAddLapSectionsDialog = false;
          this.cdr.markForCheck();
        });
      }
    } else {
      this.showAddLapSectionsDialog = false;
    }
  }

  get showAckModal(): boolean {
    return this.viewerRaceEndedHandler?.showAckModal ?? false;
  }
  set showAckModal(v: boolean) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.showAckModal = v;
  }
  get ackModalTitle(): string {
    return this.viewerRaceEndedHandler?.ackModalTitle ?? "";
  }
  set ackModalTitle(v: string) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.ackModalTitle = v;
  }
  get ackModalMessage(): string {
    return this.viewerRaceEndedHandler?.ackModalMessage ?? "";
  }
  set ackModalMessage(v: string) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.ackModalMessage = v;
  }
  get ackModalButtonText(): string {
    return (
      this.viewerRaceEndedHandler?.ackModalButtonText ?? "ACK_MODAL_BTN_OK"
    );
  }
  set ackModalButtonText(v: string) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.ackModalButtonText = v;
  }
  get raceHasEnded(): boolean {
    return this.viewerRaceEndedHandler?.raceHasEnded ?? false;
  }
  set raceHasEnded(v: boolean) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.raceHasEnded = v;
  }

  onAcknowledgeModal() {
    const raceHasEnded = this.raceHasEnded;
    this.showAckModal = false;
    if (raceHasEnded) {
      this.router.navigate(["/raceday-setup"]);
    }
  }

  private subscriptions: Subscription[] = [];
  protected heat?: Heat;
  protected heatData: HeatExpanderData[] = [];
  protected expandedHeats = new Set<string>();
  protected participants: RaceParticipant[] = [];

  protected toggleHeat(driverId: string) {
    if (this.expandedHeats.has(driverId)) {
      this.expandedHeats.delete(driverId);
    } else {
      this.expandedHeats.add(driverId);
    }
  }

  protected isTeam(): boolean {
    return this.participants.some((p) => !!p.team);
  }
  protected race?: Race;
  private readonly techFlagMemo = new TechFlagMemo();
  private readonly paceService = inject(TechFlagPaceService);

  /** A racer's tech-inspection flags for the race (#1262). */
  protected techFlagsOf(participant?: RaceParticipant): TechFlag[] {
    const raceOver = this.isReviewingPastRace || this.isRaceOver;
    const options = this.race?.tech_flag_options;
    if (!techFlagsShown(options, raceOver)) return [];
    if (options?.pace_history_enabled) {
      this.paceService.load(paceBaselineKey(this.race));
    }
    const flags = this.techFlagMemo.get(
      this.participants,
      options,
      this.paceService.baselines,
    );
    return techFlagsOf(flags, this.participants, participant);
  }
  private fallbackRaceStartTime: Date = new Date();

  get raceStartTime(): Date {
    const millis =
      (this.race as any)?.start_time_millis ||
      (this.race as any)?.startTimeMillis;
    if (millis && Number(millis) > 0) {
      return new Date(Number(millis));
    }
    return this.fallbackRaceStartTime;
  }

  protected driverLines: DriverLine[] = [];
  private driverResultsWindows: Window[] = [];

  protected showTrajectoryModal = false;
  protected trajectoryDriverAName = "";
  protected trajectoryDriverALapTimes: number[] = [];
  protected trajectoryReferenceOptions: TrajectoryReferenceOption[] = [];
  protected trajectoryInitialReferenceId = "";
  protected trajectoryBenchmarkLapTime = 0;

  // SVG Dimensions
  protected width = 1400;
  protected height = 750;

  // Padding for graph area
  protected padding = { top: 80, right: 100, bottom: 150, left: 100 };

  protected maxX = 10; // Min scale
  protected maxY = 5; // Min scale

  protected legendItemWidth = 180;

  get formattedTime(): string {
    return this.raceTimeService.formattedTime;
  }

  get currentFlagUrl(): string {
    return this.raceFlagService.getCurrentFlagUrl();
  }

  get totalHeats(): number {
    return this.raceService.getHeats()?.length || 0;
  }

  get legendStartX(): number {
    const totalWidth = this.driverLines.length * this.legendItemWidth;
    return (this.width - totalWidth) / 2;
  }

  constructor(
    private raceConnectionService: RaceConnectionService,
    private raceService: RaceService,
    private translationService: TranslationService,
    private cdr: ChangeDetectorRef,
    private printService: PrintService,
    private raceFlagService: RaceFlagService,
    private raceTimeService: RaceTimeService,
  ) {}

  ngOnInit() {
    this.viewerRaceEndedHandler = new ViewerRaceEndedHandler(
      this.dataService,
      this.authService,
      this.cdr,
      { onlyForViewer: true },
    );
    this.viewerRaceEndedHandler.startListening();

    this.raceConnectionService.connect();

    this.subscriptions.push(
      this.paceService.baselines$.subscribe(() => this.cdr.markForCheck()),
    );
    this.subscriptions.push(
      this.translationService.getCurrentLanguage().subscribe(() => {
        this.updateGraph();
        this.calculateHeatStandings();
        this.cdr.detectChanges();
      }),
    );

    this.subscriptions.push(
      this.raceService.currentHeat$.subscribe((currHeat) => {
        if (!this.isReviewingPastRace && currHeat) {
          const idx = this.heats.findIndex(
            (h) =>
              h.heatNumber === currHeat.heatNumber ||
              h.objectId === currHeat.objectId,
          );
          if (idx >= 0) {
            this.selectedHeatIndex = idx;
          }
        }
        this.loadRaceData();
        this.updateGraph();
        this.calculateHeatStandings();
      }),
    );

    this.subscriptions.push(
      this.raceConnectionService.laps$.subscribe(() => {
        this.updateGraph();
        this.calculateHeatStandings();
      }),
    );

    this.subscriptions.push(
      this.raceService.participants$.subscribe((participants) => {
        const hadNoParticipants =
          !this.participants || this.participants.length === 0;
        this.participants = participants;
        if (
          hadNoParticipants &&
          this.participants &&
          this.participants.length > 0
        ) {
          this.fallbackRaceStartTime = new Date();
        }
      }),
    );

    this.subscriptions.push(
      this.raceConnectionService.standingsUpdate$.subscribe(() => {
        this.updateGraph();
        this.calculateHeatStandings();
        this.cdr.markForCheck();
      }),
    );

    this.subscriptions.push(
      this.raceFlagService.currentFlagUrl$.subscribe(() => {
        this.cdr.detectChanges();
      }),
    );

    this.subscriptions.push(
      this.raceTimeService.formattedTime$.subscribe(() => {
        this.cdr.detectChanges();
      }),
    );

    if (this.raceTimeService?.raceState$) {
      this.subscriptions.push(
        this.raceTimeService.raceState$.subscribe(() => {
          this.loadRaceData();
          this.cdr.markForCheck();
        }),
      );
    }

    this.loadRaceData();
    this.updateGraph();
    this.calculateHeatStandings();
  }

  ngOnDestroy() {
    if (this.viewerRaceEndedHandler) {
      this.viewerRaceEndedHandler.stopListening();
    }
    this.raceConnectionService.disconnect();
    this.subscriptions.forEach((sub) => sub.unsubscribe());
    this.closeDriverResultsWindows();
  }

  @HostListener("window:pagehide", ["$event"])
  onPageHide(_event: any) {
    this.raceConnectionService.disconnect();
    this.closeDriverResultsWindows();
  }

  protected openDriverResults(driverId: string) {
    if (!driverId) return;
    const url = `/driver-results/${driverId}`;
    const win = window.open(url, "_blank");
    if (win) {
      this.driverResultsWindows.push(win);
    }
  }

  private closeDriverResultsWindows() {
    this.driverResultsWindows.forEach((win) => {
      if (win && !win.closed) {
        win.close();
      }
    });
    this.driverResultsWindows = [];
  }

  exportPdf() {
    this.defaultIncludeBackground =
      this.settingsService.getSettings().exportPdfBackgrounds ?? true;
    this.showPdfExportDialog = true;
  }

  onPdfExportConfirm(options: PdfExportOptions) {
    this.showPdfExportDialog = false;
    this.cdr.detectChanges();
    if (options.saveAsDefault) {
      const settings = this.settingsService.getSettings();
      settings.exportPdfBackgrounds = options.includeBackground;
      this.settingsService.saveSettings(settings);
    }
    const raceName = this.race?.name || "Race";
    this.printService.print(
      `${raceName}-HeatResults`,
      true,
      undefined,
      options.includeBackground,
    );
  }

  onPdfExportCancel() {
    this.showPdfExportDialog = false;
  }

  openHeatTrajectory(data: HeatExpanderData) {
    const heat = data.heat;
    const heatDriver = data.heatDriver;
    this.trajectoryDriverAName = data.driverName || "Driver";
    this.trajectoryDriverALapTimes =
      heatDriver?.lapTimes || (heatDriver as any)?.laps || [];

    const liveIds = new Set<string>();
    TrajectoryReferenceHelper.addHeatDriverEntityIds(heatDriver, liveIds);

    this.trajectoryReferenceOptions =
      TrajectoryReferenceHelper.buildHeatReferenceOptions(
        heat,
        heatDriver,
        liveIds,
      );
    this.trajectoryInitialReferenceId =
      this.trajectoryReferenceOptions.length > 0
        ? this.trajectoryReferenceOptions[0].id
        : "";
    this.trajectoryBenchmarkLapTime = 0;
    this.showTrajectoryModal = true;
    this.cdr.detectChanges();
  }

  closeTrajectoryDialog() {
    this.showTrajectoryModal = false;
    this.cdr.detectChanges();
  }

  // TODO(aufderheide): This shouldn't be done on the client, the server should be sending us the standings already sorted.
  private calculateHeatStandings() {
    try {
      if (!this.heat || !this.heat.heatDrivers) return;
      this.heatData = [];

      const validHeatDrivers = this.heat.heatDrivers.filter((hd: any) => {
        const dName =
          hd.actualDriver?.name ?? hd.driver?.name ?? hd.driver?.driver?.name;
        const isValid =
          dName &&
          dName.trim().toLowerCase() !== "empty" &&
          dName.trim() !== "";
        return isValid;
      });

      console.log(
        `[HeatStandings] validHeatDrivers length: ${validHeatDrivers.length}`,
      );

      validHeatDrivers.forEach((heatDriver) => {
        const data = this.buildHeatExpanderData(heatDriver);
        if (data) {
          this.heatData.push(data);
          this.expandedHeats.add(heatDriver.objectId); // Default expand all
        }
      });

      // Sort by lane index
      this.heatData.sort(
        (a, b) => a.heatDriver.laneIndex - b.heatDriver.laneIndex,
      );
      console.log(
        "Heat Data successfully populated with length",
        this.heatData.length,
      );
    } catch (e) {
      console.error("ERROR in calculateHeatStandings", e);
    }
  }

  private buildHeatExpanderData(heatDriver: any): HeatExpanderData | null {
    const dName =
      heatDriver.actualDriver?.name ??
      heatDriver.driver?.name ??
      (heatDriver as any).driver?.driver?.name;
    const isSkip =
      !dName || dName.trim().toLowerCase() === "empty" || dName.trim() === "";
    console.log(
      `[HeatStandings] Loop processing driver ${heatDriver?.driver?.name}, isSkip: ${isSkip}`,
    );
    if (isSkip) return null;

    let rank = heatDriver.rank || 0;
    if (
      !rank &&
      this.raceConnectionService?.driverRankings?.has(heatDriver.objectId)
    ) {
      rank =
        this.raceConnectionService.driverRankings.get(heatDriver.objectId) || 0;
    } else if (
      !rank &&
      heatDriver.participant?.objectId &&
      this.raceConnectionService?.driverRankings?.has(
        heatDriver.participant.objectId,
      )
    ) {
      rank =
        this.raceConnectionService.driverRankings.get(
          heatDriver.participant.objectId,
        ) || 0;
    } else if (
      !rank &&
      this.heat?.standings &&
      this.heat.standings.length > 0
    ) {
      let idx = this.heat.standings.indexOf(heatDriver.objectId);
      if (idx === -1 && heatDriver.participant?.objectId) {
        idx = this.heat.standings.indexOf(heatDriver.participant.objectId);
      }
      if (idx !== -1) {
        rank = idx + 1;
      }
    }

    const row: HeatStandingsRow = {
      rank,
      objectId: heatDriver.objectId,
      laps: heatDriver.adjustedLapCount,
      averageLapTime: heatDriver.averageLapTime,
      medianLapTime: heatDriver.medianLapTime,
      bestLapTime: heatDriver.bestLapTime,
      totalTime: heatDriver.totalTime,
      gap1st: heatDriver.gapLeader ?? 0,
      gapAhead: heatDriver.gapPosition ?? 0,
      reactionTime: heatDriver.reactionTime,
    };

    let foreground = "#ffffff";
    let background = "#333333";
    let name = `Lane ${heatDriver.laneIndex + 1}`;
    if (
      this.race?.track?.lanes &&
      this.race.track.lanes[heatDriver.laneIndex]
    ) {
      const lane = this.race.track.lanes[heatDriver.laneIndex];
      foreground = lane.foreground_color || foreground;
      background = lane.background_color || background;
    }
    const maxLapTime =
      heatDriver.lapsWithDetails && heatDriver.lapsWithDetails.length > 0
        ? Math.max(...heatDriver.lapsWithDetails.map((l: any) => l.time))
        : 0;

    const actual = heatDriver.actualDriver;
    const driver = heatDriver.participant?.driver;
    const team = heatDriver.participant?.team;
    let participantName = "";
    if (team) participantName = team.name;
    else if (actual) participantName = actual.nickname || actual.name;
    else if (driver) participantName = driver.nickname || driver.name;
    else
      participantName =
        heatDriver.driver?.nickname ||
        heatDriver.driver?.name ||
        (heatDriver as any).driver?.driver?.name;

    return {
      heat: this.heat!,
      heatDriver,
      row,
      laneColor: { foreground, background, name },
      maxLapTime,
      driverName: participantName,
    };
  }

  private loadRaceData() {
    this.race = this.raceService.getRace();
    if (
      this.selectedHeatIndex >= 0 &&
      this.heats.length > this.selectedHeatIndex
    ) {
      this.heat = this.heats[this.selectedHeatIndex];
      if (
        !this.isReviewingPastRace &&
        !this.isRaceOver &&
        this.selectableHeats.length > 0 &&
        !this.selectableHeats.includes(this.heat)
      ) {
        const currHeat = this.raceService.getCurrentHeat();
        const currIdx = currHeat ? this.heats.indexOf(currHeat) : -1;
        this.selectedHeatIndex =
          currIdx >= 0
            ? currIdx
            : this.heats.indexOf(
                this.selectableHeats[this.selectableHeats.length - 1],
              );
        this.heat = this.heats[this.selectedHeatIndex];
      }
    } else {
      this.heat = this.raceService.getCurrentHeat();
      if (this.heat && this.heats.length > 0) {
        const idx = this.heats.findIndex(
          (h) =>
            h.heatNumber === this.heat?.heatNumber ||
            h.objectId === this.heat?.objectId,
        );
        if (idx >= 0) {
          this.selectedHeatIndex = idx;
        }
      }
    }
  }

  protected updateGraph() {
    if (!this.heat || !this.heat.heatDrivers) return;
    this.driverLines = this.buildDriverLines();
    this.computeRankingTimeline();
    this.updateGraphScaling();
  }

  private buildDriverLines(): any[] {
    return (this.heat?.heatDrivers ?? [])
      .filter((hd: any) => {
        const dName =
          hd.actualDriver?.name ?? hd.driver?.name ?? hd.driver?.driver?.name;
        return (
          dName && dName.trim().toLowerCase() !== "empty" && dName.trim() !== ""
        );
      })
      .map((hd: any) => {
        const team = hd.participant?.team;
        const actual = hd.actualDriver;
        const driver = hd.participant?.driver;

        let driverName = "";
        if (team) driverName = team.name;
        else if (actual) driverName = actual.nickname || actual.name;
        else if (driver) driverName = driver.nickname || driver.name;
        else
          driverName =
            hd.driver?.nickname ||
            hd.driver?.name ||
            hd.driver?.driver?.nickname ||
            hd.driver?.driver?.name;
        const driverId =
          hd.actualDriver?.entity_id ||
          hd.driver?.entity_id ||
          hd.driver?.objectId ||
          hd.driver?.driver?.model?.entityId ||
          "";
        const lane = this.race?.track?.lanes[hd.laneIndex];
        const color = lane?.background_color || "#ffffff";
        const backgroundColor = lane?.background_color || "#333333";

        const laps = hd.lapTimes;
        let currentAbsoluteTime = 0;
        const points: any[] = [];

        laps.forEach((lapTime: number) => {
          currentAbsoluteTime += lapTime;
          points.push({ x: currentAbsoluteTime, y: lapTime });
        });

        return {
          objectId: hd.objectId,
          driverId,
          driverName,
          color,
          backgroundColor,
          points,
          pathData: "",
          rankPoints: [],
          rankPathData: "",
        };
      });
  }

  private computeRankingTimeline(): void {
    const events: { absoluteTime: number; objectId: string }[] = [];
    this.driverLines.forEach((line) => {
      let accum = 0;
      const hd = this.heat?.heatDrivers.find(
        (d) => d.objectId === line.objectId,
      );
      const laps = hd?.lapTimes || [];
      laps.forEach((lap) => {
        accum += lap;
        events.push({ absoluteTime: accum, objectId: line.objectId });
      });
    });

    events.sort((a, b) => a.absoluteTime - b.absoluteTime);

    const lapsCount: { [id: string]: number } = {};
    const lastLapTime: { [id: string]: number } = {};
    const rankingHistory: { [id: string]: any[] } = {};

    this.driverLines.forEach((line) => {
      lapsCount[line.objectId] = 0;
      lastLapTime[line.objectId] = 0;
      rankingHistory[line.objectId] = [{ x: 0, y: 0 }];
    });

    events.forEach((event) => {
      lapsCount[event.objectId]++;
      lastLapTime[event.objectId] = event.absoluteTime;

      const scores = this.driverLines.map((line) => ({
        objectId: line.objectId,
        laps: lapsCount[line.objectId],
        time: lastLapTime[line.objectId],
      }));

      scores.sort((a, b) => {
        if (a.laps !== b.laps) return b.laps - a.laps;
        return a.time - b.time;
      });

      scores.forEach((score, index) => {
        rankingHistory[score.objectId].push({
          x: event.absoluteTime,
          y: index + 1,
          isOwnLap: score.objectId === event.objectId,
        });
      });
    });

    this.driverLines.forEach((line) => {
      const history = rankingHistory[line.objectId];
      if (history.length > 1 && history[0].x === 0 && history[0].y === 0) {
        history[0].y = history[1].y;
      }

      const filtered: any[] = [];
      if (history.length > 0) {
        filtered.push(history[0]);
        for (let idx = 1; idx < history.length - 1; idx++) {
          const prev = history[idx - 1];
          const curr = history[idx];
          const next = history[idx + 1];

          if (curr.y !== prev.y || curr.y !== next.y || curr.isOwnLap) {
            filtered.push(curr);
          }
        }
        if (history.length > 1) {
          filtered.push(history[history.length - 1]);
        }
      }
      line.rankPoints = filtered;
    });
  }

  private updateGraphScaling(): void {
    // Calculate Max X & Max Y for scaling
    const allX = this.driverLines.flatMap((line) =>
      line.points.map((p) => p.x),
    );
    const allY = this.driverLines.flatMap((line) =>
      line.points.map((p) => p.y),
    );

    if (allX.length > 0) {
      this.maxX = Math.max(...allX) * 1.05; // 5% padding
      console.log(`[HeatResults] Set maxX to: ${this.maxX}`);
    } else {
      this.maxX = 10;
    }

    if (allY.length > 0) {
      this.maxY = Math.max(...allY) * 1.1; // 10% padding
    } else {
      this.maxY = 5;
    }

    this.cdr.markForCheck();
  }

  // Grid helpers
  get xTicks(): number[] {
    const ticks = [];
    const step = Math.ceil(this.maxX / 10) || 1;
    for (let i = 0; i <= this.maxX; i += step) {
      ticks.push(i);
    }
    return ticks;
  }

  get yTicks(): number[] {
    const ticks = [];
    const step = Math.ceil(this.maxY / 5) || 1;
    for (let i = 0; i <= this.maxY; i += step) {
      ticks.push(i);
    }
    return ticks;
  }

  get yTicksLeft(): number[] {
    const N = this.driverLines.length || 4;
    const ticks = [];
    for (let i = 1; i <= N; i++) {
      ticks.push(i);
    }
    return ticks;
  }
}
