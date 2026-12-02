import {
  HttpClientTestingModule,
  HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { DataService } from "@app/data.service";

import {
  EloRankingsService,
  LiveRatingsResponse,
} from "./elo-rankings.service";

describe("EloRankingsService", () => {
  let service: EloRankingsService;
  let httpMock: HttpTestingController;
  let mockDataService: { serverUrl: string };

  beforeEach(() => {
    mockDataService = {
      serverUrl: "http://localhost:8080",
    };

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        EloRankingsService,
        { provide: DataService, useValue: mockDataService },
      ],
    });

    service = TestBed.inject(EloRankingsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  it("should fetch live ratings with cache-busting timestamp", () => {
    const mockResp: LiveRatingsResponse = {
      active_race: true,
      race_id: "r1",
      race_name: "Grand Prix",
      race_state: "RACING",
      is_demo: false,
      counts_for_rankings: true,
      has_started: true,
      k_factor: 32,
      start_rating: 1500,
      provisional_races: 5,
      provisional_multiplier: 2,
      rankings: [],
    };

    service.getLiveRatings(false).subscribe((res) => {
      expect(res).toEqual(mockResp);
    });

    const req = httpMock.expectOne((request) => {
      return (
        request.urlWithParams.includes("/api/history/drivers/ratings/live") &&
        request.urlWithParams.includes("isDemo=false") &&
        request.urlWithParams.includes("t=")
      );
    });

    expect(req.request.method).toBe("GET");
    req.flush(mockResp);
  });

  it("should return null on HTTP error", () => {
    let result: LiveRatingsResponse | null | undefined;
    service.getLiveRatings().subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne((request) =>
      request.urlWithParams.includes("/api/history/drivers/ratings/live"),
    );
    req.flush("Server Error", { status: 500, statusText: "Server Error" });

    expect(result).toBeNull();
  });

  it("should pass raceId query param and isolate in-flight requests by scope", () => {
    const mockOverall: LiveRatingsResponse = {
      active_race: true,
      race_id: "r1",
      scope_race_id: null,
      race_name: "Grand Prix",
      race_state: "RACING",
      is_demo: false,
      counts_for_rankings: true,
      has_started: true,
      k_factor: 32,
      start_rating: 1500,
      provisional_races: 5,
      provisional_multiplier: 2,
      rankings: [],
    };
    const mockScoped: LiveRatingsResponse = {
      ...mockOverall,
      scope_race_id: "r1",
    };

    let overallRes: LiveRatingsResponse | null | undefined;
    let scopedRes: LiveRatingsResponse | null | undefined;

    service.getLiveRatings(false).subscribe((r) => (overallRes = r));
    service.getLiveRatings(false, "r1").subscribe((r) => (scopedRes = r));

    const overallReq = httpMock.expectOne(
      (req) =>
        req.urlWithParams.includes("/api/history/drivers/ratings/live") &&
        !req.urlWithParams.includes("raceId="),
    );
    const scopedReq = httpMock.expectOne((req) =>
      req.urlWithParams.includes("raceId=r1"),
    );

    overallReq.flush(mockOverall);
    scopedReq.flush(mockScoped);

    expect(overallRes).toEqual(mockOverall);
    expect(scopedRes).toEqual(mockScoped);
  });
});
