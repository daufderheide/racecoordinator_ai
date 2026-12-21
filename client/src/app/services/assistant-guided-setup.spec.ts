import {
  applyGuidedChoice,
  buildCarChanges,
  buildGuidedSummary,
  buildRaceChanges,
  buildTrackChanges,
  detectGuidedSetupIntent,
  detectGuidedSetupTopic,
  getGuidedSteps,
  GUIDED_FLOW_PAGES,
  guidedFlowReviews,
  initialGuidedAnswers,
  isGuidedStepAnswered,
  metresToFeet,
  suggestedRaceEnd,
  suggestedRaceWin,
} from "./assistant-guided-setup";

const valueOf = (changes: { path: string; value: any }[], path: string) =>
  changes.find((c) => c.path === path)?.value;

describe("assistant guided setup", () => {
  describe("detectGuidedSetupIntent", () => {
    it("starts the race flow for plain set-up requests", () => {
      expect(detectGuidedSetupIntent("I want to set up a new race")).toBe(
        "race",
      );
      expect(
        detectGuidedSetupIntent(
          "I'd like to set up a practice session for myself",
        ),
      ).toBe("race");
      expect(detectGuidedSetupIntent("Create a race")).toBe("race");
      expect(detectGuidedSetupIntent("new race please")).toBe("race");
      expect(detectGuidedSetupIntent("Ik wil een nieuwe race")).toBe("race");
      expect(detectGuidedSetupIntent("Neues Rennen anlegen")).toBe("race");
    });

    it("starts the track flow for plain track requests", () => {
      expect(detectGuidedSetupIntent("Set up my track")).toBe("track");
      expect(detectGuidedSetupIntent("add a new track")).toBe("track");
      expect(detectGuidedSetupIntent("nieuwe baan maken")).toBe("track");
    });

    it("leaves questions and detailed requests to the AI", () => {
      expect(detectGuidedSetupIntent("How do I set up a new race?")).toBeNull();
      expect(detectGuidedSetupIntent("What is a race?")).toBeNull();
      expect(
        detectGuidedSetupIntent("Create a race with 10 minute heats"),
      ).toBeNull();
      expect(detectGuidedSetupIntent("Create a race named Foo")).toBeNull();
      expect(detectGuidedSetupIntent("Add a driver to the race")).toBeNull();
      expect(detectGuidedSetupIntent("")).toBeNull();
    });
  });

  describe("detectGuidedSetupTopic", () => {
    it("recognises set-up questions too, for the offer under an answer", () => {
      expect(detectGuidedSetupTopic("How do I set up a new race?")).toBe(
        "race",
      );
      expect(detectGuidedSetupTopic("How do I make a practice race?")).toBe(
        "race",
      );
      expect(detectGuidedSetupTopic("How do I set up my track?")).toBe("track");
      expect(detectGuidedSetupTopic("Create a race with 10 minute heats")).toBe(
        "race",
      );
    });

    it("recognises slotcar, lap counter and group questions", () => {
      expect(detectGuidedSetupTopic("How do I add a new slot car?")).toBe(
        "car",
      );
      expect(detectGuidedSetupIntent("add my slotcar")).toBe("car");
      expect(detectGuidedSetupTopic("How do I connect my Arduino?")).toBe(
        "hardware",
      );
      expect(detectGuidedSetupIntent("set up my lap counter")).toBe("hardware");
      expect(detectGuidedSetupTopic("I have 20 drivers and 4 lanes")).toBe(
        "race",
      );
      expect(
        detectGuidedSetupTopic("How do I split drivers into groups?"),
      ).toBe("race");
    });

    it("recognises lap problems, first race night, seasons and teams", () => {
      expect(detectGuidedSetupIntent("my laps are not counting")).toBe("laps");
      expect(detectGuidedSetupTopic("Why are laps counted twice?")).toBe(
        "laps",
      );
      expect(detectGuidedSetupTopic("I get double laps")).toBe("laps");
      expect(detectGuidedSetupTopic("How do I get started?")).toBe(
        "firstnight",
      );
      expect(detectGuidedSetupIntent("help with my first race night")).toBe(
        "firstnight",
      );
      expect(detectGuidedSetupTopic("How do I set up a season?")).toBe(
        "season",
      );
      expect(detectGuidedSetupIntent("start a new championship")).toBe(
        "season",
      );
      expect(detectGuidedSetupTopic("How do I make a team?")).toBe("team");
    });

    it("ignores other topics", () => {
      expect(detectGuidedSetupTopic("How does drift time work?")).toBeNull();
      expect(detectGuidedSetupTopic("Add a driver to the race")).toBeNull();
      expect(detectGuidedSetupTopic("")).toBeNull();
    });
  });

  describe("race steps", () => {
    it("asks kind, end, winner, extras, name and shows a summary", () => {
      const steps = getGuidedSteps("race", initialGuidedAnswers("race"));
      expect(steps.map((s) => s.id)).toEqual([
        "kind",
        "end",
        "win",
        "groups",
        "extras",
        "name",
        "summary",
      ]);
      expect(steps[4].kind).toBe("toggles");
    });

    it("skips heat questions and the ranking switch for practice", () => {
      const answers = applyGuidedChoice(
        "race",
        initialGuidedAnswers("race"),
        "kind",
        "practice",
      );
      const steps = getGuidedSteps("race", answers);
      expect(steps.map((s) => s.id)).toEqual([
        "kind",
        "format",
        "session",
        "extras",
        "name",
        "summary",
      ]);
      expect(steps[3].options.map((o) => o.key)).not.toContain("rank");
    });

    it("pre-selects fitting answers when the kind changes", () => {
      let answers = applyGuidedChoice("race", {}, "kind", "endurance");
      expect(answers["end"]).toBe("T60");
      expect(answers["win"]).toBe("LAP_COUNT");
      answers = applyGuidedChoice("race", answers, "end", "L20");
      expect(answers["win"]).toBe("TOTAL_TIME");
      expect(suggestedRaceEnd("fun")).toBe("L10");
      expect(suggestedRaceEnd(undefined)).toBe("T5");
      expect(suggestedRaceWin(undefined)).toBe("LAP_COUNT");
    });

    it("marks the suggested option and knows when a step is answered", () => {
      const answers = applyGuidedChoice("race", {}, "kind", "club");
      const end = getGuidedSteps("race", answers)[1];
      expect(end.options.find((o) => o.suggested)?.key).toBe("T5");
      expect(isGuidedStepAnswered(end, answers)).toBeTrue();
      expect(isGuidedStepAnswered(end, {})).toBeFalse();
      const name = getGuidedSteps("race", answers)[5];
      expect(isGuidedStepAnswered(name, answers)).toBeTrue();
    });
  });

  describe("groups", () => {
    it("asks how groups work only when there is more than one group", () => {
      const one = { ...initialGuidedAnswers("race"), kind: "club" };
      expect(getGuidedSteps("race", one).map((s) => s.id)).not.toContain(
        "groupopts",
      );
      const three = { ...one, groups: "3" };
      const steps = getGuidedSteps("race", three);
      const opts = steps.find((s) => s.id === "groupopts")!;
      expect(opts.kind).toBe("toggles");
      expect(opts.options.map((o) => o.key)).toEqual([
        "balance",
        "rotate",
        "emptylanes",
      ]);
      expect(
        steps.find((s) => s.id === "groups")?.options[0].suggested,
      ).toBeTrue();
    });

    it("turns on groups with the chosen options", () => {
      const changes = buildRaceChanges(
        {
          ...initialGuidedAnswers("race"),
          kind: "club",
          groups: "3",
          groupopts: { balance: false, rotate: true, emptylanes: true },
        },
        "Big night",
      );
      expect(valueOf(changes, "group_options.enabled")).toBeTrue();
      expect(valueOf(changes, "group_options.max_groups")).toBe(3);
      expect(valueOf(changes, "group_options.balance")).toBeFalse();
      expect(valueOf(changes, "group_options.rotate_group_heats")).toBeTrue();
      expect(valueOf(changes, "group_options.allow_empty_lanes")).toBeTrue();
      const rows = buildGuidedSummary(
        "race",
        { kind: "club", groups: "3" },
        "B",
      );
      expect(
        rows.find((r) => r.labelKey === "ASSISTANT_GUIDE_SUMMARY_GROUPS"),
      ).toEqual({
        labelKey: "ASSISTANT_GUIDE_SUMMARY_GROUPS",
        valueKey: "ASSISTANT_GUIDE_GROUPS_COUNT",
        params: { count: 3 },
      });
    });

    it("leaves groups off for one group and for practice", () => {
      const one = buildRaceChanges(
        { ...initialGuidedAnswers("race"), kind: "club" },
        "x",
      );
      expect(valueOf(one, "group_options.enabled")).toBeFalse();
      expect(valueOf(one, "group_options.max_groups")).toBeUndefined();
      const practice = buildRaceChanges({ kind: "practice", groups: "3" }, "x");
      expect(valueOf(practice, "group_options.enabled")).toBeUndefined();
      expect(
        getGuidedSteps("race", { kind: "practice" }).some(
          (s) => s.id === "groups",
        ),
      ).toBeFalse();
    });
  });

  describe("slotcar", () => {
    it("asks brand, scale, kind, build, name and shows a summary", () => {
      expect(initialGuidedAnswers("car")).toEqual({ carscale: "1/32" });
      expect(initialGuidedAnswers("hardware")).toEqual({});
      const steps = getGuidedSteps("car", initialGuidedAnswers("car"));
      expect(steps.map((s) => s.id)).toEqual([
        "brand",
        "carscale",
        "carclass",
        "build",
        "name",
        "summary",
      ]);
      expect(steps[0].options[0].label).toBe("Scalextric");
      expect(steps[0].options.at(-1)?.label).toBeUndefined();
      expect(steps[1].options.find((o) => o.suggested)?.key).toBe("1/32");
    });

    it("builds the car fields", () => {
      const changes = buildCarChanges(
        {
          brand: "Slot.it",
          carscale: "1/32",
          carclass: "gt",
          build: "modified",
        },
        "Porsche 962",
        "GT",
      );
      expect(changes).toEqual([
        { path: "name", value: "Porsche 962", reason: "Guided setup" },
        { path: "brand", value: "Slot.it", reason: "Guided setup" },
        { path: "scale", value: "1/32", reason: "Guided setup" },
        { path: "carClass", value: "GT", reason: "Guided setup" },
        { path: "modified", value: true, reason: "Guided setup" },
      ]);
    });

    it("leaves out an unknown brand and the Other kind", () => {
      const changes = buildCarChanges(
        { brand: "other", carclass: "other", build: "stock" },
        "",
        "Other",
        "r",
      );
      expect(changes).toEqual([
        { path: "modified", value: false, reason: "r" },
      ]);
      const rows = buildGuidedSummary("car", { brand: "other" }, "Car");
      expect(rows[1].valueKey).toBe("ASSISTANT_GUIDE_BRAND_OTHER");
      expect(rows[3].valueKey).toBe("ASSISTANT_GUIDE_CARCLASS_OTHER");
      expect(rows[4].valueKey).toBe("ASSISTANT_GUIDE_BUILD_STOCK");
      const named = buildGuidedSummary(
        "car",
        { brand: "NSR", carscale: "1/24" },
        "Car",
      );
      expect(named[1].value).toBe("NSR");
      expect(named[2].value).toBe("1/24");
    });
  });

  describe("lap counter walkthrough", () => {
    it("shows the steps for the chosen lap counter with things to highlight", () => {
      const steps = getGuidedSteps("hardware", { device: "trackmate" });
      expect(steps.map((s) => s.kind)).toEqual(["choice", "steps"]);
      expect(steps[1].titleKey).toBe(
        "ASSISTANT_GUIDE_HW_HOWTO_TRACKMATE_TITLE",
      );
      expect(steps[1].items?.[1].target).toBe("interface-list-section");
      expect(steps[1].items?.at(-1)?.target).toBeUndefined();
      expect(isGuidedStepAnswered(steps[1], {})).toBeTrue();
      for (const device of ["arduino", "phidget", "ds"]) {
        const items = getGuidedSteps("hardware", { device })[1].items!;
        expect(items[0].target).toBe("edit-track-btn");
        expect(items.length).toBe(5);
      }
    });

    it("explains each device when the user is not sure", () => {
      const items = getGuidedSteps("hardware", { device: "unsure" })[1].items!;
      expect(items.every((i) => !i.target)).toBeTrue();
      expect(getGuidedSteps("hardware", {})[1].titleKey).toBe(
        "ASSISTANT_GUIDE_HW_HOWTO_ARDUINO_TITLE",
      );
      expect(
        getGuidedSteps("hardware", { device: "bogus" })[1].items?.[0].target,
      ).toBe("edit-track-btn");
    });
  });

  describe("fuel", () => {
    it("asks fuel questions only when analog fuel is on", () => {
      const off: Record<string, any> = {
        ...initialGuidedAnswers("race"),
        kind: "club",
      };
      expect(
        getGuidedSteps("race", off).some((s) => s.id === "fuellaps"),
      ).toBeFalse();
      const on = { ...off, extras: { ...off["extras"], fuel: true } };
      const ids = getGuidedSteps("race", on).map((s) => s.id);
      expect(ids.slice(ids.indexOf("extras"), ids.indexOf("name"))).toEqual([
        "extras",
        "fuellaps",
        "fuelout",
        "fuelrefuel",
        "fuelreset",
      ]);
    });

    it("turns the answers into fuel settings", () => {
      const base: Record<string, any> = {
        ...initialGuidedAnswers("race"),
        kind: "club",
      };
      const answers = {
        ...base,
        extras: { ...base["extras"], fuel: true },
        fuellaps: "30",
        fuelout: "POWER_STUTTER",
        fuelrefuel: "fast",
        fuelreset: "carry",
      };
      const changes = buildRaceChanges(answers, "Fuel race");
      expect(valueOf(changes, "fuel_options.capacity")).toBe(120);
      expect(valueOf(changes, "fuel_options.out_of_fuel_action")).toBe(
        "POWER_STUTTER",
      );
      expect(valueOf(changes, "fuel_options.refuel_rate")).toBe(20);
      expect(
        valueOf(changes, "fuel_options.reset_fuel_at_heat_start"),
      ).toBeFalse();
      const rows = buildGuidedSummary("race", answers, "F");
      expect(
        rows.find((r) => r.labelKey === "ASSISTANT_GUIDE_SUMMARY_FUEL")?.params,
      ).toEqual({
        laps: 30,
      });
      const defaults = buildRaceChanges(
        { kind: "club", extras: { fuel: true }, fuelrefuel: "bogus" },
        "x",
      );
      expect(valueOf(defaults, "fuel_options.capacity")).toBe(80);
      expect(valueOf(defaults, "fuel_options.refuel_rate")).toBe(10);
      expect(
        valueOf(defaults, "fuel_options.reset_fuel_at_heat_start"),
      ).toBeTrue();
      expect(valueOf(defaults, "fuel_options.out_of_fuel_action")).toBe(
        "DO_NOT_COUNT_LAPS",
      );
    });
  });

  describe("laps troubleshooter and walkthroughs", () => {
    it("lists what to check for each lap problem", () => {
      for (const symptom of ["none", "first", "dropped", "double", "always"]) {
        const steps = getGuidedSteps("laps", { symptom });
        expect(steps.map((s) => s.kind)).toEqual(["choice", "steps"]);
        expect(steps[1].titleKey).toBe(
          `ASSISTANT_GUIDE_LAPS_FIX_${symptom.toUpperCase()}_TITLE`,
        );
        expect(steps[1].items!.length).toBeGreaterThan(1);
      }
      expect(getGuidedSteps("laps", {})[1].items?.[0].target).toBe(
        "interface-list-section",
      );
      expect(getGuidedSteps("laps", { symptom: "x" })[1].items?.length).toBe(4);
    });

    it("links the first race night steps to setups and pages", () => {
      const [step] = getGuidedSteps("firstnight", {});
      expect(step.kind).toBe("steps");
      expect(step.items?.map((i) => i.flow ?? i.route)).toEqual([
        "track",
        "hardware",
        "/driver-editor",
        "race",
        "/raceday-setup",
      ]);
      expect(GUIDED_FLOW_PAGES.firstnight).toBeNull();
    });

    it("walks through a season and a team on their own pages", () => {
      expect(
        getGuidedSteps("season", {})[0].items?.map((i) => i.target),
      ).toContain("season-drops");
      expect(
        getGuidedSteps("team", {})[0].items?.map((i) => i.target),
      ).toContain("available-drivers-section");
      expect(GUIDED_FLOW_PAGES.season).toBe("season-editor");
      expect(GUIDED_FLOW_PAGES.team).toBe("team-editor");
      expect(initialGuidedAnswers("season")).toEqual({});
    });

    it("only the fill-in setups end in a review", () => {
      expect(
        ["race", "track", "car"].every((f) => guidedFlowReviews(f as any)),
      ).toBeTrue();
      expect(
        ["hardware", "laps", "firstnight", "season", "team"].some((f) =>
          guidedFlowReviews(f as any),
        ),
      ).toBeFalse();
    });
  });

  describe("buildRaceChanges", () => {
    it("builds a timed club race", () => {
      const answers = {
        ...initialGuidedAnswers("race"),
        kind: "club",
        end: "T5",
        win: "LAP_COUNT",
      };
      const changes = buildRaceChanges(answers, " Club Night ");
      expect(valueOf(changes, "name")).toBe("Club Night");
      expect(valueOf(changes, "heat_scoring.finish_method")).toBe("Timed");
      expect(valueOf(changes, "heat_scoring.finish_value")).toBe(300);
      expect(valueOf(changes, "overall_scoring.ranking_method")).toBe(
        "LAP_COUNT",
      );
      expect(valueOf(changes, "heat_scoring.heat_ranking")).toBe("LAP_COUNT");
      expect(valueOf(changes, "racing_yellow_enabled")).toBeTrue();
      expect(valueOf(changes, "min_lap_time")).toBe(1.5);
      expect(valueOf(changes, "auto_advance_time")).toBe(0);
      expect(valueOf(changes, "fuel_options.enabled")).toBeFalse();
      expect(valueOf(changes, "exclude_from_rankings")).toBeFalse();
      expect(valueOf(changes, "practice")).toBeUndefined();
      expect(changes.every((c) => c.reason === "Guided setup")).toBeTrue();
    });

    it("builds a lap endurance race with average-lap scoring and extras", () => {
      const changes = buildRaceChanges(
        {
          kind: "endurance",
          end: "L50",
          win: "AVERAGE_LAP",
          extras: {
            minlap: false,
            yellow: false,
            autonext: true,
            fuel: true,
            rank: false,
          },
        },
        "",
      );
      expect(valueOf(changes, "name")).toBeUndefined();
      expect(valueOf(changes, "heat_scoring.finish_method")).toBe("Lap");
      expect(valueOf(changes, "heat_scoring.finish_value")).toBe(50);
      expect(valueOf(changes, "heat_scoring.heat_ranking")).toBeUndefined();
      expect(valueOf(changes, "heat_rotation_type")).toBe("SingleHeat");
      expect(valueOf(changes, "min_lap_time")).toBe(0);
      expect(valueOf(changes, "auto_advance_time")).toBe(30);
      expect(valueOf(changes, "fuel_options.enabled")).toBeTrue();
      expect(valueOf(changes, "exclude_from_rankings")).toBeTrue();
    });

    it("turns on practice and keeps it out of the rankings", () => {
      const changes = buildRaceChanges(
        { ...initialGuidedAnswers("race"), kind: "practice" },
        "Practice",
      );
      expect(valueOf(changes, "practice")).toBeTrue();
      expect(valueOf(changes, "exclude_from_rankings")).toBeTrue();
      expect(valueOf(changes, "heat_rotation_type")).toBe("SingleHeat");
    });
  });

  describe("track", () => {
    it("asks new or current only when a track is open", () => {
      const open = { hasCurrentTrack: true, currentLaneCount: 6 };
      const answers = initialGuidedAnswers("track", open);
      expect(answers["lanes"]).toBe("6");
      expect(answers["target"]).toBeUndefined();
      expect(getGuidedSteps("track", answers, open).map((s) => s.id)).toEqual([
        "target",
        "lanes",
        "scale",
        "length",
        "name",
        "summary",
      ]);
      const none = initialGuidedAnswers("track", {});
      expect(none["target"]).toBe("new");
      expect(none["lanes"]).toBe("4");
      expect(getGuidedSteps("track", none, {})[0].id).toBe("lanes");
    });

    it("uses plain labels for numbers and a metres/feet label for lengths", () => {
      const steps = getGuidedSteps("track", initialGuidedAnswers("track"), {});
      expect(steps[0].options[0].label).toBe("2");
      expect(steps[1].options.find((o) => o.suggested)?.label).toBe("1/32");
      const ten = steps[2].options.find((o) => o.key === "10")!;
      expect(ten.labelKey).toBe("ASSISTANT_GUIDE_LENGTH_METRES_FEET");
      expect(ten.params).toEqual({ m: 10, ft: 32.8 });
      expect(
        steps[2].options.find((o) => o.key === "unknown")?.params,
      ).toBeUndefined();
    });

    it("remembers the open track's name when it is chosen", () => {
      const answers = applyGuidedChoice("track", {}, "target", "current", {
        currentTrackName: "Home",
      });
      expect(answers["name"]).toBe("Home");
      expect(
        applyGuidedChoice("track", {}, "target", "new")["name"],
      ).toBeUndefined();
    });

    it("builds lanes that keep existing colours and get the lap length", () => {
      const current = [
        {
          entity_id: "a",
          foreground_color: "#111",
          background_color: "#222",
          length: 40,
        },
      ];
      const changes = buildTrackChanges(
        { lanes: "3", scale: "1/24", length: "10" },
        "Club",
        current,
      );
      expect(valueOf(changes, "name")).toBe("Club");
      expect(valueOf(changes, "track_scale")).toBeCloseTo(1 / 24, 6);
      const lanes = valueOf(changes, "lanes");
      expect(lanes.length).toBe(3);
      expect(lanes[0]).toEqual({
        entity_id: "a",
        foreground_color: "#111",
        background_color: "#222",
        length: 32.8,
      });
      expect(lanes[1].entity_id).toBe("lane-2");
      expect(lanes[1].background_color).toBe("#ffffff");
      expect(lanes[2].length).toBe(32.8);
    });

    it("keeps lane lengths when the lap length is unknown", () => {
      const changes = buildTrackChanges(
        { lanes: "2", scale: "nope", length: "unknown" },
        " ",
        [{ length: 55 }],
      );
      expect(valueOf(changes, "name")).toBeUndefined();
      expect(valueOf(changes, "track_scale")).toBeUndefined();
      const lanes = valueOf(changes, "lanes");
      expect(lanes[0].length).toBe(55);
      expect(lanes[1].length).toBe(100);
      expect(buildTrackChanges({}, "x")).toBeDefined();
      expect(valueOf(buildTrackChanges({}, "x"), "lanes").length).toBe(4);
    });

    it("converts metres to feet with one decimal", () => {
      expect(metresToFeet(6)).toBe(19.7);
      expect(metresToFeet(30)).toBe(98.4);
    });
  });

  describe("buildGuidedSummary", () => {
    it("lists a race's choices as translation keys", () => {
      const rows = buildGuidedSummary(
        "race",
        {
          ...initialGuidedAnswers("race"),
          kind: "club",
          end: "L20",
          win: "TOTAL_TIME",
        },
        "Club Night",
      );
      expect(rows[0]).toEqual({
        labelKey: "ASSISTANT_GUIDE_SUMMARY_NAME",
        value: "Club Night",
      });
      expect(rows.map((r) => r.valueKey)).toContain("ASSISTANT_GUIDE_END_L20");
      expect(rows.map((r) => r.valueKey)).toContain(
        "ASSISTANT_GUIDE_WIN_TOTAL_TIME",
      );
      expect(
        rows.some((r) => r.labelKey === "ASSISTANT_GUIDE_EXTRAS_RANK"),
      ).toBeTrue();
    });

    it("sets a practice up to run until it is stopped (#471)", () => {
      const values = (answers: any) =>
        Object.fromEntries(
          buildRaceChanges({ kind: "practice", ...answers }, "P").map((c) => [
            c.path,
            c.value,
          ]),
        );
      expect(values({ session: "T5" })).toEqual(
        jasmine.objectContaining({
          practice: true,
          "heat_scoring.finish_method": "Timed",
          "heat_scoring.finish_value": 300,
          heat_times_through: 0,
          auto_start_time: 10,
        }),
      );
      expect(values({ format: "endless" })).toEqual(
        jasmine.objectContaining({
          "heat_scoring.finish_method": "Timed",
          "heat_scoring.finish_value": 0,
          heat_times_through: 1,
        }),
      );
      const ids = (answers: any) =>
        getGuidedSteps("race", { kind: "practice", ...answers }).map(
          (s) => s.id,
        );
      expect(ids({})).toContain("session");
      expect(ids({ format: "endless" })).not.toContain("session");
    });

    it("shows practice without heats, winner or rankings", () => {
      const rows = buildGuidedSummary("race", { kind: "practice" }, "P");
      expect(rows.map((r) => r.valueKey)).toContain("RE_PF_SUM_KEEP_GOING");
      expect(
        rows.some((r) => r.labelKey === "ASSISTANT_GUIDE_SUMMARY_WIN"),
      ).toBeFalse();
      expect(
        rows.some((r) => r.labelKey === "ASSISTANT_GUIDE_EXTRAS_RANK"),
      ).toBeFalse();
      expect(buildGuidedSummary("race", {}, "X")[1].valueKey).toBe(
        "ASSISTANT_GUIDE_KIND_CLUB",
      );
    });

    it("lists a track's choices including the lap length", () => {
      const rows = buildGuidedSummary(
        "track",
        { target: "current", lanes: "4", scale: "1/32", length: "15" },
        "Home",
      );
      expect(
        rows.find((r) => r.labelKey === "ASSISTANT_GUIDE_SUMMARY_TARGET")
          ?.valueKey,
      ).toBe("ASSISTANT_GUIDE_TARGET_CURRENT");
      expect(
        rows.find((r) => r.labelKey === "ASSISTANT_GUIDE_SUMMARY_LENGTH")
          ?.params,
      ).toEqual({
        m: 15,
        ft: 49.2,
      });
      const unknown = buildGuidedSummary(
        "track",
        { lanes: "2", scale: "1/24" },
        "T",
      );
      expect(unknown[1].valueKey).toBe("ASSISTANT_GUIDE_TARGET_NEW");
      expect(unknown[4].valueKey).toBe("ASSISTANT_GUIDE_LENGTH_UNKNOWN");
    });
  });
});
