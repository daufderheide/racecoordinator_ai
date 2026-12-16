import {
  applyGuidedChoice,
  buildGuidedSummary,
  buildRaceChanges,
  buildTrackChanges,
  detectGuidedSetupIntent,
  detectGuidedSetupTopic,
  getGuidedSteps,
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
        "extras",
        "name",
        "summary",
      ]);
      expect(steps[3].kind).toBe("toggles");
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
        "extras",
        "name",
        "summary",
      ]);
      expect(steps[1].options.map((o) => o.key)).not.toContain("rank");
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
      const name = getGuidedSteps("race", answers)[4];
      expect(isGuidedStepAnswered(name, answers)).toBeTrue();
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
      expect(valueOf(changes, "heat_scoring.finish_method")).toBeUndefined();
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

    it("shows practice without heats, winner or rankings", () => {
      const rows = buildGuidedSummary("race", { kind: "practice" }, "P");
      expect(rows.map((r) => r.valueKey)).toContain(
        "ASSISTANT_GUIDE_SUMMARY_PRACTICE_VALUE",
      );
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
