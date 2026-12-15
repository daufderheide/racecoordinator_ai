import { CarStatRow } from "@app/models/car-stats";
import { DriverLabel } from "@app/models/driver-label";
import { LiveDriverRating } from "@app/services/elo-rankings.service";

import {
  CAR_SORTS,
  carCards,
  classFilters,
  DRIVER_SORTS,
  driverCards,
  labelFilters,
  overviewSignature,
  resolveImage,
  TEAM_SORTS,
  teamCards,
} from "./overview-cards.helper";

const label = (id: string, name: string, color: string): DriverLabel =>
  ({ entity_id: id, name, color }) as DriverLabel;

const rating = (
  kind: string,
  id: string,
  extra: Partial<LiveDriverRating> = {},
): LiveDriverRating =>
  ({
    kind,
    id,
    name: id,
    live_rating: 1548.4,
    live_position: 2,
    races: 7,
    wins: 3,
    last_raced: 123,
    ...extra,
  }) as LiveDriverRating;

const stat = (extra: Partial<CarStatRow>): CarStatRow =>
  ({
    key: "",
    label: "",
    races: 0,
    best_lap_time: 0,
    ...extra,
  }) as CarStatRow;

describe("overview-cards.helper", () => {
  describe("resolveImage", () => {
    it("returns empty for no url", () => {
      expect(resolveImage(undefined, "http://s")).toBe("");
      expect(resolveImage("", "http://s")).toBe("");
    });

    it("keeps absolute, data and blob urls", () => {
      expect(resolveImage("https://x/a.png", "http://s")).toBe(
        "https://x/a.png",
      );
      expect(resolveImage("http://x/a.png", "http://s")).toBe("http://x/a.png");
      expect(resolveImage("data:image/png;base64,AA", "http://s")).toBe(
        "data:image/png;base64,AA",
      );
      expect(resolveImage("blob:abc", "http://s")).toBe("blob:abc");
    });

    it("prefixes relative paths with the server url", () => {
      expect(resolveImage("/assets/a.png", "http://s")).toBe(
        "http://s/assets/a.png",
      );
      expect(resolveImage("assets/a.png", "http://s")).toBe(
        "http://s/assets/a.png",
      );
      expect(resolveImage("assets/a.png", "")).toBe("/assets/a.png");
    });
  });

  describe("sorts", () => {
    it("lists the sort ids per page", () => {
      expect(DRIVER_SORTS.map((s) => s.id)).toEqual(["name", "elo", "last"]);
      expect(TEAM_SORTS.map((s) => s.id)).toEqual(["name", "elo"]);
      expect(CAR_SORTS.map((s) => s.id)).toEqual(["name", "races", "best"]);
    });

    it("sorts best lap low first", () => {
      expect(CAR_SORTS.find((s) => s.id === "best")?.asc).toBeTrue();
      expect(CAR_SORTS.find((s) => s.id === "races")?.asc).toBeFalsy();
    });
  });

  describe("labelFilters", () => {
    it("makes one filter per label with its colour", () => {
      expect(
        labelFilters([label("l1", "Kids", "#f00"), label("l2", "Pro", "#0f0")]),
      ).toEqual([
        { id: "l1", label: "Kids", color: "#f00" },
        { id: "l2", label: "Pro", color: "#0f0" },
      ]);
    });
  });

  describe("classFilters", () => {
    it("lists distinct classes, sorted, skipping empty ones", () => {
      const cars = [
        { entity_id: "1", name: "a", carClass: "GT" },
        { entity_id: "2", name: "b", carClass: "F1" },
        { entity_id: "3", name: "c", carClass: "GT" },
        { entity_id: "4", name: "d" },
        { entity_id: "5", name: "e", carClass: "" },
      ];
      expect(classFilters(cars)).toEqual([
        { id: "F1", label: "F1" },
        { id: "GT", label: "GT" },
      ]);
    });
  });

  describe("driverCards", () => {
    const labels = [label("l1", "Kids", "#f00")];

    it("builds a card with rating stats, rank and labels", () => {
      const [card] = driverCards(
        [
          {
            entity_id: "d1",
            name: "Ann",
            nickname: "Speedy",
            avatarUrl: "/a.png",
            labelIds: ["l1", "missing"],
          },
        ],
        labels,
        [rating("driver", "d1"), rating("team", "d1", { live_rating: 9 })],
        "http://s",
      );
      expect(card.id).toBe("d1");
      expect(card.name).toBe("Ann");
      expect(card.sub).toBe("Speedy");
      expect(card.image).toBe("http://s/a.png");
      expect(card.chips).toEqual([{ text: "Kids", color: "#f00" }]);
      expect(card.stats).toEqual([
        { labelKey: "OV_STAT_ELO", value: "1548" },
        { labelKey: "OV_STAT_RACES", value: "7" },
        { labelKey: "OV_STAT_WINS", value: "3" },
      ]);
      expect(card.rank).toBe(2);
      expect(card.filterKeys).toEqual(["l1", "missing"]);
      expect(card.sortValues).toEqual({ name: "Ann", elo: 1548.4, last: 123 });
    });

    it("leaves unrated drivers without stats and sorts them last", () => {
      const [card] = driverCards(
        [{ entity_id: "d2", name: "Bob" }],
        labels,
        [rating("team", "d2")],
        "",
      );
      expect(card.sub).toBe("");
      expect(card.image).toBe("");
      expect(card.stats).toEqual([]);
      expect(card.rank).toBeUndefined();
      expect(card.filterKeys).toEqual([]);
      expect(card.sortValues).toEqual({ name: "Bob", elo: -1, last: 0 });
    });
  });

  describe("teamCards", () => {
    const drivers = [
      { entity_id: "d1", name: "Ann", avatarUrl: "/a.png" },
      { entity_id: "d2", name: "Bob" },
    ];

    it("lists the members by name and avatar", () => {
      const [card] = teamCards(
        [
          {
            entity_id: "t1",
            name: "Red",
            driverIds: ["d1", "gone", "d2"],
            labelIds: ["l1"],
          },
        ],
        drivers,
        [label("l1", "Kids", "#f00")],
        [rating("team", "t1", { live_position: 1 })],
        "http://s",
      );
      expect(card.sub).toBe("Ann, Bob");
      expect(card.members).toEqual(["http://s/a.png", ""]);
      expect(card.chips).toEqual([{ text: "Kids", color: "#f00" }]);
      expect(card.stats.map((s) => s.labelKey)).toEqual([
        "OV_STAT_ELO",
        "OV_STAT_RACES",
      ]);
      expect(card.rank).toBe(1);
      expect(card.filterKeys).toEqual(["l1"]);
      expect(card.sortValues).toEqual({ name: "Red", elo: 1548.4 });
    });

    it("shows at most six member avatars", () => {
      const many = Array.from({ length: 8 }, (_, i) => ({
        entity_id: `d${i}`,
        name: `D${i}`,
      }));
      const [card] = teamCards(
        [
          {
            entity_id: "t",
            name: "Big",
            driverIds: many.map((d) => d.entity_id),
          },
        ],
        many,
        [],
        [],
        "",
      );
      expect(card.members?.length).toBe(6);
      expect(card.sub.split(", ").length).toBe(8);
      expect(card.stats).toEqual([]);
      expect(card.sortValues["elo"]).toBe(-1);
    });
  });

  describe("carCards", () => {
    it("builds sub text, part chips and stats by entity id", () => {
      const [card] = carCards(
        [
          {
            entity_id: "c1",
            name: "Porsche",
            brand: "Scalextric",
            carClass: "GT",
            scale: "1/32",
            motor: "Flat 6",
            tyres: "Urethane",
          },
        ],
        [stat({ key: "c1", races: 4, best_lap_time: 5.1234 })],
        "",
      );
      expect(card.sub).toBe("Scalextric · GT · 1/32");
      expect(card.chips).toEqual([{ text: "Flat 6" }, { text: "Urethane" }]);
      expect(card.stats).toEqual([
        { labelKey: "OV_STAT_RACES", value: "4" },
        { labelKey: "OV_STAT_BEST", value: "5.123" },
      ]);
      expect(card.filterKeys).toEqual(["GT"]);
      expect(card.sortValues).toEqual({
        name: "Porsche",
        races: 4,
        best: 5.1234,
      });
    });

    it("matches stats by name and shows a dash without a best lap", () => {
      const [card] = carCards(
        [{ entity_id: "c2", name: "Mini" }],
        [stat({ key: "other", label: "Mini", races: 2, best_lap_time: 0 })],
        "",
      );
      expect(card.sub).toBe("");
      expect(card.chips).toEqual([]);
      expect(card.stats[1]).toEqual({ labelKey: "OV_STAT_BEST", value: "—" });
      expect(card.filterKeys).toEqual([]);
      expect(card.sortValues["best"]).toBe(Number.MAX_SAFE_INTEGER);
    });

    it("leaves unraced cars without stats", () => {
      const [card] = carCards([{ entity_id: "c3", name: "New" }], [], "");
      expect(card.stats).toEqual([]);
      expect(card.sortValues["races"]).toBe(0);
    });
  });

  describe("overviewSignature", () => {
    it("changes when a name, picture or label changes", () => {
      const base = [{ entity_id: "a", name: "A" }];
      const sig = overviewSignature(base);
      expect(overviewSignature([{ entity_id: "a", name: "A" }])).toBe(sig);
      expect(overviewSignature([{ entity_id: "a", name: "B" }])).not.toBe(sig);
      expect(
        overviewSignature([{ entity_id: "a", name: "A", avatarUrl: "x" }]),
      ).not.toBe(sig);
      expect(
        overviewSignature([{ entity_id: "a", name: "A", labelIds: ["l"] }]),
      ).not.toBe(sig);
      expect(
        overviewSignature([...base, { entity_id: "b", name: "B" }]),
      ).not.toBe(sig);
    });
  });
});
