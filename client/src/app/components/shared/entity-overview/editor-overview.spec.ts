import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, Params } from "@angular/router";
import { of, Subject, throwError } from "rxjs";
import { DataService } from "@app/data.service";
import { EloRankingsService } from "@app/services/elo-rankings.service";

import { EditorOverview, EditorOverviewHooks } from "./editor-overview";
import { OverviewCard } from "./entity-overview.component";

describe("EditorOverview", () => {
  let hooks: jasmine.SpyObj<Required<EditorOverviewHooks>>;
  let signature: string;

  const card = (id: string): OverviewCard => ({
    id,
    name: id,
    sub: "",
    image: "",
    chips: [],
    stats: [],
    filterKeys: [],
    sortValues: {},
  });

  function makeHooks(): jasmine.SpyObj<Required<EditorOverviewHooks>> {
    return {
      select: jasmine.createSpy("select"),
      add: jasmine.createSpy("add"),
      cards: jasmine.createSpy("cards").and.callFake(() => [card("a")]),
      signature: jasmine.createSpy("signature").and.callFake(() => signature),
      changed: jasmine.createSpy("changed"),
      filters: jasmine
        .createSpy("filters")
        .and.returnValue([{ id: "f", label: "F" }]),
      sorts: [{ id: "name", labelKey: "OV_SORT_NAME" }],
    } as any;
  }

  function build(
    params: Params | null,
    opts: { ratings?: boolean; carStats?: boolean } = {},
    providers: any[] = [],
  ): EditorOverview {
    TestBed.configureTestingModule({
      providers: [
        ...(params
          ? [
              {
                provide: ActivatedRoute,
                useValue: {
                  snapshot: { queryParamMap: convertToParamMap(params) },
                },
              },
            ]
          : []),
        ...providers,
      ],
    });
    return TestBed.runInInjectionContext(() => new EditorOverview(hooks, opts));
  }

  beforeEach(() => {
    signature = "s1";
    hooks = makeHooks();
  });

  describe("show", () => {
    it("shows the overview on a plain route", () => {
      expect(build({}).show).toBeTrue();
    });

    it("hides it when the route has an id", () => {
      expect(build({ id: "d1" }).show).toBeFalse();
    });

    it("hides it for isNew=true", () => {
      expect(build({ isNew: "true" }).show).toBeFalse();
    });

    it("hides it for edit=true", () => {
      expect(build({ edit: "true" }).show).toBeFalse();
    });

    it("keeps it for isNew/edit not true", () => {
      expect(build({ isNew: "false", edit: "0" }).show).toBeTrue();
    });

    it("shows it without a route (outside an injection context)", () => {
      const o = new EditorOverview(hooks);
      expect(o.show).toBeTrue();
      expect(o.ratings).toEqual([]);
    });

    it("shows it when no ActivatedRoute is provided", () => {
      expect(build(null).show).toBeTrue();
    });
  });

  describe("cards", () => {
    it("memoises the cards until the signature changes", () => {
      const o = build({});
      const first = o.cards();
      expect(o.cards()).toBe(first);
      expect(hooks.cards).toHaveBeenCalledTimes(1);
      expect(hooks.cards).toHaveBeenCalledWith(o);

      signature = "s2";
      const second = o.cards();
      expect(second).not.toBe(first);
      expect(hooks.cards).toHaveBeenCalledTimes(2);
    });

    it("back() rebuilds the cards", () => {
      const o = build({});
      o.cards();
      o.back();
      o.cards();
      expect(hooks.cards).toHaveBeenCalledTimes(2);
    });

    it("passes filters and sorts through", () => {
      const o = build({});
      expect(o.filters()).toEqual([{ id: "f", label: "F" }]);
      expect(o.sorts).toEqual([{ id: "name", labelKey: "OV_SORT_NAME" }]);
    });

    it("defaults filters and sorts to empty", () => {
      const o = new EditorOverview({
        select: () => {},
        add: () => {},
        cards: () => [],
        signature: () => "",
      });
      expect(o.filters()).toEqual([]);
      expect(o.sorts).toEqual([]);
    });
  });

  describe("navigation", () => {
    it("open hides the overview and selects the id", () => {
      const o = build({});
      o.open("d7");
      expect(o.show).toBeFalse();
      expect(hooks.select).toHaveBeenCalledWith("d7");
    });

    it("create hides the overview and adds a new item", () => {
      const o = build({});
      o.create();
      expect(o.show).toBeFalse();
      expect(hooks.add).toHaveBeenCalled();
    });

    it("back shows the overview again", () => {
      const o = build({ id: "x" });
      o.back();
      expect(o.show).toBeTrue();
    });
  });

  describe("ratings", () => {
    it("loads ratings, clears the cache and reports a change", () => {
      const live = new Subject<any>();
      const elo = { getLiveRatings: jasmine.createSpy().and.returnValue(live) };
      const o = build({}, { ratings: true }, [
        { provide: EloRankingsService, useValue: elo },
      ]);
      expect(elo.getLiveRatings).toHaveBeenCalledWith(false);
      o.cards();
      live.next({ rankings: [{ id: "d1" }] });
      expect(o.ratings).toEqual([{ id: "d1" }] as any);
      expect(hooks.changed).toHaveBeenCalled();
      o.cards();
      expect(hooks.cards).toHaveBeenCalledTimes(2);
    });

    it("uses no ratings when loading fails", () => {
      const elo = {
        getLiveRatings: () => throwError(() => new Error("offline")),
      };
      const o = build({}, { ratings: true }, [
        { provide: EloRankingsService, useValue: elo },
      ]);
      expect(o.ratings).toEqual([]);
      expect(hooks.changed).toHaveBeenCalled();
    });

    it("does not load ratings unless asked", () => {
      const elo = { getLiveRatings: jasmine.createSpy() };
      build({}, {}, [{ provide: EloRankingsService, useValue: elo }]);
      expect(elo.getLiveRatings).not.toHaveBeenCalled();
    });
  });

  describe("car stats", () => {
    it("loads stats per car", () => {
      const rows = [{ key: "c1", races: 3 }];
      const data = {
        getCarStatistics: jasmine.createSpy().and.returnValue(of(rows)),
      };
      const o = build({}, { carStats: true }, [
        { provide: DataService, useValue: data },
      ]);
      expect(data.getCarStatistics).toHaveBeenCalledWith({
        groupBy: "car",
        isDemo: false,
      });
      expect(o.carStats).toEqual(rows as any);
      expect(hooks.changed).toHaveBeenCalled();
    });

    it("uses no stats for a non-array answer", () => {
      const data = { getCarStatistics: () => of({ bad: true }) };
      const o = build({}, { carStats: true }, [
        { provide: DataService, useValue: data },
      ]);
      expect(o.carStats).toEqual([]);
    });

    it("uses no stats when loading fails", () => {
      const data = {
        getCarStatistics: () => throwError(() => new Error("down")),
      };
      const o = build({}, { carStats: true }, [
        { provide: DataService, useValue: data },
      ]);
      expect(o.carStats).toEqual([]);
    });
  });
});
