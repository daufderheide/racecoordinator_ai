import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { LiveDriverRating } from "@app/services/elo-rankings.service";
import { TranslationService } from "@app/services/translation.service";

import { EloHistoryGraphComponent } from "./elo-history-graph.component";

describe("EloHistoryGraphComponent", () => {
  let component: EloHistoryGraphComponent;
  let fixture: ComponentFixture<EloHistoryGraphComponent>;

  const mockTranslationService = {
    translate: (key: string, params?: Record<string, unknown>) => {
      if (params) {
        return `${key}:${JSON.stringify(params)}`;
      }
      return key;
    },
  };

  function makeDriver(
    id: string,
    name: string,
    pos: number,
    historyRatings: Array<{
      raceId: string;
      raceName: string;
      ts: number;
      rating: number;
      live?: boolean;
    }>,
  ): LiveDriverRating {
    return {
      kind: "driver",
      id,
      name,
      pre_race_position: pos,
      live_position: pos,
      pre_race_rating: historyRatings[0]?.rating ?? 1500,
      live_rating: historyRatings[historyRatings.length - 1]?.rating ?? 1500,
      live_delta: 0,
      races: historyRatings.length,
      wins: 1,
      last_change: 0,
      last_raced: historyRatings[historyRatings.length - 1]?.ts ?? 0,
      provisional: false,
      in_current_race: true,
      group: 1,
      race_rank: pos,
      race_status: "RACING",
      heats_raced: 2,
      total_heats: 4,
      max_gain: 20,
      max_loss: -20,
      expected_rank: pos,
      matchups: [],
      history: historyRatings.map((h) => ({
        race_id: h.raceId,
        race_name: h.raceName,
        timestamp: h.ts,
        rating: h.rating,
        is_live: Boolean(h.live),
      })),
    };
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EloHistoryGraphComponent],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EloHistoryGraphComponent);
    component = fixture.componentInstance;
  });

  it("should render nothing when no rows have history points", () => {
    fixture.componentRef.setInput("rows", [makeDriver("d1", "Alice", 1, [])]);
    fixture.detectChanges();
    expect(component.hasData()).toBeFalse();
    expect(fixture.debugElement.query(By.css(".graphs-container"))).toBeNull();
  });

  it("should build chronological x-axis timeline with race names, dates, and live point", () => {
    const rows = [
      makeDriver("d1", "Alice", 1, [
        {
          raceId: "r1",
          raceName: "Sprint Heat",
          ts: 1700000000000,
          rating: 1516,
        },
        {
          raceId: "__live__",
          raceName: "Grand Prix Final",
          ts: 1700086400000,
          rating: 1532,
          live: true,
        },
      ]),
      makeDriver("d2", "Bob", 2, [
        {
          raceId: "r1",
          raceName: "Sprint Heat",
          ts: 1700000000000,
          rating: 1484,
        },
        {
          raceId: "r2",
          raceName: "Endurance Cup",
          ts: 1700043200000,
          rating: 1495,
        },
      ]),
    ];

    fixture.componentRef.setInput("rows", rows);
    fixture.detectChanges();

    expect(component.timeline().map((e) => e.raceId)).toEqual([
      "r1",
      "r2",
      "__live__",
    ]);
    expect(component.timeline()[0].primaryLabel).toContain("Sprint Heat");
    expect(component.timeline()[2].isLive).toBeTrue();

    const paths = fixture.debugElement.queryAll(By.css(".graph-path-elo"));
    expect(paths.length).toBe(2);
  });

  it("should toggle on click, isolate/restore on double click, and preview hidden series on hover", () => {
    const rows = [
      makeDriver("d1", "Alice", 1, [
        { raceId: "r1", raceName: "GP 1", ts: 1700000000000, rating: 1516 },
        { raceId: "r2", raceName: "GP 2", ts: 1700086400000, rating: 1530 },
      ]),
      makeDriver("d2", "Bob", 2, [
        { raceId: "r1", raceName: "GP 1", ts: 1700000000000, rating: 1484 },
        { raceId: "r2", raceName: "GP 2", ts: 1700086400000, rating: 1470 },
      ]),
    ];

    fixture.componentRef.setInput("rows", rows);
    fixture.detectChanges();

    const legendItems = fixture.debugElement.queryAll(By.css(".legend-item"));
    expect(legendItems.length).toBe(2);

    // Click toggles Bob off
    legendItems[1].triggerEventHandler("click", null);
    fixture.detectChanges();
    expect(component.isDriverVisible("driver:d2")).toBeFalse();
    expect(component.renderedSeries().length).toBe(1);

    // Hovering hidden Bob temporarily reveals and highlights Bob's line
    legendItems[1].triggerEventHandler("mouseenter", null);
    fixture.detectChanges();
    expect(component.renderedSeries().length).toBe(2);
    expect(component.hoveredDriverKey()).toBe("driver:d2");

    legendItems[1].triggerEventHandler("mouseleave", null);
    fixture.detectChanges();
    expect(component.renderedSeries().length).toBe(1);

    // Click toggles Bob back on so both are visible
    legendItems[1].triggerEventHandler("click", null);
    fixture.detectChanges();
    expect(component.renderedSeries().length).toBe(2);

    // Double-click isolates Alice, double-click again restores both
    legendItems[0].triggerEventHandler("dblclick", null);
    fixture.detectChanges();
    expect(component.renderedSeries().map((s) => s.key)).toEqual(["driver:d1"]);

    legendItems[0].triggerEventHandler("dblclick", null);
    fixture.detectChanges();
    expect(component.renderedSeries().length).toBe(2);
  });

  it("should show race name, date, and driver ratings in hover tooltip", () => {
    const rows = [
      makeDriver("d1", "Alice", 1, [
        { raceId: "r1", raceName: "GP 1", ts: 1700000000000, rating: 1516 },
        { raceId: "r2", raceName: "GP 2", ts: 1700086400000, rating: 1530 },
      ]),
    ];

    fixture.componentRef.setInput("rows", rows);
    fixture.detectChanges();

    const hitCols = fixture.debugElement.queryAll(By.css(".hit-column"));
    hitCols[1].triggerEventHandler("mouseenter", null);
    fixture.detectChanges();

    const tooltip = fixture.debugElement.query(By.css(".graph-tooltip"));
    expect(tooltip).toBeTruthy();
    expect(tooltip.nativeElement.textContent).toContain("GP 2");
    expect(tooltip.nativeElement.textContent).toContain("1530.0");
  });

  it("should auto-cap initial visible series to 6 and allow Show All / Top 6", () => {
    const rows = Array.from({ length: 8 }, (_, idx) =>
      makeDriver(`d${idx + 1}`, `Driver ${idx + 1}`, idx + 1, [
        {
          raceId: "r1",
          raceName: "Race 1",
          ts: 1700000000000,
          rating: 1520 - idx * 5,
        },
      ]),
    );

    fixture.componentRef.setInput("rows", rows);
    fixture.detectChanges();

    expect(component.renderedSeries().length).toBe(6);

    component.selectAllDrivers();
    fixture.detectChanges();
    expect(component.renderedSeries().length).toBe(8);

    component.selectTopDrivers();
    fixture.detectChanges();
    expect(component.renderedSeries().length).toBe(6);
  });

  it("should respect focusedKeys and emit raceSelected when a column is clicked", () => {
    const rows: LiveDriverRating[] = [
      makeDriver("d1", "Alice", 1, [
        { raceId: "r1", raceName: "GP 1", ts: 1700000000000, rating: 1520 },
      ]),
      makeDriver("d2", "Bob", 2, [
        { raceId: "r1", raceName: "GP 1", ts: 1700000000000, rating: 1480 },
      ]),
    ];

    fixture.componentRef.setInput("rows", rows);
    fixture.componentRef.setInput("focusedKeys", ["driver:d2"]);
    fixture.detectChanges();

    expect(component.renderedSeries().map((s) => s.key)).toEqual(["driver:d2"]);

    const selectedSpy = jasmine.createSpy("raceSelected");
    component.raceSelected.subscribe(selectedSpy);
    const hitCols = fixture.debugElement.queryAll(By.css(".hit-column"));
    hitCols[0].triggerEventHandler("click", null);
    expect(selectedSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({ raceId: "r1", raceName: "GP 1" }),
    );
  });

  it("should restore initialSelectedKeys and emit selectedKeysChange on legend interactions", () => {
    const rows: LiveDriverRating[] = [
      makeDriver("d1", "Alice", 1, [
        { raceId: "r1", raceName: "GP 1", ts: 1700000000000, rating: 1520 },
      ]),
      makeDriver("d2", "Bob", 2, [
        { raceId: "r1", raceName: "GP 1", ts: 1700000000000, rating: 1480 },
      ]),
    ];

    const changeSpy = jasmine.createSpy("selectedKeysChange");
    component.selectedKeysChange.subscribe(changeSpy);

    fixture.componentRef.setInput("rows", rows);
    fixture.componentRef.setInput("initialSelectedKeys", ["driver:d2"]);
    fixture.detectChanges();

    expect(component.renderedSeries().map((s) => s.key)).toEqual(["driver:d2"]);

    component.onLegendClick("driver:d1");
    fixture.detectChanges();
    expect(changeSpy).toHaveBeenCalledWith(["driver:d2", "driver:d1"]);

    component.selectTopDrivers();
    fixture.detectChanges();
    expect(changeSpy).toHaveBeenCalledWith(null);
  });
});
