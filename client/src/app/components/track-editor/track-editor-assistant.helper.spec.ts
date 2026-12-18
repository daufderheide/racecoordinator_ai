import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";

import {
  beginTrackDiffReview,
  buildTrackEditorContext,
  buildTrackUiTargets,
  cancelTrackDiffReview,
  finishTrackDiffReview,
  formatTrackScale,
  resolveTrackHelpSteps,
  startNewTrackWithReview,
  withExistingLaneColors,
} from "./track-editor-assistant.helper";

describe("track-editor-assistant.helper", () => {
  it("reviews track scale and lanes and applies accepted changes on finish", () => {
    const captureSpy = jasmine.createSpy("captureState");
    const trackDiffSpy = jasmine.createSpy("trackDiffReviewCompleted");
    const host: any = {
      editingTrack: { entity_id: "t1", name: "Old Track" },
      trackName: "Old Track",
      numTrackSections: 100,
      trackScale: 1.0,
      lanes: [],
      arduinoConfigs: [],
      phidgetConfigs: [],
      isEditMode: false,
      sectionsExpanded: { lanes: false, interfaces: false },
      diffReview: new DiffReviewController(),
      assistantService: { trackDiffReviewCompleted: trackDiffSpy },
      getHelpSteps: () => [],
      captureState: captureSpy,
    };

    const ctx = buildTrackEditorContext(host);
    expect(ctx.page).toBe("track-editor");

    const started = beginTrackDiffReview(host, [
      { path: "track_scale", value: 0.03125, reason: "1:32 scale" },
      {
        path: "lanes",
        value: [
          {
            foreground_color: "#fff",
            background_color: "#ef4444",
            length: 100,
          },
          {
            foreground_color: "#000",
            background_color: "#eab308",
            length: 100,
          },
        ],
        reason: "2 club lanes",
      },
    ]);

    expect(started).toBeTrue();
    expect(host.sectionsExpanded.lanes).toBeTrue();
    expect(host.diffReview.hasSection("lane-editor-section")).toBeTrue();
    expect(host.diffReview.hasSection("interface-list-section")).toBeFalse();

    host.diffReview.acceptAll();
    finishTrackDiffReview(host);

    expect(host.isEditMode).toBeTrue();
    expect(host.trackScale).toBe(0.03125);
    expect(host.lanes.length).toBe(2);
    expect(captureSpy).toHaveBeenCalledTimes(1);
    expect(trackDiffSpy).toHaveBeenCalledWith(
      "track-editor",
      "applied",
      2,
      2,
      0,
    );

    beginTrackDiffReview(host, [{ path: "name", value: "New Track" }]);
    cancelTrackDiffReview(host);
    expect(trackDiffSpy).toHaveBeenCalledWith(
      "track-editor",
      "cancelled",
      1,
      0,
      0,
    );
  });

  it("resolves specific track editor UI targets and expands target sections onEnter", () => {
    const cdrSpy = jasmine.createSpy("detectChanges");
    const translationService: any = {
      translate: (key: string) => {
        const dict: Record<string, string> = {
          TE_LANE_EDITOR: "Lanes",
          TE_TRACK_SCALE: "Track Scale",
        };
        return dict[key] || key;
      },
    };
    const host: any = {
      translationService,
      sectionsExpanded: { lanes: false, interfaces: false },
      cdr: { detectChanges: cdrSpy },
      getHelpSteps: () => [{ title: "Welcome", content: "Intro" }],
    };

    const targets = buildTrackUiTargets(translationService);
    expect(
      targets.some(
        (t) => t.id === "track-scale-select" && t.path === "track_scale",
      ),
    ).toBeTrue();

    const steps = resolveTrackHelpSteps(host, ["lane-editor-section"], {
      id: "m1",
      role: "assistant",
      text: "Add or configure track lanes here.",
    });
    expect(steps.length).toBe(1);
    expect(steps[0].selector).toBe("#lane-editor-section");
    steps[0].onEnter?.();
    expect(host.sectionsExpanded.lanes).toBeTrue();
    expect(cdrSpy).toHaveBeenCalled();
  });

  it("appends _# suffix when assistant proposes a duplicate track name", () => {
    const host: any = {
      editingTrack: { entity_id: "t1", name: "Club Track" },
      trackName: "Club Track",
      allTracks: [
        { entity_id: "t1", name: "Club Track" },
        { entity_id: "t2", name: "Speedway" },
      ],
      diffReview: new DiffReviewController(),
      sectionsExpanded: {},
      captureState: jasmine.createSpy("captureState"),
      getHelpSteps: () => [],
    };

    const ctx = buildTrackEditorContext(host);
    const filtered = ctx.filterProposedChanges!([
      { path: "name", value: "Speedway" },
    ]);
    expect(filtered).toEqual([{ path: "name", value: "Speedway_1" }]);

    ctx.startReview!([{ path: "name", value: "Speedway" }]);
    expect(host.diffReview.getItem("name")?.proposedValue).toBe("Speedway_1");
    host.diffReview.acceptAll();
    finishTrackDiffReview(host);
    expect(host.trackName).toBe("Speedway_1");
  });

  it("exposes interface sub-section targets only when added to the track and expands them onEnter across all 5 interfaces", () => {
    const translationService: any = {
      translate: (key: string) => {
        const dict: Record<string, string> = {
          AE_HEADER: "Arduino Configuration",
          AE_MAIN_HEADER: "Main Configuration",
          AE_BOARD_TYPE: "Board Type",
          TME_HEADER: "Trakmate Configuration",
          TME_MAIN_HEADER: "Main Configuration",
          TME_HAS_PER_LANE_RELAYS: "Has Per-Lane Relays",
          PHIDGET_HEADER: "Phidget Interface",
          PHIDGET_MAIN_HEADER: "Main Configuration",
          PHIDGET_DEVICE: "Device",
          BART_HEADER: "BART (BLE) Configuration",
          BART_MAIN_HEADER: "Main Configuration",
          BART_MIN_LAP_MS: "Minimum Lap Time (ms)",
          DSE_HEADER: "DS Configuration",
          DSE_MAIN_HEADER: "Main Configuration",
          DSE_TYPE: "DS Type",
        };
        return dict[key] || key;
      },
    };
    const hostWithoutInterfaces: any = {
      translationService,
      arduinoConfigs: [],
      trackmateConfigs: [],
      phidgetConfigs: [],
      bartConfigs: [],
      dsConfigs: [],
    };
    const emptyTargets = buildTrackUiTargets(
      translationService,
      hostWithoutInterfaces,
    );
    expect(
      emptyTargets.some((t) => t.id === "arduino-main-config-0"),
    ).toBeFalse();
    expect(emptyTargets.some((t) => t.id === "ds-main-config-0")).toBeFalse();

    const makeEditor = (rootKey: string, subKey: string) => ({
      sectionsExpanded: { [rootKey]: false, [subKey]: false } as any,
      cdr: { detectChanges: jasmine.createSpy("detectChanges") },
    });
    const arduinoEd = makeEditor("arduino", "main");
    const trakmateEd = makeEditor("trakmate", "main");
    const phidgetEd = makeEditor("phidget", "main");
    const bartEd = makeEditor("bart", "main");
    const dsEd = makeEditor("ds", "main");

    const hostWithAll: any = {
      translationService,
      sectionsExpanded: { interfaces: false },
      cdr: { detectChanges: jasmine.createSpy("detectChanges") },
      arduinoConfigs: [{}],
      trackmateConfigs: [{}],
      phidgetConfigs: [{}],
      bartConfigs: [{}],
      dsConfigs: [{}],
      arduinoEditors: { first: arduinoEd },
      trakmateEditors: { first: trakmateEd },
      phidgetEditors: { first: phidgetEd },
      bartEditors: { first: bartEd },
      dsEditors: { first: dsEd },
    };

    const fullTargets = buildTrackUiTargets(translationService, hostWithAll);
    const cases: [string, any, string][] = [
      ["arduino-main-config-0", arduinoEd, "arduino"],
      ["arduino-board-type-0", arduinoEd, "arduino"],
      ["trakmate-main-config-0", trakmateEd, "trakmate"],
      ["trakmate-per-lane-relays-0", trakmateEd, "trakmate"],
      ["phidget-main-config-0", phidgetEd, "phidget"],
      ["device-0", phidgetEd, "phidget"],
      ["bart-main-config-0", bartEd, "bart"],
      ["minLapMs-0", bartEd, "bart"],
      ["ds-main-config-0", dsEd, "ds"],
      ["dsType-0", dsEd, "ds"],
    ];
    for (const [targetId, ed, rootKey] of cases) {
      expect(fullTargets.some((t) => t.id === targetId)).toBeTrue();
      hostWithAll.sectionsExpanded.interfaces = false;
      const steps = resolveTrackHelpSteps(hostWithAll, [targetId], {
        id: targetId,
        role: "assistant",
        text: "Main Configuration breakdown",
      });
      expect(steps.length).toBe(1);
      expect(steps[0].selector).toBe(`#${targetId}`);
      steps[0].onEnter?.();
      expect(hostWithAll.sectionsExpanded.interfaces).toBeTrue();
      expect(ed.sectionsExpanded[rootKey]).toBeTrue();
      expect(ed.sectionsExpanded.main).toBeTrue();
    }
  });

  describe("guided setup for a new track", () => {
    function guidedHost(): any {
      return {
        editingTrack: { entity_id: "t1", name: "Old Track" },
        allTracks: [{ entity_id: "t1", name: "Old Track" }],
        trackName: "Old Track",
        numTrackSections: 100,
        trackScale: 1 / 32,
        lanes: [
          {
            entity_id: "a",
            foreground_color: "#000",
            background_color: "#fff",
            length: 40,
          },
        ],
        sectionsExpanded: { lanes: false },
        diffReview: new DiffReviewController(),
        getHelpSteps: () => [],
      };
    }

    it("creates the track first and opens the review once it exists", () => {
      const host = guidedHost();
      host.startNewTrack = jasmine
        .createSpy("startNewTrack")
        .and.callFake(() => {
          host.editingTrack = { entity_id: "t2", name: "New Track" };
          host.lanes = [
            {
              entity_id: "f1",
              foreground_color: "#111",
              background_color: "#e00",
              length: 100,
            },
          ];
        });
      const ctx = buildTrackEditorContext(host);
      const lanes = [
        {
          entity_id: "lane-1",
          foreground_color: "#fff",
          background_color: "#e53935",
          length: 32.8,
        },
        {
          entity_id: "lane-2",
          foreground_color: "#000",
          background_color: "#ffffff",
          length: 32.8,
        },
      ];
      ctx.startReview!([{ path: "lanes", value: lanes }], { createNew: true });
      expect(host.startNewTrack).toHaveBeenCalled();
      expect(host.diffReview.items.length).toBe(0);

      host._afterNewTrackCreated();
      const item = host.diffReview.items.find((i: any) => i.path === "lanes");
      expect(item.proposedValue[0].entity_id).toBe("f1");
      expect(item.proposedValue[0].background_color).toBe("#e00");
      expect(item.proposedValue[0].length).toBe(32.8);
      expect(item.proposedValue[1].entity_id).toBe("lane-2");
    });

    it("shows track scales by their usual name in the review", () => {
      expect(formatTrackScale(1 / 32)).toBe("1/32");
      expect(formatTrackScale(1)).toBe("1/1");
      expect(formatTrackScale(0.5)).toBe("0.5");
      expect(formatTrackScale(undefined)).toBe("—");
    });

    it("does nothing when the editor cannot start a new track", () => {
      expect(startNewTrackWithReview({}, [])).toBeFalse();
    });

    it("only merges lane colours into lane proposals", () => {
      const host = guidedHost();
      const out = withExistingLaneColors(host, [
        { path: "name", value: "X" },
        { path: "lanes", value: [{ background_color: "#123", length: 9 }] },
      ]);
      expect(out[0]).toEqual({ path: "name", value: "X" });
      expect(out[1].value[0]).toEqual({
        entity_id: "a",
        foreground_color: "#000",
        background_color: "#fff",
        length: 9,
      });
      expect(
        withExistingLaneColors({}, [{ path: "lanes", value: [{ x: 1 }] }])[0]
          .value[0],
      ).toEqual({ x: 1 });
    });

    it("does not drop unchanged values when the changes are for a new track", () => {
      const host = guidedHost();
      const ctx = buildTrackEditorContext(host);
      const changes = [{ path: "track_scale", value: 1 / 32 }];
      expect(
        ctx.filterProposedChanges!(changes, { createNew: true }).length,
      ).toBe(1);
      expect(ctx.filterProposedChanges!(changes).length).toBe(0);
    });
  });
});
