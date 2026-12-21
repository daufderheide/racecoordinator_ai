import { createCarAssistantHelper } from "@app/components/car-editor/car-editor-assistant.helper";
import { createDriverAssistantHelper } from "@app/components/driver-editor/driver-editor-assistant.helper";
import { createEventAssistantHelper } from "@app/components/event-editor/event-editor-assistant.helper";
import { createSeasonAssistantHelper } from "@app/components/season-editor/season-editor-assistant.helper";
import { createTeamAssistantHelper } from "@app/components/team-editor/team-editor-assistant.helper";
import { createUiEditorAssistantHelper } from "@app/components/ui-editor/ui-editor-assistant.helper";
import { Car } from "@app/models/car";
import { Driver } from "@app/models/driver";
import { Settings } from "@app/models/settings";
import { Team } from "@app/models/team";
import { getPageUiTargets } from "@app/services/page-ui-targets.registry";

import { DiffReviewController } from "./diff-review.controller";
import {
  readNestedPath,
  resolvePageAssistantHelpSteps,
  writeNestedPath,
} from "./diff-review-assistant.utils";

describe("Group A Editor Assistant Helpers & Group B UI Targets", () => {
  const mockTranslationService: any = {
    translate: (key: string) => key,
  };

  function createCdrSpy() {
    return {
      detectChanges: jasmine.createSpy("detectChanges"),
      markForCheck: jasmine.createSpy("markForCheck"),
    };
  }

  it("readNestedPath and writeNestedPath handle top-level and dotted paths", () => {
    const target: any = { name: "A", lapAudio: { type: "preset", text: "" } };
    expect(readNestedPath(target, "name")).toBe("A");
    expect(readNestedPath(target, "lapAudio.type")).toBe("preset");
    expect(readNestedPath(target, "missing.deep")).toBeUndefined();

    writeNestedPath(target, "lapAudio.type", "tts");
    writeNestedPath(target, "lapAudio.text", "{driver} {lapTime}");
    writeNestedPath(target, "bestLapAudio.type", "tts");

    expect(target.lapAudio.type).toBe("tts");
    expect(target.lapAudio.text).toBe("{driver} {lapTime}");
    expect(target.bestLapAudio.type).toBe("tts");
  });

  it("DriverEditor assistant helper creates unique new driver only on finishReview and expands audio section", () => {
    const existing = new Driver("d1", "Max", "Maxy");
    const host: any = {
      diffReview: new DiffReviewController(),
      editingDriver: existing,
      originalDriver: existing,
      selectedDriver: existing,
      selectedDriverId: "d1",
      allDrivers: [existing],
      isEditMode: false,
      isNameNicknameLinked: true,
      defaultDriverName: "",
      defaultDriverNickname: "",
      sectionsExpanded: { audio: false },
      undoManager: { resetTracking: jasmine.createSpy("resetTracking") },
      captureState: jasmine.createSpy("captureState"),
      updateDriver: jasmine.createSpy("updateDriver"),
      getHelpSteps: () => [],
      translationService: mockTranslationService,
      assistantService: { setReviewMode: jasmine.createSpy("setReviewMode") },
      cdr: createCdrSpy(),
    };

    const { context, coordinator } = createDriverAssistantHelper(host);
    expect(context.page).toBe("driver-editor");
    expect(
      context.allowedFields.some((f) => f.path === "penaltyAudio.type"),
    ).toBeTrue();

    context.startReview!(
      [
        { path: "name", value: "Max", reason: "Driver name" },
        { path: "lapAudio.type", value: "tts", reason: "Spoken laps" },
      ],
      { createNew: true },
    );

    // Zero-orphan: updateDriver must NOT be called during review start
    expect(host.updateDriver).not.toHaveBeenCalled();
    expect(host.sectionsExpanded.audio).toBeTrue();
    expect(host.diffReview.getItem("name")?.proposedValue).toBe("Max_1");

    // Cancel restores original driver without saving
    coordinator.cancelReview();
    expect(host.editingDriver).toBe(existing);
    expect(host.selectedDriverId).toBe("d1");
    expect(host.isEditMode).toBeFalse();
    expect(host.updateDriver).not.toHaveBeenCalled();

    // Start again, accept changes, and finishReview commits new driver
    context.startReview!(
      [
        { path: "name", value: "Max", reason: "Driver name" },
        { path: "lapAudio.type", value: "tts", reason: "Spoken laps" },
      ],
      { createNew: true },
    );
    host.diffReview.acceptAll();
    coordinator.finishReview();
    expect(host.selectedDriverId).toBe("new");
    expect(host.editingDriver.name).toBe("Max_1");
    expect(host.editingDriver.nickname).toBe("Max_1");
    expect(host.editingDriver.lapAudio.type).toBe("tts");
    expect(host.updateDriver).toHaveBeenCalledWith(false, true);
  });

  it("TeamEditor assistant helper supports createNew with unique name and cancel restore", () => {
    const existing = new Team("t1", "Red Bull", undefined, [], []);
    const host: any = {
      diffReview: new DiffReviewController(),
      editingTeam: existing,
      originalTeam: existing,
      selectedTeam: existing,
      selectedTeamId: "t1",
      allTeams: [existing],
      isEditMode: false,
      defaultTeamName: "",
      undoManager: { resetTracking: jasmine.createSpy("resetTracking") },
      captureState: jasmine.createSpy("captureState"),
      updateTeam: jasmine.createSpy("updateTeam"),
      getHelpSteps: () => [],
      translationService: mockTranslationService,
      assistantService: { setReviewMode: jasmine.createSpy("setReviewMode") },
      cdr: createCdrSpy(),
    };

    const { context, coordinator } = createTeamAssistantHelper(host);
    context.startReview!(
      [{ path: "name", value: "Red Bull", reason: "Create team" }],
      { createNew: true },
    );

    expect(host.diffReview.getItem("name")?.proposedValue).toBe("Red Bull_1");
    expect(host.updateTeam).not.toHaveBeenCalled();

    host.diffReview.acceptAll();
    coordinator.finishReview();
    expect(host.selectedTeamId).toBe("new");
    expect(host.editingTeam.name).toBe("Red Bull_1");
    expect(host.updateTeam).toHaveBeenCalledWith(false, true);
  });

  it("CarEditor assistant helper filters unchanged fields and commits createNew on finishReview", () => {
    const existing = new Car("c1", "Porsche 911", {
      brand: "Slot.it",
      carClass: "GT3",
      scale: "1/32",
      modified: false,
    });
    const host: any = {
      diffReview: new DiffReviewController(),
      editingCar: existing,
      originalCar: existing,
      selectedCar: existing,
      selectedCarId: "c1",
      allCars: [existing],
      isEditMode: false,
      defaultCarName: "",
      undoManager: { resetTracking: jasmine.createSpy("resetTracking") },
      captureState: jasmine.createSpy("captureState"),
      updateCar: jasmine.createSpy("updateCar"),
      getHelpSteps: () => [],
      translationService: mockTranslationService,
      assistantService: { setReviewMode: jasmine.createSpy("setReviewMode") },
      cdr: createCdrSpy(),
    };

    const { context, coordinator } = createCarAssistantHelper(host);
    const filtered = context.filterProposedChanges!(
      [
        { path: "scale", value: "1/32", reason: "Already 1/32" },
        { path: "modified", value: true, reason: "Modified car" },
      ],
      { createNew: false },
    );
    expect(filtered.map((c) => c.path)).toEqual(["modified"]);

    context.startReview!(
      [
        { path: "name", value: "Audi R8", reason: "New car" },
        { path: "scale", value: "1/24", reason: "1:24 scale" },
      ],
      { createNew: true },
    );
    expect(host.updateCar).not.toHaveBeenCalled();

    host.diffReview.acceptAll();
    coordinator.finishReview();
    expect(host.editingCar.name).toBe("Audi R8");
    expect(host.editingCar.scale).toBe("1/24");
    expect(host.updateCar).toHaveBeenCalledWith(false, true);
  });

  it("EventEditor assistant helper uses empty entity_id on createNew and calls performSaveEvent on finishReview", async () => {
    const existing = {
      entity_id: "e1",
      name: "Friday Night",
      description: "",
      auto_advance_time: 10,
      races: [{ raceId: "r1", maxDrivers: 0 }],
    };
    const host: any = {
      diffReview: new DiffReviewController(),
      editingEvent: existing,
      originalEvent: existing,
      selectedEventId: "e1",
      existingEvents: [existing],
      isEditMode: false,
      defaultEventName: "",
      undoManager: {
        resetTracking: jasmine.createSpy("resetTracking"),
        captureState: jasmine.createSpy("captureState"),
      },
      performSaveEvent: jasmine
        .createSpy("performSaveEvent")
        .and.returnValue(Promise.resolve({ entity_id: "e-created" })),
      generateUniqueName: (name: string) => `${name}_custom`,
      getHelpSteps: () => [],
      translationService: mockTranslationService,
      assistantService: { setReviewMode: jasmine.createSpy("setReviewMode") },
      cdr: createCdrSpy(),
    };

    const { context, coordinator } = createEventAssistantHelper(host);
    context.startReview!(
      [
        { path: "name", value: "Enduro Series", reason: "Event name" },
        { path: "auto_advance_time", value: 30, reason: "30s delay" },
      ],
      { createNew: true },
    );

    expect(host.editingEvent.entity_id).toBe("");
    expect(host.performSaveEvent).not.toHaveBeenCalled();

    host.diffReview.acceptAll();
    coordinator.finishReview();
    await Promise.resolve();
    expect(host.editingEvent.name).toBe("Enduro Series");
    expect(host.editingEvent.auto_advance_time).toBe(30);
    expect(host.performSaveEvent).toHaveBeenCalled();
    expect(host.selectedEventId).toBe("e-created");
  });

  it("SeasonEditor assistant helper uses empty entity_id on createNew and commits via performSaveSeason", async () => {
    const existing = {
      entity_id: "s1",
      name: "Winter 2026",
      drops: 1,
      races: [],
    };
    const host: any = {
      diffReview: new DiffReviewController(),
      editingSeason: existing,
      originalSeason: existing,
      selectedSeasonId: "s1",
      existingSeasons: [existing],
      isEditMode: false,
      defaultSeasonName: "",
      undoManager: { resetTracking: jasmine.createSpy("resetTracking") },
      captureState: jasmine.createSpy("captureState"),
      performSaveSeason: jasmine
        .createSpy("performSaveSeason")
        .and.returnValue(Promise.resolve({ entity_id: "s-created" })),
      generateUniqueName: (name: string) => name,
      getHelpSteps: () => [],
      translationService: mockTranslationService,
      assistantService: { setReviewMode: jasmine.createSpy("setReviewMode") },
      cdr: createCdrSpy(),
    };

    const { context, coordinator } = createSeasonAssistantHelper(host);
    context.startReview!(
      [
        { path: "name", value: "Spring Cup", reason: "Season name" },
        { path: "drops", value: 2, reason: "Drop 2 worst results" },
      ],
      { createNew: true },
    );

    expect(host.editingSeason.entity_id).toBe("");
    host.diffReview.acceptAll();
    coordinator.finishReview();
    await Promise.resolve();
    expect(host.editingSeason.name).toBe("Spring Cup");
    expect(host.editingSeason.drops).toBe(2);
    expect(host.performSaveSeason).toHaveBeenCalled();
    expect(host.selectedSeasonId).toBe("s-created");
  });

  it("UIEditor assistant helper edits singleton Settings, never creates new, and expands collapsed sections", () => {
    const settings = new Settings();
    settings.masterVolume = 100;
    settings.ttsRate = 1.0;

    const host: any = {
      diffReview: new DiffReviewController(),
      editingSettings: settings,
      sectionsExpanded: {
        customUIs: true,
        transition: false,
        audioSettings: false,
        voice: false,
      },
      undoManager: { resetTracking: jasmine.createSpy("resetTracking") },
      captureState: jasmine.createSpy("captureState"),
      getHelpSteps: () => [],
      translationService: mockTranslationService,
      assistantService: { setReviewMode: jasmine.createSpy("setReviewMode") },
      cdr: createCdrSpy(),
    };

    const { context, coordinator } = createUiEditorAssistantHelper(host);
    const filtered = context.filterProposedChanges!(
      [
        { path: "masterVolume", value: 100, reason: "Unchanged" },
        { path: "pageTransition", value: "fade", reason: "Smooth fade" },
        { path: "ttsRate", value: 0.9, reason: "Slightly slower speech" },
      ],
      { createNew: true },
    );
    expect(filtered.map((c) => c.path)).toEqual(["pageTransition", "ttsRate"]);

    context.startReview!(filtered, { createNew: true });
    expect(host.sectionsExpanded.transition).toBeTrue();
    expect(host.sectionsExpanded.voice).toBeTrue();
    // Nothing in the Sound card changes, so it stays closed.
    expect(host.sectionsExpanded.audioSettings).toBeFalse();

    host.diffReview.acceptAll();
    coordinator.finishReview();
    expect(host.editingSettings.pageTransition).toBe("fade");
    expect(host.editingSettings.ttsRate).toBe(0.9);
    expect(host.captureState).toHaveBeenCalled();
  });

  it("resolvePageAssistantHelpSteps and Group B UI target registry cover enriched selectors", () => {
    const steps = resolvePageAssistantHelpSteps(
      "driver-editor",
      ["driver-false-start-audio"],
      () => [
        {
          targetId: "driver-audio-section",
          title: "Audio",
          content: "",
          position: "left",
        },
      ],
      {
        answer: "False Start Audio plays when a driver jumps the start.",
      } as any,
      mockTranslationService,
    );
    expect(steps.length).toBe(1);
    expect(steps[0].selector).toBe("#driver-false-start-audio");

    expect(
      getPageUiTargets("driver-editor", mockTranslationService).map(
        (t) => t.id,
      ),
    ).toContain("driver-lap-audio");
    expect(
      getPageUiTargets("database-manager", mockTranslationService).map(
        (t) => t.id,
      ),
    ).toContain("activate-db-btn");
    expect(
      getPageUiTargets("asset-manager", mockTranslationService).map(
        (t) => t.id,
      ),
    ).toContain("btn-new-audio-set");
    expect(
      getPageUiTargets("raceday-setup", mockTranslationService).map(
        (t) => t.id,
      ),
    ).toContain("btn-sort-by-ranking");
    expect(
      getPageUiTargets("elo-explorer", mockTranslationService).map((t) => t.id),
    ).toContain("ledger-toggle-exclusion-btn");
    expect(
      getPageUiTargets("car-stats", mockTranslationService).map((t) => t.id),
    ).toContain("cs-filter-track");
    expect(
      getPageUiTargets("modify-heats", mockTranslationService).map((t) => t.id),
    ).toContain("lane-choice-reset-btn");
  });
});
