import {
  Season,
  SeasonRaceRecord,
  SeasonStandingItem,
} from "@app/models/season";
import { TranslationService } from "@app/services/translation.service";

import {
  createSeasonCardNav,
  isRaceRowOpen,
  raceExpanderKey,
  SEASON_CARD_NAV_GROUPS,
  SEASON_RACES_CARD,
  SEASON_SETTINGS_CARD,
  SEASON_STANDINGS_CARD,
  seasonNavOptions,
  seasonRacesSummary,
  seasonSettingsSummary,
  seasonStandingsSummary,
  toggleRaceRow,
} from "./season-editor-cards.helper";

describe("season-editor-cards.helper", () => {
  const t = {
    translate: (k: string, p?: Record<string, unknown>) =>
      p ? `${k}(${Object.values(p).join("|")})` : k,
  } as unknown as TranslationService;

  const season = (init: Partial<Season>) =>
    ({ name: "S", drops: 0, ...init }) as Season;
  const race = (init: Partial<SeasonRaceRecord> = {}) =>
    ({
      race_id: "r1",
      race_name: "R",
      timestamp: 100,
      driver_results: [],
      ...init,
    }) as SeasonRaceRecord;
  const standing = (driver_name: string, net_points: number) =>
    ({ driver_name, net_points }) as SeasonStandingItem;

  beforeEach(() => localStorage.removeItem("season_editor_cards"));
  afterEach(() => localStorage.removeItem("season_editor_cards"));

  it("has one Season band with Settings, Standings and Races", () => {
    expect(SEASON_CARD_NAV_GROUPS.length).toBe(1);
    expect(SEASON_CARD_NAV_GROUPS[0].labelKey).toBe("SE_GROUP_SEASON");
    expect(SEASON_CARD_NAV_GROUPS[0].sections).toEqual([
      { id: SEASON_SETTINGS_CARD, titleKey: "SE_CARD_SETTINGS" },
      { id: SEASON_STANDINGS_CARD, titleKey: "SE_CARD_STANDINGS" },
      { id: SEASON_RACES_CARD, titleKey: "SM_RACES" },
    ]);
  });

  it("creates the menu from those cards", () => {
    const nav = createSeasonCardNav(t);
    expect(nav.sectionIds()).toEqual([
      "season-settings-card",
      "season-standings-card",
      "season-races-card",
    ]);
    expect(nav.activeSectionId).toBe(SEASON_SETTINGS_CARD);
    expect(nav.groups[0].items[2].label).toBe("SM_RACES");
  });

  describe("seasonSettingsSummary", () => {
    it("says every race counts without drops", () => {
      expect(seasonSettingsSummary(t, season({ drops: 0 }))).toBe(
        "SE_SUMMARY_NO_DROPS",
      );
    });

    it("treats negative, missing and invalid drops as none", () => {
      expect(seasonSettingsSummary(t, season({ drops: -2 }))).toBe(
        "SE_SUMMARY_NO_DROPS",
      );
      expect(seasonSettingsSummary(t, season({ drops: NaN }))).toBe(
        "SE_SUMMARY_NO_DROPS",
      );
      expect(seasonSettingsSummary(t, undefined as unknown as Season)).toBe(
        "SE_SUMMARY_NO_DROPS",
      );
    });

    it("uses the singular for one drop", () => {
      expect(seasonSettingsSummary(t, season({ drops: 1 }))).toBe(
        "SE_SUMMARY_DROP_ONE",
      );
    });

    it("counts several drops, rounding a fraction down", () => {
      expect(seasonSettingsSummary(t, season({ drops: 2 }))).toBe(
        "SE_SUMMARY_DROPS(2)",
      );
      expect(seasonSettingsSummary(t, season({ drops: 3.7 }))).toBe(
        "SE_SUMMARY_DROPS(3)",
      );
      expect(
        seasonSettingsSummary(t, season({ drops: "2" as unknown as number })),
      ).toBe("SE_SUMMARY_DROPS(2)");
    });
  });

  describe("seasonStandingsSummary", () => {
    it("says no races run without standings", () => {
      expect(seasonStandingsSummary(t, [])).toBe("SE_SUMMARY_NO_RACES");
    });

    it("uses the singular for one driver", () => {
      expect(seasonStandingsSummary(t, [standing("Jamie", 86)])).toBe(
        "SE_SUMMARY_STANDINGS_ONE(1|Jamie|86)",
      );
    });

    it("names the leader with points rounded to two decimals", () => {
      expect(
        seasonStandingsSummary(t, [
          standing("Jamie", 86.4567),
          standing("Sam", 70),
        ]),
      ).toBe("SE_SUMMARY_STANDINGS(2|Jamie|86.46)");
    });

    it("shows zero points when the leader's points are missing", () => {
      expect(
        seasonStandingsSummary(t, [
          standing("Jamie", undefined as unknown as number),
        ]),
      ).toBe("SE_SUMMARY_STANDINGS_ONE(1|Jamie|0)");
    });
  });

  describe("seasonRacesSummary", () => {
    it("says no races run for an empty or missing list", () => {
      expect(seasonRacesSummary(t, season({ races: [] }))).toBe(
        "SE_SUMMARY_NO_RACES",
      );
      expect(seasonRacesSummary(t, season({}))).toBe("SE_SUMMARY_NO_RACES");
      expect(seasonRacesSummary(t, undefined as unknown as Season)).toBe(
        "SE_SUMMARY_NO_RACES",
      );
    });

    it("uses the singular for one race", () => {
      expect(seasonRacesSummary(t, season({ races: [race()] }))).toBe(
        "SE_SUMMARY_RACE_ONE(1)",
      );
    });

    it("counts races and leaves out demos when there are none", () => {
      expect(seasonRacesSummary(t, season({ races: [race(), race({})] }))).toBe(
        "SE_SUMMARY_RACES(2)",
      );
    });

    it("adds one demo race", () => {
      expect(
        seasonRacesSummary(
          t,
          season({ races: [race(), race({ is_demo: true })] }),
        ),
      ).toBe("SE_SUMMARY_RACES(2) · SE_SUMMARY_DEMO_ONE(1)");
    });

    it("counts several demo races", () => {
      expect(
        seasonRacesSummary(
          t,
          season({
            races: [
              race({ is_demo: true }),
              race({ is_demo: true }),
              race({ is_demo: false }),
            ],
          }),
        ),
      ).toBe("SE_SUMMARY_RACES(3) · SE_SUMMARY_DEMOS(2)");
    });
  });

  describe("race rows", () => {
    it("builds the key from race id, timestamp and index", () => {
      expect(raceExpanderKey(race({ race_id: "a", timestamp: 5 }), 2)).toBe(
        "a_5_2",
      );
    });

    it("fills in a missing race id and timestamp", () => {
      expect(
        raceExpanderKey(
          race({ race_id: "", timestamp: 0 as unknown as number }),
          0,
        ),
      ).toBe("race__0");
    });

    it("toggles a row by race and index", () => {
      const open = new Set<string>();
      const r = race({ race_id: "a", timestamp: 5 });
      toggleRaceRow(open, r, 1);
      expect(open.has("a_5_1")).toBeTrue();
      expect(isRaceRowOpen(open, r, 1)).toBeTrue();
      expect(isRaceRowOpen(open, r, 0)).toBeFalse();
      toggleRaceRow(open, r, 1);
      expect(open.size).toBe(0);
      expect(isRaceRowOpen(open, r, 1)).toBeFalse();
    });

    it("uses index 0 when none is given", () => {
      const open = new Set<string>();
      const r = race({ race_id: "a", timestamp: 5 });
      toggleRaceRow(open, r);
      expect(open.has("a_5_0")).toBeTrue();
      expect(isRaceRowOpen(open, r)).toBeTrue();
    });

    it("toggles and checks a row by a plain key", () => {
      const open = new Set<string>();
      toggleRaceRow(open, "k");
      expect(isRaceRowOpen(open, "k")).toBeTrue();
      toggleRaceRow(open, "k");
      expect(isRaceRowOpen(open, "k")).toBeFalse();
    });

    it("counts a row open when its race id alone is remembered", () => {
      const open = new Set<string>(["a"]);
      expect(isRaceRowOpen(open, race({ race_id: "a" }), 3)).toBeTrue();
      expect(isRaceRowOpen(open, race({ race_id: "b" }), 3)).toBeFalse();
    });

    it("never matches an empty race id", () => {
      const open = new Set<string>([""]);
      expect(isRaceRowOpen(open, race({ race_id: "" }), 0)).toBeFalse();
    });
  });

  describe("seasonNavOptions", () => {
    it("exposes searchable options for settings, standings, and races cards", () => {
      const nav = createSeasonCardNav(t);
      expect(nav.options).toEqual(seasonNavOptions(t));
      expect(nav.options.map((o) => o.id)).toEqual([
        "season-drops",
        "btn-add-race",
        "season-editor-standings",
        "season-editor-breakdown",
      ]);
    });
  });
});
