import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";
import { matchLocalUiTargetIds } from "@app/services/assistant-target-matching.helper";

import {
  beginRaceDiffReview,
  buildRaceEditorContext,
  buildRaceUiTargets,
  cancelRaceDiffReview,
  finishRaceDiffReview,
  RACE_ASSISTANT_ALLOWED_FIELDS,
  resolveRaceHelpSteps,
} from "./race-editor-assistant.helper";

describe("race-editor-assistant.helper", () => {
  it("enters diff-only review mode, expands sections, and applies only accepted changes onto UndoManager", () => {
    const captureSpy = jasmine.createSpy("captureState");
    const trackDiffSpy = jasmine.createSpy("trackDiffReviewCompleted");
    const host: any = {
      editingRace: {
        name: "Club Race",
        practice: false,
        heat_scoring: { finish_method: "Lap", finish_value: 15 },
      },
      isEditMode: false,
      sectionsExpanded: {
        general: false,
        heats: false,
        start_method: false,
        scoring: false,
        fuel_analog: false,
      },
      diffReview: new DiffReviewController(),
      assistantService: { trackDiffReviewCompleted: trackDiffSpy },
      getHelpSteps: () => [],
      captureState: captureSpy,
    };

    const ctx = buildRaceEditorContext(host);
    expect(ctx.page).toBe("race-editor");

    const started = beginRaceDiffReview(host, [
      { path: "practice", value: true, reason: "Practice session" },
      { path: "heat_scoring.finish_method", value: "Timed", reason: "Timed" },
      { path: "heat_scoring.finish_value", value: 180, reason: "3 minutes" },
    ]);

    expect(started).toBeTrue();
    expect(host.diffReview.isReviewing).toBeTrue();
    expect(host.sectionsExpanded.scoring).toBeTrue();
    expect(host.diffReview.hasSection("scoring-section")).toBeTrue();
    expect(host.diffReview.hasSection("analog-fuel-section")).toBeFalse();

    host.diffReview.accept("heat_scoring.finish_method");
    host.diffReview.accept("heat_scoring.finish_value");
    host.diffReview.reject("practice");

    finishRaceDiffReview(host);

    expect(host.diffReview.isReviewing).toBeFalse();
    expect(host.isEditMode).toBeTrue();
    expect(host.editingRace.heat_scoring.finish_method).toBe("Timed");
    expect(host.editingRace.heat_scoring.finish_value).toBe(180);
    expect(host.editingRace.practice).toBeFalse();
    expect(captureSpy).toHaveBeenCalledTimes(1);
    expect(trackDiffSpy).toHaveBeenCalledWith(
      "race-editor",
      "applied",
      3,
      2,
      1,
    );

    beginRaceDiffReview(host, [{ path: "practice", value: true }]);
    cancelRaceDiffReview(host);
    expect(trackDiffSpy).toHaveBeenCalledWith(
      "race-editor",
      "cancelled",
      1,
      0,
      0,
    );
  });

  it("builds UI targets and resolves #drift-time-input directly while expanding general section", () => {
    const cdrSpy = jasmine.createSpy("detectChanges");
    const translationService: any = {
      translate: (key: string) => {
        const dict: Record<string, string> = {
          RE_DRIFT_TIME: "Drift Time",
          RE_GRP_LAP_FILTERS: "Lap Filters",
          RE_GENERAL_HEADER: "General",
        };
        return dict[key] || key;
      },
    };
    const host: any = {
      translationService,
      sectionsExpanded: { general: false, heats: false },
      nav: { activeSectionId: "heats-section", activeOptionId: null },
      cdr: { detectChanges: cdrSpy },
      getHelpSteps: () => [
        { title: "Welcome", content: "Intro" },
        {
          targetId: "general-section",
          selector: "#general-section",
          title: "General",
          content: "General section",
        },
      ],
    };

    const targets = buildRaceUiTargets(translationService);
    const driftTarget = targets.find((t) => t.id === "drift-time-input");
    expect(driftTarget).toBeDefined();
    expect(driftTarget?.path).toBe("drift_time");
    expect(driftTarget?.label).toBe("Drift Time");

    const steps = resolveRaceHelpSteps(host, ["drift-time-input"], {
      id: "m1",
      role: "assistant",
      text: "**Drift Time** keeps lanes alive briefly after heat end.",
    });
    expect(steps.length).toBe(1);
    expect(steps[0].selector).toBe("#drift-time-input");
    expect(steps[0].title).toBe("Drift Time");
    expect(steps[0].content).toContain("Drift Time keeps lanes alive");

    steps[0].onEnter?.();
    expect(host.sectionsExpanded.general).toBeTrue();
    expect(host.nav.activeSectionId).toBe("general-section");
    expect(host.nav.activeOptionId).toBe("drift-time-input");
    expect(cdrSpy).toHaveBeenCalled();

    // Unmatched / non-section step IDs never fall back to Welcome step 0
    expect(resolveRaceHelpSteps(host, ["nonexistent-id"]).length).toBe(0);

    // filterProposedChanges excludes no-ops so chat count equals diff review item count
    host.editingRace = {
      practice: false,
      heat_rotation_type: "RoundRobin",
      heat_scoring: { finish_method: "Timed", finish_value: 60 },
    };
    host.diffReview = new DiffReviewController();
    const ctx = buildRaceEditorContext(host);
    const filtered = ctx.filterProposedChanges!([
      { path: "practice", value: false },
      { path: "heat_rotation_type", value: "RoundRobin" },
      { path: "heat_scoring.finish_method", value: "Timed" },
      { path: "heat_scoring.finish_value", value: 180 },
    ]);
    expect(filtered.length).toBe(1);
    expect(filtered[0].path).toBe("heat_scoring.finish_value");
  });

  it("supports createNew race diffs without overwriting existing race on cancel and includes FriendlyRoundRobin", () => {
    const rotationSpec = RACE_ASSISTANT_ALLOWED_FIELDS.find(
      (f) => f.path === "heat_rotation_type",
    );
    expect(rotationSpec?.enumValues).toContain("FriendlyRoundRobin");

    const existingRace: any = {
      entity_id: "r1",
      name: "Existing Race",
      heat_rotation_type: "RoundRobin",
      heat_scoring: { finish_method: "Lap", finish_value: 20 },
      overall_scoring: { ranking_method: "LAP_COUNT" },
      track: { entity_id: "t1" },
      layout: { entity_id: "l1" },
    };
    const host: any = {
      editingRace: existingRace,
      originalRace: { ...existingRace },
      selectedRace: existingRace,
      isEditMode: false,
      defaultRaceName: "Existing Race",
      diffReview: new DiffReviewController(),
      sectionsExpanded: {},
      createNewRace: () => {
        host.editingRace = {
          entity_id: "new",
          name: "",
          heat_rotation_type: "RoundRobin",
          heat_scoring: { finish_method: "Timed", finish_value: 180 },
          overall_scoring: { ranking_method: "LAP_COUNT" },
        };
      },
      captureState: jasmine.createSpy("captureState"),
      getHelpSteps: () => [],
    };

    const ctx = buildRaceEditorContext(host);
    const changes = [
      { path: "heat_rotation_type", value: "FriendlyRoundRobin" },
      { path: "heat_scoring.finish_method", value: "Lap" },
      { path: "heat_scoring.finish_value", value: 20 },
      { path: "overall_scoring.ranking_method", value: "AVERAGE_LAP" },
    ];
    // Existing race already has Lap/20 (only 2 diffs), whereas createNew compares against default template (Lap/10 -> 3 diffs)
    expect(
      ctx.filterProposedChanges!(changes, { createNew: false }).length,
    ).toBe(2);
    expect(
      ctx.filterProposedChanges!(changes, { createNew: true }).length,
    ).toBe(3);

    ctx.startReview!(changes, { createNew: true });
    expect(host.editingRace.entity_id).toBe("new");

    cancelRaceDiffReview(host);
    expect(host.editingRace.entity_id).toBe("r1");

    ctx.startReview!(changes, { createNew: true });
    host.diffReview.acceptAll();
    finishRaceDiffReview(host);
    expect(host.editingRace.entity_id).toBe("new");
    expect(host.editingRace.heat_rotation_type).toBe("FriendlyRoundRobin");
    expect(host.editingRace.overall_scoring.ranking_method).toBe("AVERAGE_LAP");
  });

  it("includes toolbar edit target and resolves #edit-track-btn with answer excerpt", () => {
    const translationService: any = {
      translate: (key: string) =>
        key === "EDITOR_TOOLTIP_EDIT" ? "Edit (Cmd/Ctrl+E)" : key,
    };
    const host: any = { translationService, getHelpSteps: () => [] };
    const targets = buildRaceUiTargets(translationService);
    const editTarget = targets.find((t) => t.id === "edit-track-btn");
    expect(editTarget).toBeDefined();
    expect(editTarget?.label).toBe("Edit");

    const steps = resolveRaceHelpSteps(host, ["edit-track-btn"], {
      id: "m-edit",
      role: "assistant",
      query: "Why can't I edit the race configuration?",
      text: "Click the pencil Edit button on the toolbar to unlock editing.",
    });
    expect(steps.length).toBe(1);
    expect(steps[0].selector).toBe("#edit-track-btn");
    expect(steps[0].title).toBe("Edit (Cmd/Ctrl+E)");
    expect(steps[0].content).toBe(
      "Click the pencil Edit button on the toolbar to unlock editing.",
    );
  });

  it("includes group_options fields and applies name and group diffs in createNew review", () => {
    const allowedPaths = new Set(
      RACE_ASSISTANT_ALLOWED_FIELDS.map((f) => f.path),
    );
    expect(allowedPaths.has("name")).toBeTrue();
    expect(allowedPaths.has("group_options.enabled")).toBeTrue();
    expect(allowedPaths.has("group_options.max_groups")).toBeTrue();

    const host: any = {
      editingRace: { entity_id: "r1", name: "Existing" },
      originalRace: { entity_id: "r1", name: "Existing" },
      selectedRace: { entity_id: "r1", name: "Existing" },
      isEditMode: false,
      defaultRaceName: "Existing",
      diffReview: new DiffReviewController(),
      sectionsExpanded: {},
      createNewRace: () => {
        host.editingRace = {
          entity_id: "new",
          name: "",
          min_lap_time: 1.5,
          heat_scoring: { finish_method: "Lap", finish_value: 10 },
          overall_scoring: { ranking_method: "LAP_COUNT" },
          group_options: { enabled: false, max_groups: 2 },
        };
      },
      captureState: jasmine.createSpy("captureState"),
      getHelpSteps: () => [],
    };

    const ctx = buildRaceEditorContext(host);
    const filtered = ctx.filterProposedChanges!(
      [
        { path: "name", value: "Assistant" },
        { path: "group_options.enabled", value: true },
        { path: "group_options.max_groups", value: 2 },
        { path: "heat_scoring.finish_value", value: 20 },
        { path: "overall_scoring.ranking_method", value: "AVERAGE_LAP" },
        { path: "min_lap_time", value: 3.5 },
      ],
      { createNew: true },
    );
    expect(filtered.some((c) => c.path === "name")).toBeTrue();
    expect(filtered.some((c) => c.path === "group_options.enabled")).toBeTrue();

    ctx.startReview!(filtered, { createNew: true });
    expect(host.sectionsExpanded.groups).toBeTrue();
    expect(host.diffReview.hasSection("group-section")).toBeTrue();
    expect(host.diffReview.hasField("name")).toBeTrue();
    expect(host.diffReview.hasField("group_options.enabled")).toBeTrue();

    host.diffReview.acceptAll();
    finishRaceDiffReview(host);
    expect(host.editingRace.name).toBe("Assistant");
    expect(host.editingRace.group_options.enabled).toBeTrue();
    expect(host.editingRace.group_options.max_groups).toBe(2);
    expect(host.editingRace.min_lap_time).toBe(3.5);
  });

  it("resolves section targets such as #group-section directly with expander onEnter and assistant answer", () => {
    const translationService: any = {
      translate: (key: string) => (key === "RE_GROUPS_HEADER" ? "Groups" : key),
    };
    const host: any = {
      translationService,
      sectionsExpanded: { groups: false },
      nav: {},
      cdr: { detectChanges: jasmine.createSpy("detectChanges") },
      getHelpSteps: () => [
        {
          targetId: "group-section",
          selector: "#group-section",
          title: "Groups",
          content: "Static groups description",
          position: "right",
          onEnter: () => {
            host.sectionsExpanded.groups = true;
          },
        },
      ],
    };
    const steps = resolveRaceHelpSteps(host, ["group-section"], {
      id: "m-groups",
      role: "assistant",
      query: "What is a group?",
      text: "The Groups section divides drivers into separate racing groups.",
    });

    expect(steps.length).toBe(1);
    expect(steps[0].selector).toBe("#group-section");
    expect(steps[0].content).toContain(
      "divides drivers into separate racing groups",
    );
    steps[0].onEnter?.();
    expect(host.sectionsExpanded.groups).toBeTrue();
  });

  it("clears read-only selectedRace during createNew review and restores on cancel", () => {
    const readOnlyRace: any = {
      entity_id: "ro-1",
      name: "Read Only Sample",
      compatibility: { is_read_only: true },
    };
    const host: any = {
      editingRace: readOnlyRace,
      originalRace: { ...readOnlyRace },
      selectedRace: readOnlyRace,
      selectedRaceId: "ro-1",
      isEditMode: false,
      defaultRaceName: "Read Only Sample",
      diffReview: new DiffReviewController(),
      sectionsExpanded: {},
      createNewRace: () => {
        host.editingRace = {
          entity_id: "new",
          name: "",
          group_options: { enabled: false, max_groups: 2 },
        };
      },
      captureState: jasmine.createSpy("captureState"),
      getHelpSteps: () => [],
    };

    const changes = [
      { path: "name", value: "Assistant" },
      { path: "group_options.enabled", value: true },
      { path: "group_options.max_groups", value: 3 },
    ];
    expect(beginRaceDiffReview(host, changes, { createNew: true })).toBeTrue();
    expect(host.selectedRaceId).toBe("new");
    expect(host.selectedRace.entity_id).toBe("new");
    expect(host.sectionsExpanded.crash_and_learn).toBeTrue();
    expect(host.sectionsExpanded.tech_flags).toBeTrue();

    cancelRaceDiffReview(host);
    expect(host.selectedRaceId).toBe("ro-1");
    expect(host.selectedRace).toBe(readOnlyRace);

    expect(beginRaceDiffReview(host, changes, { createNew: true })).toBeTrue();
    host.diffReview.acceptAll();
    finishRaceDiffReview(host);
    expect(host.isEditMode).toBeTrue();
    expect(host.editingRace.name).toBe("Assistant");
    expect(host.editingRace.group_options.enabled).toBeTrue();
    expect(host.editingRace.group_options.max_groups).toBe(3);
  });

  it("appends _# suffix when assistant proposes a duplicate race name", () => {
    const host: any = {
      editingRace: { entity_id: "r1", name: "Existing Race" },
      originalRace: { entity_id: "r1", name: "Existing Race" },
      selectedRace: { entity_id: "r1", name: "Existing Race" },
      allRaces: [
        { entity_id: "r1", name: "Existing Race" },
        { entity_id: "r2", name: "Assistant" },
        { entity_id: "r3", name: "Assistant_1" },
      ],
      diffReview: new DiffReviewController(),
      sectionsExpanded: {},
      createNewRace: () => {
        host.editingRace = {
          entity_id: "new",
          name: "",
          group_options: { enabled: false, max_groups: 2 },
        };
      },
      captureState: jasmine.createSpy("captureState"),
      getHelpSteps: () => [],
    };

    const ctx = buildRaceEditorContext(host);
    const changes = [{ path: "name", value: "Assistant" }];

    // Creating a new race with an already-taken name increments to _2
    const filteredNew = ctx.filterProposedChanges!(changes, {
      createNew: true,
    });
    expect(filteredNew).toEqual([{ path: "name", value: "Assistant_2" }]);

    ctx.startReview!(changes, { createNew: true });
    expect(host.diffReview.getItem("name")?.proposedValue).toBe("Assistant_2");
    host.diffReview.acceptAll();
    finishRaceDiffReview(host);
    expect(host.editingRace.name).toBe("Assistant_2");

    // Renaming the current race to its own existing name does not add _#
    host.editingRace = { entity_id: "r2", name: "Assistant" };
    const filteredSame = ctx.filterProposedChanges!(changes, {
      createNew: false,
    });
    expect(filteredSame).toEqual([]);
  });

  it("matches 'What is a drift lap?' to #drift-time-input rather than #min-lap-time-input", () => {
    const translationService: any = {
      translate: (key: string) => {
        const dict: Record<string, string> = {
          RE_MIN_LAP_TIME: "Minimum Lap Time",
          RE_DRIFT_TIME: "Drift Time",
          RE_ADJUST_DRIFT_LAPS: "Exclude Laps With Drift from Records",
          RE_GRP_LAP_FILTERS: "Lap filters",
          RE_GRP_OPTIONS: "Options",
          RE_HINT_DRIFT_LAPS: "Laps with drift can't set records",
        };
        return dict[key] || key;
      },
    };
    const targets = buildRaceUiTargets(translationService);
    const matched = matchLocalUiTargetIds(
      targets,
      "What is a drift lap?",
      "A drift lap occurs when a car coasts across the finish sensor while power is off.",
    );
    expect(matched).toEqual(["drift-time-input"]);
  });

  it("matches 'What are the warmup and cooldown times?' to the 2 warmup/cooldown inputs without heat-times-through", () => {
    const translationService: any = {
      translate: (key: string) => {
        const dict: Record<string, string> = {
          RE_HEAT_TIMES_THROUGH: "Heat Times Through",
          RE_AUTO_START_WARMUP_TIME: "Auto-Start Warmup Time (seconds)",
          RE_AUTO_ADVANCE_COOLDOWN_TIME: "Auto-Advance Cooldown Time (seconds)",
          RE_ALLOW_WARMUP_LAP_COUNTING: "Count Warmup/Cooldown Laps",
          RE_GRP_ROTATION: "Heat rotation",
          RE_GRP_AUTO: "Auto-advance / Auto-start",
        };
        return dict[key] || key;
      },
    };
    const targets = buildRaceUiTargets(translationService);
    const matched = matchLocalUiTargetIds(
      targets,
      "What are the warmup and cooldown times?",
      "Auto-Advance Cooldown Time and Auto-Start Warmup Time keep track power ON for continuous practice.",
    );
    expect(matched.length).toBe(2);
    expect(matched).toContain("auto-start-warmup-time-input");
    expect(matched).toContain("auto-advance-warmup-time-input");
    expect(matched).not.toContain("heat-times-through-input");
  });

  it("fills a unique default race name like New Race when createNew has no explicit name", () => {
    const existingRace: any = { entity_id: "r1", name: "Existing" };
    const host: any = {
      editingRace: existingRace,
      originalRace: { ...existingRace },
      selectedRace: existingRace,
      selectedRaceId: "r1",
      allRaces: [
        { entity_id: "r1", name: "New Race" },
        { entity_id: "r2", name: "New Race_1" },
      ],
      isEditMode: false,
      defaultRaceName: "Existing",
      translationService: {
        translate: (key: string) =>
          key === "RM_DEFAULT_RACE_NAME" ? "New Race" : key,
      },
      undoManager: { initialize: jasmine.createSpy("initialize") },
      diffReview: new DiffReviewController(),
      sectionsExpanded: {},
      createNewRace: () => {
        host.defaultRaceName = "";
        host.editingRace = {
          entity_id: "new",
          name: "",
          heat_rotation_type: "RoundRobin",
          heat_scoring: { finish_method: "Lap", finish_value: 10 },
          overall_scoring: { ranking_method: "LAP_COUNT" },
        };
      },
      captureState: jasmine.createSpy("captureState"),
      getHelpSteps: () => [],
    };

    const changes = [
      { path: "heat_rotation_type", value: "EuropeanRoundRobin" },
      { path: "heat_scoring.finish_method", value: "Lap" },
      { path: "heat_scoring.finish_value", value: 20 },
      { path: "overall_scoring.ranking_method", value: "AVERAGE_LAP" },
    ];

    expect(beginRaceDiffReview(host, changes, { createNew: true })).toBeTrue();
    expect(host.editingRace.name).toBe("New Race_2");
    expect(host.defaultRaceName).toBe("New Race_2");

    cancelRaceDiffReview(host);
    expect(host.editingRace.name).toBe("Existing");
    expect(host.defaultRaceName).toBe("Existing");

    expect(beginRaceDiffReview(host, changes, { createNew: true })).toBeTrue();
    host.diffReview.acceptAll();
    finishRaceDiffReview(host);
    expect(host.editingRace.entity_id).toBe("new");
    expect(host.editingRace.name).toBe("New Race_2");
    expect(host.defaultRaceName).toBe("New Race_2");
    expect(host.editingRace.heat_rotation_type).toBe("EuropeanRoundRobin");
    expect(host.editingRace.heat_scoring.finish_value).toBe(20);
    expect(host.editingRace.overall_scoring.ranking_method).toBe("AVERAGE_LAP");
    expect(host.captureState).toHaveBeenCalledTimes(1);
  });

  it("ensures non-empty unique name even if an explicit default name proposal is rejected during createNew review", () => {
    const existingRace: any = { entity_id: "r1", name: "Existing" };
    const host: any = {
      editingRace: existingRace,
      originalRace: { ...existingRace },
      selectedRace: existingRace,
      allRaces: [{ entity_id: "r1", name: "New Race" }],
      isEditMode: false,
      defaultRaceName: "Existing",
      translationService: {
        translate: (key: string) =>
          key === "RM_DEFAULT_RACE_NAME" ? "New Race" : key,
      },
      diffReview: new DiffReviewController(),
      sectionsExpanded: {},
      createNewRace: () => {
        host.defaultRaceName = "";
        host.editingRace = {
          entity_id: "new",
          name: "",
          heat_rotation_type: "RoundRobin",
          heat_scoring: { finish_method: "Lap", finish_value: 10 },
        };
      },
      captureState: jasmine.createSpy("captureState"),
      getHelpSteps: () => [],
    };

    const changes = [
      { path: "name", value: "New Race_1" },
      { path: "heat_scoring.finish_value", value: 20 },
    ];
    expect(beginRaceDiffReview(host, changes, { createNew: true })).toBeTrue();
    host.diffReview.reject("name");
    host.diffReview.accept("heat_scoring.finish_value");
    finishRaceDiffReview(host);
    expect(host.editingRace.name).toBe("New Race_1");
    expect(host.editingRace.heat_scoring.finish_value).toBe(20);
  });
});
