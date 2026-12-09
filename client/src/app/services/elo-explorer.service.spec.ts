import {
  HttpClientTestingModule,
  HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { DataService } from "@app/data.service";
import { Season } from "@app/models/season";

import {
  EloExplorerResponse,
  EloExplorerService,
  EloSettingsPayload,
} from "./elo-explorer.service";

describe("EloExplorerService", () => {
  let service: EloExplorerService;
  let httpMock: HttpTestingController;

  const mockDataService = {
    serverUrl: "http://localhost:8080",
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        EloExplorerService,
        { provide: DataService, useValue: mockDataService },
      ],
    });
    service = TestBed.inject(EloExplorerService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("should query /api/history/drivers/ratings/explorer with full scope params", () => {
    const mockRes = { scope: "race", demo: true } as EloExplorerResponse;
    service
      .getExplorer({
        scope: "race",
        demo: true,
        raceId: "r1",
        kind: "driver",
        activeMonths: 6,
        ignoreReset: true,
        kFactor: 40,
      })
      .subscribe((res) => {
        expect(res).toEqual(mockRes);
      });

    const req = httpMock.expectOne(
      (r) =>
        r.url ===
          "http://localhost:8080/api/history/drivers/ratings/explorer" &&
        r.params.get("scope") === "race" &&
        r.params.get("demo") === "true" &&
        r.params.get("raceId") === "r1" &&
        r.params.get("kind") === "driver" &&
        r.params.get("activeMonths") === "6" &&
        r.params.get("ignoreReset") === "true" &&
        r.params.get("kFactor") === "40",
    );
    expect(req.request.method).toBe("GET");
    req.flush(mockRes);
  });

  it("should post season drafts to /explorer/season", () => {
    const season: Season = {
      name: "Winter",
      drops: 1,
      races: [],
      entity_id: "s1",
    };
    service.postSeasonExplorer(season, { kind: "driver" }).subscribe((res) => {
      expect(res.scope).toBe("season");
    });

    const req = httpMock.expectOne(
      (r) =>
        r.url ===
          "http://localhost:8080/api/history/drivers/ratings/explorer/season" &&
        r.params.get("kind") === "driver",
    );
    expect(req.request.method).toBe("POST");
    req.flush({ scope: "season" });
  });

  it("should get, update settings, reset ELO, preview matchups, and toggle exclusion", () => {
    const settings: EloSettingsPayload = {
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
    };

    service.getSettings().subscribe((s) => expect(s.k_factor).toBe(32));
    httpMock
      .expectOne("http://localhost:8080/api/history/drivers/ratings/settings")
      .flush(settings);

    service
      .updateSettings({ k_factor: 40 })
      .subscribe((s) => expect(s.k_factor).toBe(40));
    const putReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/settings",
    );
    expect(putReq.request.method).toBe("PUT");
    putReq.flush({ ...settings, k_factor: 40 });

    service
      .resetRatings({ scope: "overall", demo: false })
      .subscribe((s) => expect(s.overall_reset_at).toBe(1234));
    const resetReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/reset",
    );
    expect(resetReq.request.method).toBe("POST");
    resetReq.flush({ ...settings, overall_reset_at: 1234 });

    service
      .previewMatchups({
        scope: "overall",
        entrants: [
          { kind: "driver", id: "d1" },
          { kind: "driver", id: "d2" },
        ],
      })
      .subscribe((p) => expect(p.k_factor).toBe(32));
    const prevReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/preview",
    );
    expect(prevReq.request.method).toBe("POST");
    prevReq.flush({ k_factor: 32, entrants: [] });

    service
      .updateRaceRankingExclusion("race 1", true)
      .subscribe((res) => expect(res.excluded).toBeTrue());
    const exclReq = httpMock.expectOne(
      "http://localhost:8080/api/history/races/race%201/ranking-exclusion",
    );
    expect(exclReq.request.method).toBe("POST");
    expect(exclReq.request.body).toEqual({ exclude: true });
    exclReq.flush({ race_id: "race 1", excluded: true });
  });

  it("should convert audit rows into LiveDriverRating graph rows", () => {
    const graphRows = service.toGraphRows([
      {
        position: 1,
        kind: "driver",
        id: "d1",
        name: "Ann",
        rating: 1532.0,
        starting_rating: 1500.0,
        net_change: 32.0,
        races: 1,
        wins: 1,
        podiums: 1,
        last_change: 32.0,
        last_raced: 1000,
        provisional: true,
        peak_rating: 1532.0,
        peak_timestamp: 1000,
        lowest_rating: 1500.0,
        lowest_timestamp: 1000,
        best_gain: 32.0,
        best_gain_timestamp: 1000,
        worst_loss: 0,
        worst_loss_timestamp: 1000,
        biggest_upset_prob: 0.5,
        actual_matchup_wins: 1,
        expected_matchup_wins: 0.5,
        matchup_count: 1,
        history: [
          {
            timestamp: 1000,
            race_history_id: "h1",
            race_id: "r1",
            race_name: "Sprint",
            rank: 1,
            field_size: 2,
            pre_rating: 1500.0,
            delta: 32.0,
            rating: 1532.0,
            provisional: true,
            multiplier: 2,
          },
        ],
        h2h_records: [],
      },
    ]);

    expect(graphRows.length).toBe(1);
    expect(graphRows[0].live_rating).toBe(1532.0);
    expect(graphRows[0].history?.[0].race_id).toBe("h1");
    expect(graphRows[0].history?.[0].race_name).toBe("Sprint");
  });

  it("should call club sync endpoints (status, config, syncNow, export, import, relay)", () => {
    service.getSyncStatus().subscribe((s) => expect(s.club_id).toBe("austin"));
    httpMock
      .expectOne(
        "http://localhost:8080/api/history/drivers/ratings/sync/status",
      )
      .flush({ club_id: "austin", enabled: true });

    service
      .updateSyncConfig({
        enabled: true,
        cloud_enabled: true,
        hub_url: "https://hub.example.dev",
        club_name: "Austin",
        location: "Track 1",
        auto_sync: true,
      })
      .subscribe((s) => expect(s.enabled).toBeTrue());
    const putCfg = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/sync/config",
    );
    expect(putCfg.request.method).toBe("PUT");
    putCfg.flush({ club_id: "austin", club_name: "Austin", enabled: true });

    service.getSyncKey().subscribe((res) => expect(res.track_key).toBe("abc"));
    const keyReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/sync/key",
    );
    expect(keyReq.request.method).toBe("GET");
    keyReq.flush({ track_key: "abc" });

    service
      .answerSyncPerson("uid-a", "uid-b", true)
      .subscribe((st) => expect(st.club_id).toBe("austin"));
    const answerReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/sync/decisions",
    );
    expect(answerReq.request.method).toBe("POST");
    expect(answerReq.request.body).toEqual({
      uid_a: "uid-a",
      uid_b: "uid-b",
      same: true,
    });
    answerReq.flush({ club_id: "austin", conflicts: [] });

    service
      .getDriverClubId("d 1")
      .subscribe((v) => expect(v.uid).toBe("uid-a"));
    const idReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/sync/drivers/d%201",
    );
    expect(idReq.request.method).toBe("GET");
    idReq.flush({ driver_id: "d 1", uid: "uid-a", sync_enabled: true, links: [] });

    service
      .lookupClubPerson("uid-b")
      .subscribe((p) => expect(p.name).toBe("Alice"));
    const lookupReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/sync/people/uid-b",
    );
    expect(lookupReq.request.method).toBe("GET");
    lookupReq.flush({ uid: "uid-b", name: "Alice", nickname: "Ally", home_track: "", here: false });

    service
      .linkDriverClubId("d1", "uid-b")
      .subscribe((v) => expect(v.links.length).toBe(1));
    const linkReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/sync/drivers/d1/link",
    );
    expect(linkReq.request.method).toBe("POST");
    expect(linkReq.request.body).toEqual({ uid: "uid-b" });
    linkReq.flush({ driver_id: "d1", uid: "uid-a", sync_enabled: true, links: [{ uid: "uid-b" }] });

    service.syncNow(true).subscribe((r) => expect(r.added_races).toBe(2));
    const syncReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/sync/now",
    );
    expect(syncReq.request.body).toEqual({ push_all: true });
    syncReq.flush({ added_races: 2, pushed_races: 1 });

    service.exportSyncBundle(true, false).subscribe((b) => {
      expect(b.club_id).toBe("austin");
    });
    const expReq = httpMock.expectOne(
      "http://localhost:8080/api/history/drivers/ratings/sync/export",
    );
    expect(expReq.request.body).toEqual({
      export_all: true,
      mark_exported: false,
    });
    expReq.flush({ club_id: "austin", drivers: [], races: [] });

    service
      .importSyncBundle({ club_id: "austin", drivers: [], races: [] })
      .subscribe((r) => expect(r.skipped_duplicates).toBe(0));
    httpMock
      .expectOne(
        "http://localhost:8080/api/history/drivers/ratings/sync/import",
      )
      .flush({ skipped_duplicates: 0 });

    service
      .relaySyncBundle({ club_id: "austin", drivers: [], races: [] })
      .subscribe((r) => expect(r.pushed_races).toBe(0));
    httpMock
      .expectOne("http://localhost:8080/api/history/drivers/ratings/sync/relay")
      .flush({ pushed_races: 0 });
  });
});
