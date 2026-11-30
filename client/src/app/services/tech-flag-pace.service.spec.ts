import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { DataService } from "@app/data.service";

import { paceBaselineKey, TechFlagPaceService } from "./tech-flag-pace.service";

describe("TechFlagPaceService (#1262)", () => {
  let service: TechFlagPaceService;
  let http: HttpTestingController;
  const URL = "http://srv/api/races/current/pace-baselines";

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: DataService, useValue: { getBaseUrl: () => "http://srv" } },
      ],
    });
    service = TestBed.inject(TechFlagPaceService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it("loads the baselines once per race, by driver id", () => {
    const seen: number[] = [];
    service.baselines$.subscribe((m) => seen.push(m.size));
    service.load("gt:1");
    service.load("gt:1");
    http.expectOne(URL).flush([
      { driver_id: "d1", races: 4, median_lap_time: 6.1, best_lap_time: 5.9 },
      { driver_id: "", races: 1, median_lap_time: 6, best_lap_time: 6 },
    ]);
    expect(service.baselines.get("d1")?.races).toBe(4);
    expect(service.baselines.size).toBe(1);
    expect(seen).toEqual([0, 1]);

    // Another race loads again.
    service.load("gt:2");
    http.expectOne(URL).flush([]);
    expect(service.baselines.size).toBe(0);
  });

  it("tries again after an error, and ignores an empty key", () => {
    service.load(null);
    service.load("gt:1");
    http.expectOne(URL).flush("no", { status: 500, statusText: "Error" });
    service.load("gt:1");
    http.expectOne(URL).flush([]);
  });

  it("makes a key from the race and its start", () => {
    expect(paceBaselineKey({ entity_id: "gt", start_time_millis: 5 })).toBe(
      "gt:5",
    );
    expect(paceBaselineKey({ entity_id: "gt" })).toBe("gt:");
    expect(paceBaselineKey(null)).toBeNull();
  });
});
