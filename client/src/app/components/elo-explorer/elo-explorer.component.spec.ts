import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap } from "@angular/router";
import { BehaviorSubject, of, throwError } from "rxjs";
import { Role } from "@app/models/role";
import { AuthService } from "@app/services/auth.service";
import {
  EloExplorerResponse,
  EloExplorerService,
} from "@app/services/elo-explorer.service";
import { HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { TranslationService } from "@app/services/translation.service";

import deJson from "../../../assets/i18n/de.json";
import enJson from "../../../assets/i18n/en.json";
import esJson from "../../../assets/i18n/es.json";
import frJson from "../../../assets/i18n/fr.json";
import itJson from "../../../assets/i18n/it.json";
import nlJson from "../../../assets/i18n/nl.json";
import ptJson from "../../../assets/i18n/pt.json";
import { EloExplorerComponent } from "./elo-explorer.component";
import { ELO_EXPLORER_CONFIG_STORAGE_KEY } from "./elo-explorer.utils";

describe("EloExplorerComponent", () => {
  let fixture: ComponentFixture<EloExplorerComponent>;
  let component: EloExplorerComponent;

  const queryParamsSubject = new BehaviorSubject(convertToParamMap({}));
  const roleSubject = new BehaviorSubject<Role>(Role.DIRECTOR);

  const mockExplorerResponse: EloExplorerResponse = {
    scope: "overall",
    demo: false,
    reset_at: 0,
    counted_races_count: 2,
    total_races_count: 2,
    settings: {
      overall_reset_at: 0,
      demo_reset_at: 0,
      race_reset_at: {},
      season_reset_at: {},
      k_factor: 32,
      start_rating: 1500,
      provisional_races: 5,
      provisional_multiplier: 2,
      teams_mode: "team",
      groups_mode: "group",
    },
    races: [
      {
        race_id: "r1",
        race_name: "Sprint GT3",
        real_count: 2,
        demo_count: 0,
        excluded: false,
        can_toggle_exclusion: true,
        last_raced: 2000,
        reset_at: 0,
      },
    ],
    seasons: [
      {
        season_id: "s1",
        season_name: "2026 Winter",
        drops: 1,
        race_count: 2,
        reset_at: 0,
      },
    ],
    rankings: [
      {
        position: 1,
        kind: "driver",
        id: "d1",
        name: "Alice",
        rating: 1532.0,
        starting_rating: 1500.0,
        net_change: 32.0,
        races: 1,
        wins: 1,
        podiums: 1,
        last_change: 32.0,
        last_raced: 2000,
        provisional: true,
        peak_rating: 1532.0,
        peak_race_id: "r1",
        peak_race_name: "Sprint GT3",
        peak_timestamp: 2000,
        lowest_rating: 1500.0,
        lowest_race_id: "r1",
        lowest_race_name: "Sprint GT3",
        lowest_timestamp: 2000,
        best_gain: 32.0,
        best_gain_race_name: "Sprint GT3",
        best_gain_timestamp: 2000,
        worst_loss: 0,
        worst_loss_timestamp: 2000,
        biggest_upset_prob: 0.5,
        biggest_upset_race_name: "Sprint GT3",
        actual_matchup_wins: 1.0,
        expected_matchup_wins: 0.5,
        matchup_count: 1,
        history: [
          {
            timestamp: 2000,
            race_history_id: "h1",
            race_id: "r1",
            race_name: "Sprint GT3",
            rank: 1,
            field_size: 2,
            pre_rating: 1500.0,
            delta: 32.0,
            rating: 1532.0,
            provisional: true,
            multiplier: 2,
          },
        ],
        h2h_records: [
          {
            opponent_kind: "driver",
            opponent_id: "d2",
            opponent_name: "Bob",
            races: 1,
            wins: 1,
            losses: 0,
            draws: 0,
            net_elo_delta: 32.0,
          },
        ],
      },
      {
        position: 2,
        kind: "driver",
        id: "d2",
        name: "Bob",
        rating: 1468.0,
        starting_rating: 1500.0,
        net_change: -32.0,
        races: 1,
        wins: 0,
        podiums: 1,
        last_change: -32.0,
        last_raced: 2000,
        provisional: true,
        peak_rating: 1500.0,
        peak_timestamp: 2000,
        lowest_rating: 1468.0,
        lowest_timestamp: 2000,
        best_gain: 0,
        best_gain_timestamp: 2000,
        worst_loss: -32.0,
        worst_loss_race_name: "Sprint GT3",
        worst_loss_timestamp: 2000,
        biggest_upset_prob: 1.0,
        actual_matchup_wins: 0,
        expected_matchup_wins: 0.5,
        matchup_count: 1,
        history: [
          {
            timestamp: 2000,
            race_history_id: "h1",
            race_id: "r1",
            race_name: "Sprint GT3",
            rank: 2,
            field_size: 2,
            pre_rating: 1500.0,
            delta: -32.0,
            rating: 1468.0,
            provisional: true,
            multiplier: 2,
          },
        ],
        h2h_records: [],
      },
    ],
    race_ledgers: [
      {
        history_id: "h1",
        race_id: "r1",
        race_name: "Sprint GT3",
        timestamp: 2000,
        demo: false,
        status: "COUNTED",
        excluded_by_setting: false,
        can_toggle_exclusion: true,
        group_count: 1,
        entry_count: 2,
        base_k_factor: 32,
        entries: [
          {
            rank: 1,
            group: 0,
            kind: "driver",
            id: "d1",
            name: "Alice",
            pre_rating: 1500.0,
            delta: 32.0,
            post_rating: 1532.0,
            provisional: true,
            multiplier: 2,
            expected_rank: 1.5,
            matchups: [
              {
                opponent_kind: "driver",
                opponent_id: "d2",
                opponent_name: "Bob",
                opponent_rank: 2,
                opponent_pre_rating: 1500.0,
                expected_score: 0.5,
                actual_score: 1.0,
                delta: 32.0,
                win_delta: 32.0,
                loss_delta: -32.0,
              },
            ],
          },
        ],
      },
    ],
  };

  const mockService = jasmine.createSpyObj("EloExplorerService", [
    "getExplorer",
    "resetRatings",
    "updateSettings",
    "previewMatchups",
    "updateRaceRankingExclusion",
    "getSyncStatus",
    "updateSyncConfig",
    "syncNow",
    "exportSyncBundle",
    "importSyncBundle",
    "relaySyncBundle",
    "answerSyncPerson",
    "toGraphRows",
  ]);
  const mockHelpService = jasmine.createSpyObj("HelpService", ["startGuide"]);
  const mockHelpLinkService = jasmine.createSpyObj("HelpLinkService", [
    "openHelp",
  ]);
  const mockTranslationService = {
    translate: (key: string) => key,
  };

  beforeEach(async () => {
    localStorage.removeItem(ELO_EXPLORER_CONFIG_STORAGE_KEY);
    queryParamsSubject.next(convertToParamMap({}));
    roleSubject.next(Role.DIRECTOR);
    mockService.getExplorer.calls.reset();
    mockService.resetRatings.calls.reset();
    mockService.updateSettings.calls.reset();
    mockService.previewMatchups.calls.reset();
    mockService.updateRaceRankingExclusion.calls.reset();
    mockService.getSyncStatus.calls.reset();
    mockService.updateSyncConfig.calls.reset();
    mockService.syncNow.calls.reset();
    mockService.exportSyncBundle.calls.reset();
    mockService.importSyncBundle.calls.reset();
    mockService.relaySyncBundle.calls.reset();

    mockService.getSyncStatus.and.returnValue(
      of({
        enabled: false,
        cloud_enabled: false,
        hub_url: "",
        default_hub_available: true,
        using_default_hub: true,
        club_id: "default-club",
        club_name: "",
        track_id: "trk-local",
        location: "",
        has_track_key: false,
        track_key_hint: "",
        website_url: "",
        auto_sync: true,
        last_sync_at: 0,
        last_sync_status: "DISABLED",
        last_sync_error: "",
        pending_count: 0,
        synced_races_count: 0,
        synced_drivers_count: 0,
        conflicts: [],
      }),
    );
    mockService.updateSyncConfig.and.returnValue(
      of({
        enabled: true,
        cloud_enabled: false,
        hub_url: "",
        default_hub_available: true,
        using_default_hub: true,
        club_id: "austin-club",
        club_name: "Austin Club",
        track_id: "trk-local",
        location: "Track 1",
        has_track_key: false,
        track_key_hint: "",
        website_url: "",
        auto_sync: true,
        last_sync_at: 0,
        last_sync_status: "IDLE",
        last_sync_error: "",
        pending_count: 1,
        synced_races_count: 0,
        synced_drivers_count: 0,
        conflicts: [],
      }),
    );
    mockService.syncNow.and.returnValue(
      of({
        added_races: 1,
        skipped_duplicates: 0,
        pushed_races: 1,
        drivers_added: 1,
        conflicts: [],
      }),
    );
    mockService.exportSyncBundle.and.returnValue(
      of({
        club_id: "austin-club",
        drivers: [],
        races: [{ fingerprint: "fp1" }],
      }),
    );
    mockService.importSyncBundle.and.returnValue(
      of({
        added_races: 1,
        skipped_duplicates: 0,
        pushed_races: 0,
        drivers_added: 1,
        conflicts: [],
      }),
    );
    mockService.relaySyncBundle.and.returnValue(
      of({
        added_races: 1,
        skipped_duplicates: 0,
        pushed_races: 1,
        drivers_added: 1,
        conflicts: [],
        bundle: { club_id: "austin-club", drivers: [], races: [] },
      }),
    );

    mockService.getExplorer.and.returnValue(of(mockExplorerResponse));
    mockService.resetRatings.and.returnValue(of(mockExplorerResponse.settings));
    mockService.updateSettings.and.returnValue(
      of(mockExplorerResponse.settings),
    );
    mockService.previewMatchups.and.returnValue(
      of({ k_factor: 32, entrants: [] }),
    );
    mockService.updateRaceRankingExclusion.and.returnValue(
      of({ race_id: "r1", excluded: true }),
    );
    mockService.toGraphRows.and.callFake((rows: any[]) =>
      rows.map((r: any) => ({
        kind: r.kind,
        id: r.id,
        name: r.name,
        pre_race_position: r.position,
        live_position: r.position,
        pre_race_rating: r.rating,
        live_rating: r.rating,
        live_delta: 0,
        races: r.races,
        wins: r.wins,
        last_change: r.last_change,
        last_raced: r.last_raced,
        provisional: r.provisional,
        in_current_race: false,
        group: 0,
        race_rank: 0,
        race_status: "NOT_IN_RACE",
        heats_raced: 0,
        total_heats: 0,
        max_gain: 0,
        max_loss: 0,
        expected_rank: r.position,
        history: [],
        matchups: [],
      })),
    );

    await TestBed.configureTestingModule({
      imports: [EloExplorerComponent],
      providers: [
        { provide: EloExplorerService, useValue: mockService },
        {
          provide: AuthService,
          useValue: { currentRole$: roleSubject.asObservable() },
        },
        { provide: HelpService, useValue: mockHelpService },
        { provide: HelpLinkService, useValue: mockHelpLinkService },
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: queryParamsSubject.asObservable() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EloExplorerComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    localStorage.removeItem(ELO_EXPLORER_CONFIG_STORAGE_KEY);
  });

  it("should load explorer data, support scope switching, sorting, and filtering", () => {
    fixture.detectChanges();
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "overall", demo: false }),
    );
    expect(component.sortedRankings().length).toBe(2);

    component.searchTerm.set("Bob");
    expect(component.sortedRankings().map((r) => r.name)).toEqual(["Bob"]);

    component.setScope("season");
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "season" }),
    );

    component.setScope("race");
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "race" }),
    );
  });

  it("should jump to driver breakdown and race-by-race ledger cleanly", () => {
    fixture.detectChanges();
    const bob = component.data()!.rankings[1];
    component.inspectDriver(bob);
    expect(component.activeTab()).toBe("driver");
    expect(component.selectedDriver()?.id).toBe("d2");

    component.onGraphRaceSelected({
      key: "h1",
      raceId: "h1",
      raceName: "Sprint GT3",
      timestamp: 2000,
      isLive: false,
      x: 100,
      primaryLabel: "Sprint",
      secondaryLabel: "Now",
      fullDateLabel: "Now",
    });
    expect(component.activeTab()).toBe("race");
    expect(component.selectedLedger()?.history_id).toBe("h1");
  });

  it("should allow directors to reset ELO, update rules, and toggle race exclusion", () => {
    fixture.detectChanges();
    component.onConfirmReset({
      scope: "overall",
      demo: false,
      action: "reset",
    });
    expect(mockService.resetRatings).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "overall", action: "reset" }),
    );

    component.onSaveRulesDefaults({
      k_factor: 40,
      start_rating: 1500,
      provisional_races: 5,
      provisional_multiplier: 2,
      teams_mode: "team",
      groups_mode: "group",
    });
    expect(mockService.updateSettings).toHaveBeenCalledWith(
      jasmine.objectContaining({ k_factor: 40 }),
    );

    const ledger = component.data()!.race_ledgers[0];
    component.toggleRaceExclusion(ledger);
    expect(mockService.updateRaceRankingExclusion).toHaveBeenCalledWith(
      "r1",
      true,
    );
  });

  it("should deep-link to driver tab when query params include driverId", () => {
    queryParamsSubject.next(convertToParamMap({ driverId: "d2" }));
    fixture.detectChanges();
    expect(component.activeTab()).toBe("driver");
    expect(component.selectedDriver()?.id).toBe("d2");
  });

  it("should start guided tour and open Help Center doc with matching selectors", () => {
    fixture.detectChanges();
    component.startGuidedHelp();
    expect(mockHelpService.startGuide).toHaveBeenCalled();
    const steps = mockHelpService.startGuide.calls.mostRecent().args[0];
    expect(steps.length).toBe(5);
    for (const step of steps) {
      expect(fixture.nativeElement.querySelector(step.selector)).toBeTruthy();
    }

    const rulesBtn = fixture.nativeElement.querySelector(
      "#elo-rules-trigger-btn",
    );
    const helpCenterBtn =
      fixture.nativeElement.querySelector("#help-center-btn");
    const exportBtn = fixture.nativeElement.querySelector("#export-btn");
    const resetBtn = fixture.nativeElement.querySelector("#reset-btn");
    const tourBtn = fixture.nativeElement.querySelector("#help-track-btn");
    expect(rulesBtn).toBeTruthy();
    expect(helpCenterBtn).toBeTruthy();
    expect(exportBtn).toBeTruthy();
    expect(resetBtn).toBeTruthy();
    expect(tourBtn).toBeTruthy();
    expect(
      tourBtn.compareDocumentPosition(helpCenterBtn) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    helpCenterBtn.click();
    expect(mockHelpLinkService.openHelp).toHaveBeenCalledWith("elo-explorer");
  });

  it("should run simulator preview", () => {
    fixture.detectChanges();
    component.onRunSimulatorPreview([
      { kind: "driver", id: "d1", name: "Alice" },
      { kind: "driver", id: "d2", name: "Bob" },
    ]);
    expect(mockService.previewMatchups).toHaveBeenCalled();
  });

  it("should define ELO_NO_RANKINGS and explorer i18n keys across all 7 languages", () => {
    const i18nFiles = [
      { lang: "en", json: enJson },
      { lang: "de", json: deJson },
      { lang: "es", json: esJson },
      { lang: "fr", json: frJson },
      { lang: "it", json: itJson },
      { lang: "nl", json: nlJson },
      { lang: "pt", json: ptJson },
    ];
    const requiredKeys = [
      "ELO_NO_RANKINGS",
      "ELO_EXPLORER_TITLE",
      "ELO_EXPLORER_SCOPE_OVERALL",
      "ELO_EXPLORER_SCOPE_RACE",
      "ELO_EXPLORER_SCOPE_SEASON",
      "ELO_RESET_MODAL_TITLE",
      "ELO_RULES_MODAL_TITLE",
      "ELO_SIM_TITLE",
      "RDS_MENU_ELO_EXPLORER",
    ];
    for (const { lang, json } of i18nFiles) {
      const langData = json as Record<string, string>;
      for (const key of requiredKeys) {
        expect(langData[key])
          .withContext(`Missing ${key} in ${lang}.json`)
          .toBeDefined();
        expect(langData[key].trim().length)
          .withContext(`Empty ${key} in ${lang}.json`)
          .toBeGreaterThan(0);
      }
      expect(langData["RDS_MENU_ELO_EXPLORER"].endsWith("..."))
        .withContext(
          `Unexpected ellipsis in RDS_MENU_ELO_EXPLORER in ${lang}.json`,
        )
        .toBeFalse();
    }
  });

  it("should render simulator driver pulldown sized to fit the widest driver option", () => {
    fixture.detectChanges();
    component.activeTab.set("simulator");
    fixture.detectChanges();

    const removeBtn = fixture.nativeElement.querySelector(".chip-remove-btn");
    expect(removeBtn).toBeTruthy();
    removeBtn.click();
    fixture.detectChanges();

    const driverSelect =
      fixture.nativeElement.querySelector("#sim-driver-select");
    expect(driverSelect).toBeTruthy();
    const sizer = driverSelect.querySelector(".custom-select-sizer");
    expect(sizer?.textContent?.trim()).toContain("Alice");
  });

  it("should clearly mark the demo ranking as demo data", () => {
    fixture.detectChanges();
    const banner = () =>
      fixture.nativeElement.querySelector("#elo-explorer-demo-banner");
    expect(banner()).toBeNull();

    component.setDemoMode(true);
    fixture.detectChanges();
    expect(banner()?.textContent).toContain("ELO_DEMO_DATA_NOTICE");
  });

  it("should save page configuration to localStorage and restore it on revisit", () => {
    fixture.detectChanges();

    component.setScope("race");
    component.setDemoMode(true);
    component.onRaceChange("r1");
    component.onEntryKindChange("driver");
    component.onActiveMonthsChange("6");
    component.toggleIgnoreReset();
    component.searchTerm.set("Bob");
    component.sortBy("rating");
    component.selectedDriverKey.set("driver:d2");
    component.compareDriverKey.set("driver:d1");
    component.toggleDriverRaceExpand("h1");
    component.ledgerFilter.set("counted");
    component.selectedHistoryId.set("h1");
    component.toggleLedgerEntryExpand("h1:driver:d1");
    component.activeTab.set("driver");
    component.onApplyRulesPreview({
      k_factor: 40,
      start_rating: 1400,
      provisional_races: 3,
      provisional_multiplier: 1.5,
      teams_mode: "share",
      groups_mode: "overall",
    });
    component.leaderboardGraphKeys.set(["driver:d2"]);
    component.simulatorLineup.set([
      {
        key: "driver:d2",
        kind: "driver",
        id: "d2",
        name: "Bob",
        rating: null,
        provisional: null,
      },
      {
        key: "driver:custom-1",
        kind: "driver",
        id: "custom-1",
        name: "Guest",
        rating: 1550,
        provisional: false,
      },
    ]);
    fixture.detectChanges();
    fixture.destroy();

    const raw = localStorage.getItem(ELO_EXPLORER_CONFIG_STORAGE_KEY);
    expect(raw).toBeTruthy();

    mockService.getExplorer.calls.reset();
    const secondFixture = TestBed.createComponent(EloExplorerComponent);
    const second = secondFixture.componentInstance;
    secondFixture.detectChanges();

    expect(second.scope()).toBe("race");
    expect(second.selectedRaceId()).toBe("r1");
    expect(second.demoMode()).toBeTrue();
    expect(second.entryKind()).toBe("driver");
    expect(second.activeMonths()).toBe(6);
    expect(second.ignoreReset()).toBeTrue();
    expect(second.searchTerm()).toBe("Bob");
    expect(second.sortColumn()).toBe("rating");
    expect(second.sortDirection()).toBe("descending");
    expect(second.activeTab()).toBe("driver");
    expect(second.selectedDriverKey()).toBe("driver:d2");
    expect(second.compareDriverKey()).toBe("driver:d1");
    expect(second.expandedDriverRaceIds().has("h1")).toBeTrue();
    expect(second.ledgerFilter()).toBe("counted");
    expect(second.selectedHistoryId()).toBe("h1");
    expect(second.expandedLedgerEntries().has("h1:driver:d1")).toBeTrue();
    expect(second.rulesPreviewOverride()?.k_factor).toBe(40);
    expect(second.leaderboardGraphKeys()).toEqual(["driver:d2"]);
    expect(second.simulatorLineup()?.length).toBe(2);
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({
        scope: "race",
        raceId: "r1",
        demo: true,
        kind: "driver",
        activeMonths: 6,
        ignoreReset: true,
        kFactor: 40,
      }),
    );

    secondFixture.destroy();
  });

  it("should allow query params to override saved configuration without discarding unrelated settings", () => {
    localStorage.setItem(
      ELO_EXPLORER_CONFIG_STORAGE_KEY,
      JSON.stringify({
        scope: "race",
        demoMode: true,
        entryKind: "team",
        activeMonths: 12,
        searchTerm: "Alice",
        activeTab: "race",
      }),
    );
    queryParamsSubject.next(
      convertToParamMap({ scope: "season", seasonId: "s1", driverId: "d2" }),
    );

    const secondFixture = TestBed.createComponent(EloExplorerComponent);
    const second = secondFixture.componentInstance;
    secondFixture.detectChanges();

    expect(second.scope()).toBe("season");
    expect(second.selectedSeasonId()).toBe("s1");
    expect(second.activeTab()).toBe("driver");
    expect(second.selectedDriver()?.id).toBe("d2");
    expect(second.demoMode()).toBeTrue();
    expect(second.entryKind()).toBe("team");
    expect(second.activeMonths()).toBe(12);
    expect(second.searchTerm()).toBe("Alice");
    secondFixture.destroy();
  });

  it("should safely ignore corrupted configuration in localStorage", () => {
    localStorage.setItem(ELO_EXPLORER_CONFIG_STORAGE_KEY, "{not-valid-json");

    const secondFixture = TestBed.createComponent(EloExplorerComponent);
    const second = secondFixture.componentInstance;
    secondFixture.detectChanges();

    expect(second.scope()).toBe("overall");
    expect(second.activeTab()).toBe("leaderboard");
    secondFixture.destroy();
  });

  it("saves a same-person answer, shows the new status and reloads the ratings (#1328)", () => {
    fixture.detectChanges();
    const answered = {
      ...component.syncStatus()!,
      enabled: true,
      conflicts: [],
      linked_people: [],
    };
    mockService.answerSyncPerson.and.returnValue(of(answered));
    mockService.getExplorer.calls.reset();

    component.onAnswerSyncPerson({ uidA: "u1", uidB: "u2", same: true });

    expect(mockService.answerSyncPerson).toHaveBeenCalledWith("u1", "u2", true);
    expect(component.syncStatus()).toEqual(answered);
    expect(component.syncFeedbackIsError()).toBeFalse();
    expect(component.syncFeedback()).toBe("ELO_SYNC_ANSWER_SAVED");
    expect(mockService.getExplorer).toHaveBeenCalled();
    expect(component.isMutating()).toBeFalse();
  });

  it("shows the error when a same-person answer fails (#1328)", () => {
    fixture.detectChanges();
    mockService.answerSyncPerson.and.returnValue(
      throwError(() => ({ error: "Two different driver ids are needed" })),
    );

    component.onAnswerSyncPerson({ uidA: "u1", uidB: "u1", same: true });

    expect(component.syncFeedbackIsError()).toBeTrue();
    expect(component.syncFeedback()).toBe(
      "Two different driver ids are needed",
    );
    expect(component.isMutating()).toBeFalse();
  });

  it("shows how many drivers are waiting to be checked on the sync button (#1328)", () => {
    fixture.detectChanges();
    component.syncStatus.set({
      ...component.syncStatus()!,
      enabled: true,
      conflicts: [
        {
          local_id: "d1",
          local_name: "Dave",
          local_nickname: "Speedy",
          remote_name: "Dave",
          remote_nickname: "Dave",
          home_track: "",
          conflict_type: "NAME_COLLISION",
        },
      ],
    });
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#elo-sync-check-badge"),
    ).not.toBeNull();

    component.syncStatus.set({ ...component.syncStatus()!, conflicts: [] });
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#elo-sync-check-badge"),
    ).toBeNull();
  });

  it("should manage club sync config, USB export/import, and cloud sync", () => {
    fixture.detectChanges();

    component.openSyncModal();
    expect(component.showSyncModal()).toBeTrue();

    component.onSaveSyncConfig({
      enabled: true,
      cloud_enabled: false,
      hub_url: "",
      club_name: "Austin Club",
      location: "Track 1",
      auto_sync: true,
    });
    expect(mockService.updateSyncConfig).toHaveBeenCalled();
    expect(component.syncStatus()?.club_id).toBe("austin-club");

    component.onExportSyncBundle(true);
    expect(mockService.exportSyncBundle).toHaveBeenCalledWith(true, true);

    component.onImportSyncBundle({
      club_id: "austin-club",
      drivers: [],
      races: [],
    });
    expect(mockService.importSyncBundle).toHaveBeenCalled();

    component.onSyncNow(false);
    expect(mockService.syncNow).toHaveBeenCalledWith(false);
  });

  it("should default per-race to server last-run race when none viewed, then remember last viewed across mode/scope switches", () => {
    const multiRaceResponse: EloExplorerResponse = {
      ...mockExplorerResponse,
      races: [
        {
          race_id: "r2",
          race_name: "Enduro",
          real_count: 1,
          demo_count: 0,
          excluded: false,
          can_toggle_exclusion: true,
          last_raced: 3000,
          reset_at: 0,
        },
        {
          race_id: "r1",
          race_name: "Sprint GT3",
          real_count: 2,
          demo_count: 1,
          excluded: false,
          can_toggle_exclusion: true,
          last_raced: 2000,
          reset_at: 0,
        },
      ],
    };
    mockService.getExplorer.and.callFake((query: any) => {
      if (query.scope === "race") {
        return of({
          ...multiRaceResponse,
          scope: "race",
          demo: Boolean(query.demo),
          race_id: query.raceId || (query.demo ? "r1" : "r2"),
        });
      }
      return of({ ...multiRaceResponse, demo: Boolean(query.demo) });
    });

    fixture.detectChanges();
    expect(component.selectedRaceId()).toBe("");

    // First time selecting Per Race: sends empty raceId, server returns last-run real race r2.
    component.setScope("race");
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "race", demo: false, raceId: "" }),
    );
    expect(component.selectedRaceId()).toBe("r2");

    // User views r1 explicitly, switches to overall, toggles demo on and back off, then returns to Per Race.
    component.onRaceChange("r1");
    expect(component.selectedRaceId()).toBe("r1");
    component.setScope("overall");
    component.setDemoMode(true);
    expect(component.selectedRaceId()).toBe("");
    component.setDemoMode(false);
    expect(component.selectedRaceId()).toBe("r1");

    mockService.getExplorer.calls.reset();
    component.setScope("race");
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "race", demo: false, raceId: "r1" }),
    );
    expect(component.selectedRaceId()).toBe("r1");

    // Persist and revisit: defaults back to last viewed race r1.
    fixture.detectChanges();
    fixture.destroy();
    mockService.getExplorer.calls.reset();
    const revisit = TestBed.createComponent(EloExplorerComponent);
    revisit.detectChanges();
    expect(revisit.componentInstance.selectedRaceId()).toBe("r1");
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "race", raceId: "r1" }),
    );
    revisit.destroy();
  });

  it("should default season to server last-run season when none viewed, then remember last viewed season", () => {
    const multiSeasonResponse: EloExplorerResponse = {
      ...mockExplorerResponse,
      seasons: [
        {
          season_id: "s2",
          season_name: "2026 Spring",
          drops: 0,
          race_count: 1,
          reset_at: 0,
          last_raced: 4000,
        },
        {
          season_id: "s1",
          season_name: "2026 Winter",
          drops: 1,
          race_count: 2,
          reset_at: 0,
          last_raced: 2000,
        },
      ],
    };
    mockService.getExplorer.and.callFake((query: any) => {
      if (query.scope === "season") {
        return of({
          ...multiSeasonResponse,
          scope: "season",
          season_id: query.seasonId || "s2",
        });
      }
      return of(multiSeasonResponse);
    });

    fixture.detectChanges();
    expect(component.selectedSeasonId()).toBe("");

    // First time selecting Season: sends empty seasonId, server returns last-run season s2.
    component.setScope("season");
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "season", seasonId: "" }),
    );
    expect(component.selectedSeasonId()).toBe("s2");

    // User switches to s1, switches to overall, revisits, and selects Season again -> remembers s1.
    component.onSeasonChange("s1");
    component.setScope("overall");
    fixture.detectChanges();
    fixture.destroy();

    mockService.getExplorer.calls.reset();
    const revisit = TestBed.createComponent(EloExplorerComponent);
    revisit.detectChanges();
    revisit.componentInstance.setScope("season");
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "season", seasonId: "s1" }),
    );
    expect(revisit.componentInstance.selectedSeasonId()).toBe("s1");
    revisit.destroy();
  });

  it("should clear stale saved raceId from localStorage when deleted and fall back to last run race", () => {
    localStorage.setItem(
      ELO_EXPLORER_CONFIG_STORAGE_KEY,
      JSON.stringify({
        scope: "race",
        demoMode: false,
        selectedRaceId: "r_deleted",
        lastRealRaceId: "r_deleted",
      }),
    );
    mockService.getExplorer.and.callFake((query: any) =>
      of({
        ...mockExplorerResponse,
        scope: "race",
        race_id: query.raceId || "r1",
      }),
    );

    const secondFixture = TestBed.createComponent(EloExplorerComponent);
    const second = secondFixture.componentInstance;
    secondFixture.detectChanges();

    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "race", raceId: "r_deleted" }),
    );
    expect(mockService.getExplorer).toHaveBeenCalledWith(
      jasmine.objectContaining({ scope: "race", raceId: "" }),
    );
    expect(second.selectedRaceId()).toBe("r1");
    secondFixture.destroy();
  });
});
