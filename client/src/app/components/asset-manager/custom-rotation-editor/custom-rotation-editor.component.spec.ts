import { NO_ERRORS_SCHEMA } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { of } from "rxjs";
import { DataService } from "@app/data.service";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { ICustomHeat } from "@app/proto/antigravity";
import { HelpLinkService } from "@app/services/help-link.service";
import { LoggerService } from "@app/services/logger.service";
import { TranslationService } from "@app/services/translation.service";
import { MOCK_TRACK_INSTANCES } from "@app/testing/data/tracks_data";
import { provideMockAuthService } from "@app/testing/mock-auth.service";
import {
  mockDataService,
  mockLoggerService,
  mockRouter,
  mockTranslationService,
  resetMocks,
} from "@app/testing/unit-test-mocks";

import { CustomRotationEditorComponent } from "./custom-rotation-editor.component";
import { initializeRotationOriginalHeatNumbers } from "./rotation-editor.utils";
import { buildSingleRotationExportJson } from "./rotation-export.utils";

describe("CustomRotationEditorComponent", () => {
  let component: CustomRotationEditorComponent;
  let fixture: ComponentFixture<CustomRotationEditorComponent>;
  let mockHelpLinkService: jasmine.SpyObj<HelpLinkService>;

  beforeEach(async () => {
    mockHelpLinkService = jasmine.createSpyObj("HelpLinkService", ["openHelp"]);

    TestBed.configureTestingModule({
      imports: [FormsModule, CustomRotationEditorComponent, TranslatePipe],
      providers: [
        provideMockAuthService(),
        { provide: DataService, useValue: mockDataService },
        { provide: LoggerService, useValue: mockLoggerService },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: Router, useValue: mockRouter },
        { provide: HelpLinkService, useValue: mockHelpLinkService },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({}),
            snapshot: {
              paramMap: { get: () => null },
              queryParamMap: { get: () => null },
            },
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CustomRotationEditorComponent);
    component = fixture.componentInstance;

    // Set up default behavior for getTracks
    mockDataService.getTracks.and.returnValue(of(MOCK_TRACK_INSTANCES));
    mockDataService.saveCustomRotation = jasmine
      .createSpy("saveCustomRotation")
      .and.returnValue(of({}));
  });

  afterEach(() => {
    resetMocks();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should use AM_ROTATION_EDITOR titleKey and bind itemName to internalAssetName", () => {
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css("app-editor-title"));
    expect(titleEl).toBeTruthy();
    expect(titleEl.componentInstance.titleKey()).toBe("AM_ROTATION_EDITOR");
    expect(titleEl.componentInstance.itemName()).toBe(
      "New Custom Rotation Set 1",
    );
    expect(titleEl.componentInstance.showZoom()).toBeTrue();

    const headerEl = titleEl.nativeElement.querySelector(".header");
    expect(headerEl.classList.contains("has-zoom")).toBeTrue();

    component.internalAssetName = "Sprint Cup";
    fixture.detectChanges();
    expect(titleEl.componentInstance.itemName()).toBe("Sprint Cup");
  });

  it("should initialize with no rotations if none provided", () => {
    fixture.detectChanges();
    expect(component.internalRotations.length).toBe(0);
  });

  it("should display empty state with translation key when no rotations exist", () => {
    fixture.detectChanges();
    expect(component.internalRotations.length).toBe(0);

    const compiled = fixture.nativeElement as HTMLElement;
    const emptyStateText = compiled.querySelector(".empty-state-text");
    expect(emptyStateText).toBeTruthy();
    expect(emptyStateText?.textContent).toContain("AM_HELP_EMPTY_ROTATIONS");

    const learnMoreLink = compiled.querySelector(
      "#custom-rotation-learn-more-link",
    );
    expect(learnMoreLink).toBeTruthy();
    expect(learnMoreLink?.textContent).toContain(
      "AM_LEARN_MORE_CUSTOM_ROTATIONS",
    );
  });

  it("should render updated empty state message when AM_HELP_EMPTY_ROTATIONS is translated", () => {
    mockTranslationService.translate.and.callFake((key: string) => {
      if (key === "AM_HELP_EMPTY_ROTATIONS") {
        return "Import rotation files or create one or more custom rotations for your new set.";
      }
      return key;
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const emptyStateText = compiled.querySelector(".empty-state-text");
    expect(emptyStateText?.textContent).toContain(
      "Import rotation files or create one or more custom rotations for your new set.",
    );
  });

  it("should call helpLinkService.openHelp with custom-rotations when openLearnMore is called", () => {
    component.openLearnMore();
    expect(mockHelpLinkService.openHelp).toHaveBeenCalledWith(
      "custom-rotations",
    );
  });

  it("should prevent default and stop propagation when openLearnMore is called with event", () => {
    const mockEvent = jasmine.createSpyObj("Event", [
      "preventDefault",
      "stopPropagation",
    ]);
    component.openLearnMore(mockEvent);
    expect(mockEvent.preventDefault).toHaveBeenCalled();
    expect(mockEvent.stopPropagation).toHaveBeenCalled();
    expect(mockHelpLinkService.openHelp).toHaveBeenCalledWith(
      "custom-rotations",
    );
  });

  it("should trigger openLearnMore when clicking the empty state learn more link", () => {
    spyOn(component, "openLearnMore");
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const learnMoreLink = compiled.querySelector(
      "#custom-rotation-learn-more-link",
    ) as HTMLAnchorElement;
    expect(learnMoreLink).toBeTruthy();
    learnMoreLink.click();

    expect(component.openLearnMore).toHaveBeenCalled();
  });

  it("should call openLearnMore when help event is emitted from app-editor-title", () => {
    spyOn(component, "openLearnMore");
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css("app-editor-title"));
    expect(titleEl).toBeTruthy();
    titleEl.triggerEventHandler("help", null);

    expect(component.openLearnMore).toHaveBeenCalled();
  });

  it("should load tracks and select the first one by default", fakeAsync(() => {
    fixture.detectChanges();
    tick();
    expect(mockDataService.getTracks).toHaveBeenCalled();
    expect(component.tracks.length).toBe(MOCK_TRACK_INSTANCES.length);
    expect(component.selectedTrackId).toBe(MOCK_TRACK_INSTANCES[0].entity_id);
  }));

  it("should update internalNumLanes when track changes", fakeAsync(() => {
    fixture.detectChanges();
    tick();

    // Add a rotation so it exists
    component.addRotation();

    // Change track to t2 (which has 4 lanes, t1 has 2)
    component.selectedTrackId = "t2";
    component.onTrackChange();

    expect(component.internalNumLanes).toBe(4);
    expect(component.internalRotations[0].heats![0].driverIndices?.length).toBe(
      4,
    );
  }));

  it("should open track pulldown and select a different track from the UI", fakeAsync(() => {
    fixture.detectChanges();
    tick();

    expect(component.selectedTrackId).toBe("t1");
    expect(component.internalNumLanes).toBe(2);

    const trackSelectEl: HTMLElement = fixture.nativeElement.querySelector(
      "#custom-rotation-track-select",
    );
    expect(trackSelectEl).toBeTruthy();

    const trigger: HTMLElement | null = trackSelectEl.querySelector(
      ".custom-select-trigger",
    );
    expect(trigger).toBeTruthy();
    trigger!.click();
    fixture.detectChanges();
    tick();

    expect(trackSelectEl.classList.contains("open")).toBeTrue();
    const dropdown = trackSelectEl.querySelector(".custom-select-dropdown");
    expect(dropdown).toBeTruthy();

    const optionT2: HTMLElement | null = trackSelectEl.querySelector(
      ".custom-select-option[data-value='t2']",
    );
    expect(optionT2).toBeTruthy();
    optionT2!.click();
    fixture.detectChanges();
    tick();

    expect(trackSelectEl.classList.contains("open")).toBeFalse();
    expect(component.selectedTrackId).toBe("t2");
    expect(component.internalNumLanes).toBe(4);
  }));

  it("should add and remove rotations", () => {
    fixture.detectChanges();
    expect(component.internalRotations.length).toBe(0);

    component.addRotation();
    expect(component.internalRotations.length).toBe(1);
    expect(component.internalRotations[0].description).toBe("");

    component.removeRotation(0);
    expect(component.internalRotations.length).toBe(0);
  });

  it("should add and remove heats", () => {
    fixture.detectChanges();
    component.addRotation();
    const rotation = component.internalRotations[0];
    expect(rotation.heats?.length).toBe(1);

    component.addHeat(rotation);
    expect(rotation.heats?.length).toBe(2);

    component.removeHeat(rotation, 0);
    expect(rotation.heats?.length).toBe(1);
  });

  it("should call saveCustomRotation and emit saved output on save", fakeAsync(() => {
    fixture.detectChanges();
    component.internalAssetName = "Test Rotation";
    component.addRotation(); // Ensure at least 1 rotation exists
    mockDataService.saveCustomRotation.calls.reset(); // Reset calls from autoSave inside addRotation

    const savedSpy = spyOn(component.saved, "emit");
    component.save();

    expect(mockDataService.saveCustomRotation).toHaveBeenCalledWith(
      "Test Rotation",
      component.internalNumLanes,
      component.internalRotations,
      undefined,
    );
    tick();
    expect(savedSpy).toHaveBeenCalled();
    expect(component.isSaving).toBeFalse();
  }));

  it("should emit cancelled output on cancel", () => {
    const cancelledSpy = spyOn(component.cancelled, "emit");
    component.cancel();
    expect(cancelledSpy).toHaveBeenCalled();
  });

  describe("Routing and Navigation", () => {
    it("should navigate back to asset-manager on cancel", () => {
      fixture.detectChanges();
      mockRouter.navigate.calls.reset();
      component.cancel();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/asset-manager"], {
        queryParams: {
          from: null,
          returnUrl: null,
        },
      });
    });

    it("should navigate back to asset-manager on successful save", fakeAsync(() => {
      fixture.detectChanges();
      component.internalAssetName = "Test Rotation";
      component.addRotation(); // Ensure at least 1 rotation exists
      mockDataService.saveCustomRotation.calls.reset(); // Reset calls from autoSave inside addRotation
      mockRouter.navigate.calls.reset();
      component.save();
      tick();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/asset-manager"], {
        queryParams: {
          from: null,
          returnUrl: null,
        },
      });
    }));

    it("should load asset data when id query param is provided", fakeAsync(() => {
      const mockAsset = {
        name: "Route Loaded Asset",
        numLanes: 4,
        customRotations: [
          {
            numDrivers: 4,
            heats: [{ driverIndices: [1, 2, 3, 4] }],
          },
        ],
        model: { entityId: "route-id-123" },
      };

      const activatedRoute = TestBed.inject(ActivatedRoute);
      spyOn(activatedRoute.snapshot.queryParamMap, "get").and.callFake(
        (key: string) => {
          if (key === "id") return "route-id-123";
          return null;
        },
      );

      mockDataService.listAssets.and.returnValue(of([mockAsset as any]));

      component.ngOnInit();
      tick();

      expect(component.internalAssetId).toBe("route-id-123");
      expect(component.internalAssetName).toBe("Route Loaded Asset");
      expect(component.internalNumLanes).toBe(4);
      expect(component.internalRotations.length).toBe(1);
      expect(component.internalRotations[0].numDrivers).toBe(4);
      // The only rotation's tab is open
      expect(component.activeRotationIdx).toBe(0);
      expect(component.internalRotations[0].isExpanded).toBeTrue();
    }));

    it("should open only the first rotation's tab when opening an asset with multiple rotations", fakeAsync(() => {
      const mockAsset = {
        name: "Multi Rotation Asset",
        numLanes: 4,
        customRotations: [
          { numDrivers: 4, heats: [{ driverIndices: [1, 2, 3, 4] }] },
          { numDrivers: 6, heats: [{ driverIndices: [1, 2, 3, 4] }] },
        ],
        model: { entityId: "multi-rot-id" },
      };

      const activatedRoute = TestBed.inject(ActivatedRoute);
      spyOn(activatedRoute.snapshot.queryParamMap, "get").and.callFake(
        (key: string) => (key === "id" ? "multi-rot-id" : null),
      );
      mockDataService.listAssets.and.returnValue(of([mockAsset as any]));

      component.ngOnInit();
      tick();
      fixture.detectChanges();

      expect(component.internalRotations.length).toBe(2);
      expect(component.activeRotationIdx).toBe(0);
      expect(component.activeRotation).toBe(component.internalRotations[0]);
      expect(component.internalRotations.map((r) => r.isExpanded)).toEqual([
        true,
        false,
      ]);
      // Only the open rotation's lanes are drop targets
      expect(component.heatDropListIds).toEqual([
        "driver-pool",
        "step-up-pool",
        "rot-0-heat-0-lane-0",
        "rot-0-heat-0-lane-1",
        "rot-0-heat-0-lane-2",
        "rot-0-heat-0-lane-3",
      ]);
      expect(
        fixture.nativeElement.querySelectorAll(".rotation-tab:not(.add)")
          .length,
      ).toBe(2);
      expect(fixture.nativeElement.querySelectorAll(".heat-card").length).toBe(
        1,
      );
    }));

    it("should open only the first rotation's tab when initialized from input rotations", fakeAsync(() => {
      fixture.componentRef.setInput("rotations", [
        { numDrivers: 4, heats: [{ driverIndices: [1, 2, 3, 4] }] },
        { numDrivers: 5, heats: [{ driverIndices: [1, 2, 3, 4] }] },
      ]);
      fixture.detectChanges();
      tick();

      expect(component.internalRotations.length).toBe(2);
      expect(component.activeRotationIdx).toBe(0);
      expect(component.internalRotations.map((r) => r.isExpanded)).toEqual([
        true,
        false,
      ]);
    }));
  });

  describe("Validation", () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.addRotation();
    });

    it("should identify heat with duplicate drivers as error", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [
        { driverIndices: [1, 2, 1, 3] }, // Driver 1 is in lane 1 and 3
      ];

      expect(component.heatHasError(rotation, 0)).toBeTrue();
      expect(component.hasValidationErrors()).toBeTrue();
    });

    it("should identify heat with unique drivers as valid", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [{ driverIndices: [1, 2, 3, 4] }];

      expect(component.heatHasError(rotation, 0)).toBeFalse();
      expect(component.hasValidationErrors()).toBeFalse();
    });

    it("should ignore 0 (sit-out) for duplicate checks", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [
        { driverIndices: [0, 0, 1, 2] }, // Multiple sit-outs are fine
      ];

      expect(component.heatHasError(rotation, 0)).toBeFalse();
      expect(component.hasValidationErrors()).toBeFalse();
    });

    it("should prevent save if validation errors exist", fakeAsync(() => {
      fixture.detectChanges();
      component.internalAssetName = "Test Rotation";
      const rotation = component.internalRotations[0];
      rotation.heats = [
        { driverIndices: [1, 1, 2, 3] }, // Error
      ];
      mockDataService.saveCustomRotation.calls.reset(); // Reset calls from autoSave in addRotation

      component.save();
      expect(mockDataService.saveCustomRotation).not.toHaveBeenCalled();
    }));

    it("should identify driver assigned to multiple groups as a group conflict", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [
        { driverIndices: [1, 2, 3, 4], group: 0 },
        { driverIndices: [1, 5, 6, 7], group: 1 }, // Driver 1 is in group 0 and group 1
      ];

      expect(component.getDriverGroupConflicts(rotation).has(1)).toBeTrue();
      expect(component.driverHasGroupConflict(rotation, 1)).toBeTrue();
      expect(component.heatHasGroupConflict(rotation, 0)).toBeTrue();
      expect(component.heatHasGroupConflict(rotation, 1)).toBeTrue();
      expect(component.hasValidationErrors()).toBeTrue();
    });

    it("should identify driver in only one group as valid", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [
        { driverIndices: [1, 2, 3, 4], group: 0 },
        { driverIndices: [1, 2, 3, 4], group: 0 }, // Driver 1 is in group 0 only
      ];

      expect(component.getDriverGroupConflicts(rotation).has(1)).toBeFalse();
      expect(component.driverHasGroupConflict(rotation, 1)).toBeFalse();
      expect(component.heatHasGroupConflict(rotation, 0)).toBeFalse();
      expect(component.hasValidationErrors()).toBeFalse();
    });

    it("should identify error in any rotation if multiple exist", () => {
      fixture.detectChanges();
      component.addRotation(); // Now has 2 rotations

      // Valid rotation 1
      component.internalRotations[0].heats = [{ driverIndices: [1, 2, 3, 4] }];
      // Invalid rotation 2
      component.internalRotations[1].heats = [{ driverIndices: [1, 1, 2, 3] }];

      expect(component.hasValidationErrors()).toBeTrue();
    });
  });

  describe("Lane Equality Diagnostics", () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.addRotation();
    });

    it("should identify a perfectly equal rotation as equal", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.numDrivers = 2;
      component.internalNumLanes = 2;
      rotation.heats = [{ driverIndices: [1, 2] }, { driverIndices: [2, 1] }];

      expect(component.isRotationEqual(rotation)).toBeTrue();

      component.showEqualityReport(rotation, 0);
      expect(component.equalityReport).toEqual([
        { key: "AM_REPORT_ALL_EQUAL" },
      ]);
    });

    it("should identify inequality when a driver is missing a lane", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.numDrivers = 2;
      component.internalNumLanes = 2;
      rotation.heats = [
        { driverIndices: [1, 2] },
        { driverIndices: [1, 2] }, // Driver 1 is in lane 1 twice, Driver 2 is in lane 2 twice
      ];

      expect(component.isRotationEqual(rotation)).toBeFalse();

      component.showEqualityReport(rotation, 0);
      // Pairwise comparisons:
      // Lane 1: D1 has 2, D2 has 0 -> Report
      // Lane 2: D1 has 0, D2 has 2 -> Report
      expect(component.equalityReport?.length).toBeGreaterThan(0);
      const lane1Diff = component.equalityReport?.find(
        (r) => r.params?.lane === 1,
      );
      expect(lane1Diff.key).toBe("AM_REPORT_LANE_DIFF");
      expect(lane1Diff.params.d1).toBe("1");
      expect(lane1Diff.params.count1).toBe(2);
      expect(lane1Diff.params.d2).toBe("2");
      expect(lane1Diff.params.count2).toBe(0);
    });

    it("should handle empty rotations", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [];

      expect(component.isRotationEqual(rotation)).toBeFalse();

      component.showEqualityReport(rotation, 0);
      expect(component.equalityReport).toEqual([
        { key: "AM_REPORT_NO_DRIVERS" },
      ]);
    });

    it("should allow individual sit-out (empty) lanes without reporting invalid driver", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.numDrivers = 2;
      component.internalNumLanes = 3;
      rotation.heats = [
        { driverIndices: [1, 2, 0] }, // Lane 3 is an empty lane (0)
        { driverIndices: [2, 1, 0] }, // Lane 3 is an empty lane (0)
      ];

      component.showEqualityReport(rotation, 0);

      expect(component.isRotationEqual(rotation)).toBeTrue();
      expect(component.equalityReport).toEqual([
        { key: "AM_REPORT_ALL_EQUAL" },
      ]);
    });

    it("should report completely empty heats as AM_REPORT_EMPTY_HEAT", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.numDrivers = 2;
      component.internalNumLanes = 2;
      rotation.heats = [
        { driverIndices: [0, 0] }, // Heat 1 is completely empty
        { driverIndices: [1, 2] },
      ];

      component.showEqualityReport(rotation, 0);
      const emptyReport = component.equalityReport?.find(
        (r) => r.key === "AM_REPORT_EMPTY_HEAT",
      );
      expect(emptyReport).toBeDefined();
      expect(emptyReport.params.heat).toBe(1);
    });

    it("should identify invalid driver indices in report", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.numDrivers = 2;
      component.internalNumLanes = 2;
      rotation.heats = [
        { driverIndices: [1, 3] }, // Driver 3 is invalid (max is 2)
      ];

      component.showEqualityReport(rotation, 0);
      const invalidReport = component.equalityReport?.find(
        (r) => r.key === "AM_REPORT_INVALID_DRIVER",
      );
      expect(invalidReport).toBeDefined();
      expect(invalidReport.params.driver).toBe("3");
      expect(invalidReport.params.heat).toBe(1);
    });

    it("should handle singular/plural heat labels in report params", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.numDrivers = 2;
      component.internalNumLanes = 2;
      rotation.heats = [
        { driverIndices: [1, 2] },
        { driverIndices: [1, 0] }, // Lane 1: D1 has 2, D2 has 0. Lane 2: D1 has 0, D2 has 1.
      ];

      component.showEqualityReport(rotation, 0);

      // Check lane 2 where count is 1
      const lane2Diff = component.equalityReport?.find(
        (r) => r.params?.lane === 2 && r.params?.d2 === "2",
      );
      expect(lane2Diff.params.count2).toBe(1);
      expect(lane2Diff.params.heat2).toBe("AM_LABEL_HEAT_SINGULAR");

      // Check lane 1 where count is 2
      const lane1Diff = component.equalityReport?.find(
        (r) => r.params?.lane === 1,
      );
      expect(lane1Diff.params.count1).toBe(2);
      expect(lane1Diff.params.heat1).toBe("AM_LABEL_HEAT_PLURAL");
    });

    it("should dynamically re-evaluate lane equality when heats are mutated via signature caching", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.numDrivers = 2;
      component.internalNumLanes = 2;
      rotation.heats = [{ driverIndices: [1, 2] }, { driverIndices: [2, 1] }];

      // Initial check (cache it as equal)
      expect(component.isRotationEqual(rotation)).toBeTrue();

      // Mutate the heats directly in-place (causing inequality)
      rotation.heats = [{ driverIndices: [1, 2] }, { driverIndices: [1, 2] }];

      // It should detect the change via signature-based cache miss and return false
      expect(component.isRotationEqual(rotation)).toBeFalse();
    });

    it("should recalculate cache when track lane count changes", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.numDrivers = 2;
      component.internalNumLanes = 2;
      rotation.heats = [{ driverIndices: [1, 2] }, { driverIndices: [2, 1] }];

      // Initial equal check
      expect(component.isRotationEqual(rotation)).toBeTrue();

      // A re-check writes rotation.isEqual; clear it to see whether one runs
      rotation.isEqual = undefined;
      component.isRotationEqual(rotation);
      expect(rotation.isEqual).toBeUndefined(); // cache hit, no re-check

      // Mutate track lanes
      component.internalNumLanes = 3;

      // Cache signature includes internalNumLanes, so it should re-evaluate
      component.isRotationEqual(rotation);
      expect(rotation.isEqual).toBeDefined();
    });

    it("should call validateAllRotationsLaneEquality on track selection / loading tracks", fakeAsync(() => {
      spyOn(component, "validateAllRotationsLaneEquality").and.callThrough();
      component.ngOnInit();
      tick();
      fixture.detectChanges();
      expect(component.validateAllRotationsLaneEquality).toHaveBeenCalled();
    }));

    it("should call validateAllRotationsLaneEquality on autoSave / undo-redo events", () => {
      fixture.detectChanges();
      spyOn(component, "validateAllRotationsLaneEquality").and.callThrough();
      component.autoSave("push");
      expect(component.validateAllRotationsLaneEquality).toHaveBeenCalled();
    });

    it("should call validateAllRotationsLaneEquality when saving the asset configuration", fakeAsync(() => {
      fixture.detectChanges();
      component.internalAssetName = "Test Rotation Asset";
      spyOn(component, "validateAllRotationsLaneEquality").and.callThrough();
      component.save();
      tick();
      expect(component.validateAllRotationsLaneEquality).toHaveBeenCalled();
    }));
  });

  describe("Import Rotation", () => {
    const validJson = JSON.stringify({
      Version: "1.0",
      NumDrivers: 5,
      NumLanes: 4,
      Heats: [
        { Drivers: [1, 2, 3, 4] },
        { Drivers: [2, 3, 4, 5] },
        { Drivers: [3, 4, 5, 1] },
        { Drivers: [4, 5, 1, 2] },
        { Drivers: [5, 1, 2, 3] },
      ],
    });

    const lenientJson = `{
      Version: "1.0",
      NumDrivers: 6,
      'NumLanes': 4,
      Heats: [
        { 'Drivers': [1, 2, 3, 4] }
      ]
    }`;

    const createMockFile = (content: string, name: string) => {
      const file = new File([content], name, { type: "application/json" });
      return file;
    };

    const createImportEvent = (files: File[]) => {
      return {
        target: {
          files: files,
          value: "",
        },
      } as any as Event;
    };

    it("should successfully import a valid JSON rotation", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      component.internalRotations = [];

      const file = createMockFile(validJson, "rotation5.json");
      const event = createImportEvent([file]);

      await component.onImportFiles(event);

      expect(component.internalRotations.length).toBe(1);
      expect(component.internalRotations[0].numDrivers).toBe(5);
      expect(component.internalRotations[0].description).toBe("rotation5");
      expect(component.internalRotations[0].heats?.length).toBe(5);
      expect(component.importSummary?.[0].success).toBeTrue();
      expect(component.importSummary?.[0].key).toBe("AM_IMPORT_SUCCESS");
    });

    it("should handle lenient JSON with single quotes and unquoted keys", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      component.internalRotations = [];

      const file = createMockFile(lenientJson, "lenient.json");
      const event = createImportEvent([file]);

      await component.onImportFiles(event);

      expect(component.internalRotations.length).toBe(1);
      expect(component.internalRotations[0].numDrivers).toBe(6);
      expect(component.importSummary?.[0].success).toBeTrue();
    });

    it("should assume RC1 import and convert 0-indexed drivers/groups if there is no version field", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      const rc1Json = JSON.stringify({
        NumDrivers: 4,
        NumLanes: 4,
        Heats: [{ Drivers: [3, 0, 1, 2], Group: 1 }], // 0-based drivers and groups
      });

      const file = createMockFile(rc1Json, "rc1.json");
      const event = createImportEvent([file]);

      // Remove default rotation to avoid duplicate error
      component.internalRotations = [];

      await component.onImportFiles(event);

      expect(component.internalRotations[0].heats?.[0].driverIndices).toEqual([
        4, 1, 2, 3,
      ]);
      expect(component.internalRotations[0].heats?.[0].group).toBe(1);
      expect(component.internalRotations[0].description).toBe("rc1");
    });

    it("should treat -1 and negative driver indices as empty lanes (0) when importing RC1 rotation without version", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      const rc1Json = JSON.stringify({
        NumDrivers: 4,
        NumLanes: 4,
        Heats: [{ Drivers: [-1, 0, 1, 2], Group: 0 }],
      });

      const file = createMockFile(rc1Json, "rc1_empty.json");
      const event = createImportEvent([file]);

      component.internalRotations = [];

      await component.onImportFiles(event);

      expect(component.internalRotations[0].heats?.[0].driverIndices).toEqual([
        0, 1, 2, 3,
      ]);
      expect(
        component.internalRotations[0].heats?.[0].isStepUpBoundary,
      ).toBeFalse();
      expect(component.internalRotations[0].heats?.[0].step).toBe(1);
    });

    it("should treat negative driver indices as empty lanes (0) when importing RC1 rotation with version < 1", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      const rc1Json = JSON.stringify({
        Version: "0.9",
        NumDrivers: 4,
        NumLanes: 4,
        Heats: [{ Drivers: [-2, -1, 0, 1], Group: 1 }],
      });

      const file = createMockFile(rc1Json, "rc1_v09.json");
      const event = createImportEvent([file]);

      component.internalRotations = [];

      await component.onImportFiles(event);

      expect(component.internalRotations[0].heats?.[0].driverIndices).toEqual([
        0, 0, 1, 2,
      ]);
      expect(
        component.internalRotations[0].heats?.[0].isStepUpBoundary,
      ).toBeFalse();
      expect(component.internalRotations[0].heats?.[0].step).toBe(1);
    });

    it("should assume standard import and NOT convert 0-indexed drivers if there is a version field", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      const standardWithVersionJson = JSON.stringify({
        Version: "1.0",
        NumDrivers: 4,
        NumLanes: 4,
        Heats: [{ Drivers: [3, 0, 1, 2], Group: 1 }],
      });

      const file = createMockFile(
        standardWithVersionJson,
        "standard_versioned.json",
      );
      const event = createImportEvent([file]);

      component.internalRotations = [];

      await component.onImportFiles(event);

      // Drivers should remain 0-indexed values unmodified (3 becomes 3, 0 becomes 0, etc.)
      expect(component.internalRotations[0].heats?.[0].driverIndices).toEqual([
        3, 0, 1, 2,
      ]);
      // Group should be converted 1 -> 0 (standard 1-based to internal 0-based)
      expect(component.internalRotations[0].heats?.[0].group).toBe(0);
      expect(component.internalRotations[0].description).toBe(
        "standard_versioned",
      );
    });

    it("should retain explicit description when importing a file that includes Description", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      const jsonWithDesc = JSON.stringify({
        Version: "1.0",
        NumDrivers: 8,
        NumLanes: 4,
        Description: "EURO D18 G3-666 X>1",
        Heats: [{ Drivers: [1, 2, 3, 4], Group: 1 }],
      });

      const file = createMockFile(jsonWithDesc, "custom_import_file.json");
      const event = createImportEvent([file]);

      component.internalRotations = [];
      await component.onImportFiles(event);

      expect(component.internalRotations[0].description).toBe(
        "EURO D18 G3-666 X>1",
      );
    });

    it("should correctly import the user's exact RC1 rotation file with 0-based drivers and groups", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;

      const rc1Json = JSON.stringify({
        NumDrivers: 32,
        NumLanes: 4,
        Heats: [
          { Group: 0, Drivers: [3, 0, 1, 2] },
          { Group: 7, Drivers: [28, 30, 31, 29] },
        ],
      });

      const file = createMockFile(rc1Json, "user_rc1.json");
      const event = createImportEvent([file]);

      // Remove default rotation to avoid duplicate error
      component.internalRotations = [];

      await component.onImportFiles(event);

      expect(component.internalRotations.length).toBe(1);
      const rot = component.internalRotations[0];
      expect(rot.numDrivers).toBe(32);
      expect(rot.heats?.length).toBe(2);

      // First heat: Drivers [3, 0, 1, 2] should map to [4, 1, 2, 3], Group 0 should map to 0
      expect(rot.heats?.[0].driverIndices).toEqual([4, 1, 2, 3]);
      expect(rot.heats?.[0].group).toBe(0);

      // Last heat: Drivers [28, 30, 31, 29] should map to [29, 31, 32, 30], Group 7 should map to 7
      expect(rot.heats?.[1].driverIndices).toEqual([29, 31, 32, 30]);
      expect(rot.heats?.[1].group).toBe(7);
    });

    it("should import 1-based drivers and groups correctly for standard import", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      const standardJson = JSON.stringify({
        Version: "1.0",
        NumDrivers: 4,
        NumLanes: 4,
        Heats: [{ Drivers: [4, 1, 2, 3], Group: 2 }], // 1-based drivers and groups
      });

      const file = createMockFile(standardJson, "standard.json");
      const event = createImportEvent([file]);

      // Remove default rotation to avoid duplicate error
      component.internalRotations = [];

      await component.onImportFiles(event);

      expect(component.internalRotations[0].heats?.[0].driverIndices).toEqual([
        4, 1, 2, 3,
      ]);
      expect(component.internalRotations[0].heats?.[0].group).toBe(1);
      expect(component.internalRotations[0].description).toBe("standard"); // 2 - 1 = 1 internal 0-based group
    });

    it("should report error for invalid JSON", async () => {
      fixture.detectChanges();
      const file = createMockFile("invalid{json", "bad.json");
      const event = createImportEvent([file]);

      await component.onImportFiles(event);

      expect(component.importSummary?.[0].success).toBeFalse();
      expect(component.importSummary?.[0].key).toBe(
        "AM_IMPORT_ERR_INVALID_JSON",
      );
    });

    it("should report error for missing required fields", async () => {
      fixture.detectChanges();
      const missingFieldsJson = JSON.stringify({
        Version: "1.0",
        NumDrivers: 4,
        // Missing NumLanes and Heats
      });
      const file = createMockFile(missingFieldsJson, "missing.json");
      const event = createImportEvent([file]);

      await component.onImportFiles(event);

      expect(component.importSummary?.[0].success).toBeFalse();
      expect(component.importSummary?.[0].key).toBe(
        "AM_IMPORT_ERR_MISSING_FIELDS",
      );
    });

    it("should report error if lane count mismatch", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      const wrongLanesJson = JSON.stringify({
        Version: "1.0",
        NumDrivers: 4,
        NumLanes: 6, // Mismatch
        Heats: [],
      });
      const file = createMockFile(wrongLanesJson, "wrong_lanes.json");
      const event = createImportEvent([file]);

      await component.onImportFiles(event);

      expect(component.importSummary?.[0].success).toBeFalse();
      expect(component.importSummary?.[0].key).toBe("AM_IMPORT_ERR_LANES");
      expect(component.importSummary?.[0].params.expected).toBe(4);
      expect(component.importSummary?.[0].params.found).toBe(6);
    });

    it("should report error if driver count already exists", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      component.internalRotations = [{ numDrivers: 4, heats: [] }];
      const duplicateDriversJson = JSON.stringify({
        Version: "1.0",
        NumDrivers: 4, // Duplicate
        NumLanes: 4,
        Heats: [],
      });
      const file = createMockFile(duplicateDriversJson, "dupe.json");
      const event = createImportEvent([file]);

      await component.onImportFiles(event);

      expect(component.importSummary?.[0].success).toBeFalse();
      expect(component.importSummary?.[0].key).toBe("AM_IMPORT_ERR_DUPLICATE");
    });

    it("should process multiple files and show summary for all", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      component.internalRotations = [];

      const file1 = createMockFile(validJson, "file1.json");
      const file2 = createMockFile("invalid", "file2.json");
      const event = createImportEvent([file1, file2]);

      await component.onImportFiles(event);

      expect(component.importSummary?.length).toBe(2);
      expect(component.importSummary?.[0].success).toBeTrue();
      expect(component.importSummary?.[1].success).toBeFalse();
    });

    it("should clear import summary when closeImportSummary is called", () => {
      component.importSummary = [{ success: true, key: "test" }];
      component.closeImportSummary();
      expect(component.importSummary).toBeNull();
    });

    it("should successfully import combined asset JSON file", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      component.internalRotations = [];
      const combinedAssetJson = JSON.stringify({
        Version: "1.0",
        IsAsset: true,
        AssetName: "ImportCombined",
        NumLanes: 4,
        Rotations: [
          { NumDrivers: 4, Heats: [{ Drivers: [1, 2, 3, 4], Group: 2 }] },
          {
            NumDrivers: 5,
            Description: "5-Driver Heat Set",
            Heats: [{ Drivers: [1, 2, 3, 4, 0], Group: 1 }],
          },
        ],
      });
      const file = createMockFile(combinedAssetJson, "combined.json");
      const event = createImportEvent([file]);

      await component.onImportFiles(event);

      expect(component.importSummary?.[0].success).toBeTrue();
      expect(component.internalRotations.length).toBe(2);
      expect(component.internalRotations[0].numDrivers).toBe(4);
      expect(component.internalRotations[0].heats?.[0].group).toBe(1);
      expect(component.internalRotations[0].description).toBe("combined");
      expect(component.internalRotations[1].numDrivers).toBe(5);
      expect(component.internalRotations[1].description).toBe(
        "5-Driver Heat Set",
      );
    });

    it("should report error if combined asset JSON has lane count mismatch", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      const wrongLanesCombinedJson = JSON.stringify({
        Version: "1.0",
        IsAsset: true,
        AssetName: "WrongLanesCombined",
        NumLanes: 6,
        Rotations: [],
      });
      const file = createMockFile(wrongLanesCombinedJson, "wrong_lanes.json");
      const event = createImportEvent([file]);

      await component.onImportFiles(event);

      expect(component.importSummary?.[0].success).toBeFalse();
      expect(component.importSummary?.[0].key).toBe("AM_IMPORT_ERR_LANES");
    });

    it("should export and import step-up rotation files with full fidelity", async () => {
      fixture.detectChanges();
      component.internalNumLanes = 4;
      component.internalAssetName = "Championship Step Up";
      component.internalRotations = [
        {
          numDrivers: 6,
          description: "Championship Step Up",
          heats: [
            {
              driverIndices: [1, 2, 3, 4],
              group: 0,
              isStepUpBoundary: true,
              step: 1,
            },
            {
              driverIndices: [-1, -2, 5, 6],
              group: 0,
              isStepUpBoundary: false,
              step: 2,
            },
          ],
        },
      ];

      // Export single rotation
      const { fileName, jsonContent } = buildSingleRotationExportJson(
        component.internalAssetName,
        component.internalNumLanes,
        component.internalRotations[0],
      );
      const parsedExport = JSON.parse(jsonContent);
      expect(parsedExport.Version).toBe("1.0");
      expect(parsedExport.Heats[0].IsStepUpBoundary).toBeTrue();
      expect(parsedExport.Heats[0].Step).toBe(1);
      expect(parsedExport.Heats[1].Drivers).toEqual([-1, -2, 5, 6]);

      // Re-import
      component.internalRotations = [];
      const file = createMockFile(jsonContent, fileName);
      const event = createImportEvent([file]);
      await component.onImportFiles(event);

      expect(component.internalRotations.length).toBe(1);
      const imported = component.internalRotations[0];
      expect(imported.numDrivers).toBe(6);
      expect(imported.heats?.length).toBe(2);
      expect(imported.heats?.[0].isStepUpBoundary).toBeTrue();
      expect(imported.heats?.[0].step).toBe(1);
      expect(imported.heats?.[1].driverIndices).toEqual([-1, -2, 5, 6]);
      expect(imported.heats?.[1].step).toBe(2);
      expect(component.numStepUpDrivers).toBeGreaterThanOrEqual(2);
    });
  });

  describe("Export Rotations", () => {
    let originalShowSaveFilePicker: any;
    let mockWritable: any;
    let mockHandle: any;

    beforeEach(() => {
      originalShowSaveFilePicker = (window as any).showSaveFilePicker;
      mockWritable = {
        write: jasmine.createSpy("write").and.returnValue(Promise.resolve()),
        close: jasmine.createSpy("close").and.returnValue(Promise.resolve()),
      };
      mockHandle = {
        createWritable: jasmine
          .createSpy("createWritable")
          .and.returnValue(Promise.resolve(mockWritable)),
      };
      (window as any).showSaveFilePicker = jasmine
        .createSpy("showSaveFilePicker")
        .and.returnValue(Promise.resolve(mockHandle));
    });

    afterEach(() => {
      (window as any).showSaveFilePicker = originalShowSaveFilePicker;
    });

    it("should trigger download for combined asset JSON file when exportRotations is called", async () => {
      fixture.detectChanges();
      component.internalAssetName = "TestRotation";
      component.internalNumLanes = 4;
      component.internalRotations = [
        { numDrivers: 4, heats: [{ driverIndices: [1, 2, 3, 4] }] },
        { numDrivers: 5, heats: [{ driverIndices: [1, 2, 3, 4] }] },
      ];

      await component.exportRotations();

      expect((window as any).showSaveFilePicker).toHaveBeenCalledWith({
        suggestedName: "TestRotation_L4_Asset.json",
        types: [
          {
            description: "JSON Files",
            accept: { "application/json": [".json"] },
          },
        ],
      });
      expect(mockWritable.write).toHaveBeenCalled();
      expect(mockWritable.close).toHaveBeenCalled();
    });

    it("should trigger download for individual rotation JSON file when exportSingleRotation is called", async () => {
      fixture.detectChanges();
      component.internalAssetName = "TestRotation";
      component.internalNumLanes = 4;
      const rot = { numDrivers: 4, heats: [{ driverIndices: [1, 2, 3, 4] }] };

      await component.exportSingleRotation(rot);

      expect((window as any).showSaveFilePicker).toHaveBeenCalledWith({
        suggestedName: "TestRotation_L4_D4.json",
        types: [
          {
            description: "JSON Files",
            accept: { "application/json": [".json"] },
          },
        ],
      });
      expect(mockWritable.write).toHaveBeenCalled();
      expect(mockWritable.close).toHaveBeenCalled();
    });

    it("should format combined exported JSON with correct property names, Version, and 1-based group indices", async () => {
      fixture.detectChanges();
      component.internalAssetName = "FormatTest";
      component.internalNumLanes = 2;
      component.internalRotations = [
        { numDrivers: 2, heats: [{ driverIndices: [1, 2], group: 1 }] },
      ];

      const stringifySpy = spyOn(JSON, "stringify").and.callThrough();

      await component.exportRotations();

      expect(mockWritable.write).toHaveBeenCalled();
      const writtenJson = JSON.parse(
        mockWritable.write.calls.mostRecent().args[0],
      );
      expect(writtenJson.Version).toBe("1.0");
      expect(writtenJson.IsAsset).toBeTrue();
      expect(writtenJson.AssetName).toBe("FormatTest");
      expect(writtenJson.NumLanes).toBe(2);
      expect(writtenJson.Rotations[0].NumDrivers).toBe(2);
      expect(writtenJson.Rotations[0].Description).toBe("");
      expect(writtenJson.Rotations[0].Heats[0].Drivers).toEqual([1, 2]);
      expect(writtenJson.Rotations[0].Heats[0].Group).toBe(2);

      expect(stringifySpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          Version: "1.0",
          IsAsset: true,
          AssetName: "FormatTest",
          NumLanes: 2,
          Rotations: [
            {
              NumDrivers: 2,
              Description: "",
              Heats: [
                {
                  Drivers: [1, 2],
                  Group: 2,
                  IsStepUpBoundary: false,
                  Step: 1,
                },
              ],
            },
          ],
        }),
        null,
        2,
      );
    });

    it("should format single exported JSON with Version", async () => {
      fixture.detectChanges();
      component.internalAssetName = "FormatTest";
      component.internalNumLanes = 2;
      const rot = {
        numDrivers: 2,
        heats: [{ driverIndices: [1, 2], group: 1 }],
      };

      const stringifySpy = spyOn(JSON, "stringify").and.callThrough();

      await component.exportSingleRotation(rot);

      expect(mockWritable.write).toHaveBeenCalled();
      const writtenJson = JSON.parse(
        mockWritable.write.calls.mostRecent().args[0],
      );
      expect(writtenJson.Version).toBe("1.0");
      expect(writtenJson.NumDrivers).toBe(2);
      expect(writtenJson.NumLanes).toBe(2);
      expect(writtenJson.Description).toBe("");
      expect(writtenJson.Heats[0].Drivers).toEqual([1, 2]);
      expect(writtenJson.Heats[0].Group).toBe(2);

      expect(stringifySpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          Version: "1.0",
          NumDrivers: 2,
          NumLanes: 2,
          Description: "",
          Heats: [
            {
              Drivers: [1, 2],
              Group: 2,
              IsStepUpBoundary: false,
              Step: 1,
            },
          ],
        }),
        null,
        2,
      );
    });

    it("should fallback to anchor download when showSaveFilePicker is not available", async () => {
      delete (window as any).showSaveFilePicker;
      const clickSpy = spyOn(HTMLAnchorElement.prototype, "click");
      component.internalAssetName = "FallbackTest";
      component.internalNumLanes = 2;
      const rot = { numDrivers: 2, heats: [{ driverIndices: [1, 2] }] };

      await component.exportSingleRotation(rot);

      expect(clickSpy).toHaveBeenCalled();
    });
  });

  describe("Heat Groups", () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.addRotation();
    });

    it("should initialize new heats with a default group index of 0", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      component.addHeat(rotation);

      const newHeat = rotation.heats![rotation.heats!.length - 1];
      expect(newHeat.group).toBe(0);
    });

    it("should allow setting and updating a heat's group index", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      const heat = rotation.heats![0];

      heat.group = 1; // Group 2 (0-indexed)
      expect(heat.group).toBe(1);
    });
  });

  describe("Drag and Drop Interactions", () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.addRotation();
    });

    it("should handle drop from driver-pool to a heat lane", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [{ driverIndices: [0, 0, 0, 0], group: 0 }];

      const event = {
        previousContainer: { id: "driver-pool" },
        container: { id: "rot-0-heat-0-lane-1" },
        item: { data: { id: 5 } },
        previousIndex: 0,
        currentIndex: 1,
      } as any;

      component.onDrop(event);

      expect(rotation.heats[0].driverIndices![1]).toBe(5);
    });

    it("should swap drivers when dropped from one lane to another in the same rotation", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [
        { driverIndices: [1, 2, 3, 4], group: 0 },
        { driverIndices: [5, 6, 7, 8], group: 0 },
      ];

      const event = {
        previousContainer: { id: "rot-0-heat-0-lane-1" },
        container: { id: "rot-0-heat-1-lane-2" },
        previousIndex: 1,
        currentIndex: 2,
      } as any;

      component.onDrop(event);

      // Driver 2 from rot-0-heat-0-lane-1 and Driver 7 from rot-0-heat-1-lane-2 should swap
      expect(rotation.heats[0].driverIndices![1]).toBe(7);
      expect(rotation.heats[1].driverIndices![2]).toBe(2);
    });

    it("should clear the driver to 0 when dropped back into driver-pool", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      rotation.heats = [{ driverIndices: [1, 2, 3, 4], group: 0 }];

      const event = {
        previousContainer: { id: "rot-0-heat-0-lane-2" },
        container: { id: "driver-pool" },
        previousIndex: 2,
        currentIndex: 0,
      } as any;

      component.onDrop(event);

      expect(rotation.heats[0].driverIndices![2]).toBe(0);
    });

    it("should reorder heats when dropHeat is called with different previous and current indices", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      const heat1: ICustomHeat = { driverIndices: [1, 2, 3, 4], group: 0 };
      const heat2: ICustomHeat = { driverIndices: [5, 6, 7, 8], group: 1 };
      const heat3: ICustomHeat = { driverIndices: [9, 10, 11, 12], group: 2 };
      rotation.heats = [heat1, heat2, heat3];

      const captureSpy = spyOn(component, "captureState").and.callThrough();
      const connSpy = spyOn(
        component,
        "updateDropListConnections",
      ).and.callThrough();

      const event = {
        previousIndex: 0,
        currentIndex: 2,
      } as any;

      component.dropHeat(rotation, event);

      expect(rotation.heats[0]).toBe(heat2);
      expect(rotation.heats[1]).toBe(heat3);
      expect(rotation.heats[2]).toBe(heat1);
      expect(captureSpy).toHaveBeenCalled();
      expect(connSpy).toHaveBeenCalled();
    });

    it("should not reorder heats or capture state when dropHeat is called with identical indices", () => {
      fixture.detectChanges();
      const rotation = component.internalRotations[0];
      const heat1: ICustomHeat = { driverIndices: [1, 2, 3, 4], group: 0 };
      const heat2: ICustomHeat = { driverIndices: [5, 6, 7, 8], group: 1 };
      rotation.heats = [heat1, heat2];

      const captureSpy = spyOn(component, "captureState").and.callThrough();

      const event = {
        previousIndex: 1,
        currentIndex: 1,
      } as any;

      component.dropHeat(rotation, event);

      expect(rotation.heats[0]).toBe(heat1);
      expect(rotation.heats[1]).toBe(heat2);
      expect(captureSpy).not.toHaveBeenCalled();
    });

    it("should render heat cards with cdkDrag and drag-handle-icon with cdkDragHandle", () => {
      const rotation = component.internalRotations[0];
      rotation.heats = [
        { driverIndices: [1, 2, 3, 4], group: 0 },
        { driverIndices: [5, 6, 7, 8], group: 1 },
      ];
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const heatsGrid = compiled.querySelector(".heats-grid");
      expect(heatsGrid).toBeTruthy();
      expect(heatsGrid?.hasAttribute("cdkdroplist")).toBeTrue();
      expect(heatsGrid?.hasAttribute("cdkdroplistsortingdisabled")).toBeFalse();

      const heatCards = compiled.querySelectorAll(".heat-card");
      expect(heatCards.length).toBe(2);
      expect(heatCards[0].hasAttribute("cdkdrag")).toBeTrue();
      expect(heatCards[1].hasAttribute("cdkdrag")).toBeTrue();

      const dragHandles = compiled.querySelectorAll(
        ".heat-card .drag-handle-icon",
      );
      expect(dragHandles.length).toBe(2);
      expect(dragHandles[0].hasAttribute("cdkdraghandle")).toBeTrue();
      expect(dragHandles[1].hasAttribute("cdkdraghandle")).toBeTrue();
    });
  });

  describe("Auto-save & Undo/Redo & KeyEvents", () => {
    it("should trigger undoManager.captureState and autoSave on change handlers", fakeAsync(() => {
      fixture.detectChanges();
      component.addRotation();
      component.internalAssetName = "Saved Rotation";

      const captureSpy = spyOn(
        component.undoManager,
        "captureState",
      ).and.callThrough();
      mockDataService.saveCustomRotation.calls.reset();

      // Asset Name Change
      component.onAssetNameChange();
      expect(captureSpy).toHaveBeenCalled();
      expect(mockDataService.saveCustomRotation).toHaveBeenCalled();

      // Track Change
      captureSpy.calls.reset();
      mockDataService.saveCustomRotation.calls.reset();
      component.selectedTrackId = "t2";
      component.onTrackChange();
      expect(captureSpy).toHaveBeenCalled();
      expect(mockDataService.saveCustomRotation).toHaveBeenCalled();

      // Drivers Count Change
      captureSpy.calls.reset();
      mockDataService.saveCustomRotation.calls.reset();
      component.internalRotations[0].numDrivers = 99;
      component.onNumDriversChange();
      expect(captureSpy).toHaveBeenCalled();
      expect(mockDataService.saveCustomRotation).toHaveBeenCalled();

      // Rotation Description Change
      captureSpy.calls.reset();
      mockDataService.saveCustomRotation.calls.reset();
      component.internalRotations[0].description = "New Desc";
      component.onInputChange();
      component.onInputBlur();
      expect(captureSpy).toHaveBeenCalled();
      expect(mockDataService.saveCustomRotation).toHaveBeenCalled();

      // Heat Group Change
      captureSpy.calls.reset();
      mockDataService.saveCustomRotation.calls.reset();
      const rotation = component.internalRotations[0];
      const heat = rotation.heats![0];
      component.onHeatGroupChange(rotation, heat, 3);
      expect(captureSpy).toHaveBeenCalled();
      expect(mockDataService.saveCustomRotation).toHaveBeenCalled();
    }));

    it("should debounce auto-saving during rapid name changes", fakeAsync(() => {
      fixture.detectChanges();
      component.addRotation();
      mockDataService.saveCustomRotation.calls.reset();

      component.onInputFocus();

      component.internalAssetName = "N";
      component.onInputChange();
      tick(30);

      component.internalAssetName = "Ne";
      component.onInputChange();
      tick(30);

      component.internalAssetName = "New Name";
      component.onInputChange();

      expect(mockDataService.saveCustomRotation).not.toHaveBeenCalled();

      tick(100);

      expect(mockDataService.saveCustomRotation).toHaveBeenCalledTimes(1);
    }));

    it("should revert state if auto-save fails", fakeAsync(() => {
      fixture.detectChanges();
      component.addRotation(); // Ensure at least 1 rotation exists
      component.internalAssetName = "Broken Rotation";

      const { throwError } = require("rxjs");
      mockDataService.saveCustomRotation.and.returnValue(
        throwError(() => new Error("Save error")),
      );
      const undoSpy = spyOn(component.undoManager, "undo").and.callThrough();
      const clearRedoSpy = spyOn(
        component.undoManager,
        "clearRedo",
      ).and.callThrough();

      component.onAssetNameChange();
      tick();

      expect(undoSpy).toHaveBeenCalled();
      expect(clearRedoSpy).toHaveBeenCalled();
    }));

    it("should trigger undo and redo on keyboard shortcuts", () => {
      fixture.detectChanges();

      const undoSpy = spyOn(component.undoManager, "undo");
      const redoSpy = spyOn(component.undoManager, "redo");

      // Ctrl + Z (Undo)
      const ctrlZ = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
      component.handleKeyboardEvent(ctrlZ);
      expect(undoSpy).toHaveBeenCalled();

      // Ctrl + Shift + Z (Redo)
      const ctrlShiftZ = new KeyboardEvent("keydown", {
        key: "z",
        ctrlKey: true,
        shiftKey: true,
      });
      component.handleKeyboardEvent(ctrlShiftZ);
      expect(redoSpy).toHaveBeenCalled();

      // Ctrl + Y (Redo)
      const ctrlY = new KeyboardEvent("keydown", { key: "y", ctrlKey: true });
      component.handleKeyboardEvent(ctrlY);
      expect(redoSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe("Layout Scale and Resize", () => {
    it("should update scale on window resize", () => {
      // Simulate window resize
      spyOnProperty(window, "innerWidth", "get").and.returnValue(800);
      spyOnProperty(window, "innerHeight", "get").and.returnValue(450);
      component.onResize();
      expect(component.scale).toBe(0.5); // min(800/1600, 450/900)
    });
  });

  describe("Virtual Drivers", () => {
    it("should default virtual driver count to 10 when no rotations or low driver counts exist", () => {
      fixture.detectChanges();
      expect(component.numVirtualDrivers).toBe(10);
      expect(component.virtualDrivers.length).toBe(10);
    });

    it("should initialize virtual driver count from maximum driver index in heats", () => {
      fixture.componentRef.setInput("rotations", [
        {
          numDrivers: 4,
          heats: [{ driverIndices: [1, 40, 3, 4] }], // max driver ID is 40
        },
      ]);

      fixture.detectChanges();
      expect(component.numVirtualDrivers).toBe(40);
      expect(component.virtualDrivers.length).toBe(40);
    });

    it("should handle onNumVirtualDriversChange validation", () => {
      fixture.detectChanges();

      // Invalid input (null or < 1) should reset to 1
      component.numVirtualDrivers = 0;
      component.onNumVirtualDriversChange();
      expect(component.numVirtualDrivers).toBe(1);

      // Valid change should update the list
      component.numVirtualDrivers = 15;
      component.onNumVirtualDriversChange();
      expect(component.virtualDrivers.length).toBe(15);
      expect(component.virtualDrivers[14].name).toBe("Driver 15");
    });
  });

  describe("Custom Rotation Validation & Save & Auto-Save & Name Generation", () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it("should generate a sequential unique default name correctly", () => {
      component.allAssets = [
        {
          type: "custom_rotation",
          name: "New Custom Rotation Set 1",
          model: { entityId: "1" },
        },
        {
          type: "custom_rotation",
          name: "New Custom Rotation Set 2",
          model: { entityId: "2" },
        },
        {
          type: "other_asset",
          name: "New Custom Rotation Set 3",
          model: { entityId: "3" },
        }, // Different type
      ];
      component.internalAssetId = "new";

      const uniqueName = component.generateUniqueName();
      // Should find "New Custom Rotation Set 3" since the existing asset with that name is of a different type
      expect(uniqueName).toBe("New Custom Rotation Set 3");

      component.allAssets.push({
        type: "custom_rotation",
        name: "New Custom Rotation Set 3",
        model: { entityId: "4" },
      });
      const nextUniqueName = component.generateUniqueName();
      expect(nextUniqueName).toBe("New Custom Rotation Set 4");
    });

    it("should evaluate isConfigValid correctly based on name, rotations, and validation errors", () => {
      // Empty/whitespace name is invalid
      component.internalAssetName = "   ";
      expect(component.isConfigValid()).toBeFalse();

      // Duplicate name is invalid
      component.internalAssetName = "Dupe";
      component.allAssets = [
        { type: "custom_rotation", name: "Dupe", model: { entityId: "1" } },
      ];
      component.internalAssetId = "2";
      expect(component.isConfigValid()).toBeFalse();

      // Valid name, but zero rotations is invalid
      component.internalAssetName = "Valid Name";
      component.internalRotations = [];
      expect(component.isConfigValid()).toBeFalse();

      // Valid name and 1 valid rotation is valid
      component.addRotation();
      expect(component.isConfigValid()).toBeTrue();

      // Heat lane conflicts make config invalid
      component.internalRotations[0].heats = [{ driverIndices: [1, 1, 2, 3] }];
      expect(component.isConfigValid()).toBeFalse();
    });

    it("should abort save and auto-save if isConfigValid is false", () => {
      mockDataService.saveCustomRotation.calls.reset();

      // Invalid configuration (zero rotations)
      component.internalAssetName = "Test";
      component.internalRotations = [];
      expect(component.isConfigValid()).toBeFalse();

      component.save();
      expect(mockDataService.saveCustomRotation).not.toHaveBeenCalled();

      component.autoSave();
      expect(mockDataService.saveCustomRotation).not.toHaveBeenCalled();
    });

    it("should reset tracking on successful save or autoSave", fakeAsync(() => {
      component.internalAssetName = "Tracked Name";
      component.addRotation();
      mockDataService.saveCustomRotation.calls.reset();

      const resetTrackingSpy = spyOn(
        component.undoManager,
        "resetTracking",
      ).and.callThrough();

      component.save();
      tick();

      expect(resetTrackingSpy).toHaveBeenCalled();
    }));
  });

  describe("Save Serialization Queue", () => {
    let saveSubjects: any[] = [];

    beforeEach(() => {
      fixture.detectChanges();
      component.internalAssetName = "Serialization Test";
      // Clear out default rotations and add one so it's a valid config
      component.internalRotations = [];
      component.addRotation();
      mockDataService.saveCustomRotation.calls.reset();

      // Return a new observable that we can manually trigger/complete on each call
      const { Subject } = require("rxjs");
      saveSubjects = [];
      mockDataService.saveCustomRotation.and.callFake(() => {
        const sub = new Subject();
        saveSubjects.push(sub);
        return sub;
      });
    });

    it("should queue subsequent auto-save calls if one is already in-flight, and execute it upon completion", fakeAsync(() => {
      // Trigger first autoSave
      component.autoSave();
      expect(component.isSaving).toBeTrue();
      expect(mockDataService.saveCustomRotation).toHaveBeenCalledTimes(1);

      // Trigger second autoSave while first is in-flight
      component.autoSave();
      // Should not call saveCustomRotation again yet (still 1 call)
      expect(mockDataService.saveCustomRotation).toHaveBeenCalledTimes(1);

      // Complete the first save
      const mockAsset = { model: { entityId: "asset-123" } };
      saveSubjects[0].next(mockAsset);
      saveSubjects[0].complete();

      tick();

      // Now the second (queued) save should have been triggered (total 2 calls)
      expect(mockDataService.saveCustomRotation).toHaveBeenCalledTimes(2);
      expect(component.internalAssetId).toBe("asset-123");
    }));

    it("should queue save() call and navigate back after in-flight save completes", fakeAsync(() => {
      const savedSpy = spyOn(component.saved, "emit");
      mockRouter.navigate.calls.reset();

      // Trigger first autoSave
      component.autoSave();
      expect(component.isSaving).toBeTrue();
      expect(mockDataService.saveCustomRotation).toHaveBeenCalledTimes(1);

      // Trigger manual save() while first is in-flight
      component.save();
      // Should not call saveCustomRotation again yet (still 1 call)
      expect(mockDataService.saveCustomRotation).toHaveBeenCalledTimes(1);

      // Complete the first save
      const mockAsset = { model: { entityId: "asset-123" } };
      saveSubjects[0].next(mockAsset);
      saveSubjects[0].complete();

      tick();

      // The manual save should have been triggered (total 2 calls)
      expect(mockDataService.saveCustomRotation).toHaveBeenCalledTimes(2);

      // Now complete the manual save
      saveSubjects[1].next(mockAsset);
      saveSubjects[1].complete();

      tick();

      // It should have emitted the saved asset and navigated back
      expect(savedSpy).toHaveBeenCalledWith(mockAsset);
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ["/asset-manager"],
        jasmine.any(Object),
      );
    }));

    it("should only trigger a single autoSave call when addRotation is invoked", () => {
      // Verify optimization: addRotation calls addHeat with triggerAutoSave = false
      const autoSaveSpy = spyOn(component, "autoSave").and.callThrough();

      // Let's reset the mock to return of({}) for standard behavior
      mockDataService.saveCustomRotation.and.returnValue(of({}));

      component.addRotation();

      // Should only have called autoSave once
      expect(autoSaveSpy).toHaveBeenCalledTimes(1);
    });
    it("should provide unsaved reasons when changes cannot be saved", () => {
      // Empty name
      component.internalAssetName = "";
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_ROTATION_NAME_EMPTY",
      );

      // Duplicate name
      component.internalAssetName = "Existing Rotation";
      component.allAssets = [
        {
          type: "custom_rotation",
          name: "Existing Rotation",
          model: { entityId: "other-id" },
        } as any,
      ];
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_ROTATION_NAME_DUPLICATE",
      );

      // Empty rotations
      component.internalAssetName = "Unique Name";
      component.internalRotations = [];
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_ROTATION_EMPTY",
      );

      // Rotation validation errors
      component.internalRotations = [
        { heat: 1, driverId: "d1", lane: 1, stage: 1 } as any,
      ];
      spyOn(component, "hasValidationErrors").and.returnValue(true);
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_ROTATION_ERRORS",
      );

      // Saving in progress
      (component.hasValidationErrors as jasmine.Spy).and.returnValue(false);
      (component as any).savingCount = 1;
      expect(component.getUnsavedReasons()).toContain("DISCARD_REASON_SAVING");
      (component as any).savingCount = 0;

      // Exited too quickly (dirty, valid, not saving)
      spyOn(component, "isDirtyState").and.returnValue(true);
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_EXIT_TOO_QUICKLY",
      );

      // discardMessage contains bullet points
      expect(component.discardMessage).toContain("•");
    });
    describe("Default Name Auto-Select & Duplication", () => {
      it("should set defaultRotationName and focus input when isNew queryParam is true", fakeAsync(() => {
        spyOn(component, "focusNameInput").and.callThrough();
        const activatedRoute = TestBed.inject(ActivatedRoute);
        spyOn(activatedRoute.snapshot.queryParamMap, "get").and.callFake(
          (key: string) => {
            if (key === "isNew") return "true";
            if (key === "id") return "new";
            return null;
          },
        );

        (component as any).loadAssetData();
        tick();

        expect(component.defaultRotationName).toBe(component.internalAssetName);
        expect(component.isNew).toBeTrue();
        expect(component.focusNameInput).toHaveBeenCalled();
      }));

      it("should duplicate rotation via saveAsNew and focus input", fakeAsync(() => {
        spyOn(component, "focusNameInput").and.callThrough();
        spyOn(component, "save").and.stub();
        component.internalAssetName = "Custom Rotation Set 1";
        component.allAssets = [
          {
            type: "custom_rotation",
            name: "Custom Rotation Set 1",
            model: { entityId: "cr1" },
          } as any,
        ];

        component.saveAsNew();
        tick();

        expect(component.internalAssetName).toBe("Custom Rotation Set 2");
        expect(component.defaultRotationName).toBe("Custom Rotation Set 2");
        expect(component.isNew).toBeTrue();
        expect(component.internalAssetId).toBeUndefined();
        expect(component.save).toHaveBeenCalled();
        expect(component.focusNameInput).toHaveBeenCalled();
      }));

      it("should bind appAutoSelectDefault to asset name input in template", () => {
        component.defaultRotationName = "New Custom Rotation Set 1";
        fixture.detectChanges();

        const inputEl = fixture.nativeElement.querySelector(
          "#custom-rotation-name-input",
        );
        expect(inputEl).toBeTruthy();
      });
    });
    describe("Zoom Support", () => {
      it("should update zoomLevel and bind it to the heats grid", () => {
        fixture.detectChanges();
        component.addRotation();
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        const grid = compiled.querySelector("#rotation-grid") as HTMLElement;
        expect(grid).toBeTruthy();
        expect(grid.style.zoom).toBe("1");

        component.zoomLevel = 120;
        fixture.detectChanges();
        expect(grid.style.zoom).toBe("1.2");
      });
    });

    describe("Step-Up Support", () => {
      it("should initialize step-up pool to 2 by default and keep it when changing tracks", () => {
        fixture.detectChanges();
        expect(component.numStepUpDrivers).toBe(2);
        expect(component.stepUpDrivers.length).toBe(2);
        expect(component.stepUpDrivers[0].id).toBe(-1);
        expect(component.stepUpDrivers[0].name).toBe("Step-Up 1");
        expect(component.stepUpDrivers[1].id).toBe(-2);
        expect(component.stepUpDrivers[1].name).toBe("Step-Up 2");

        // Changing to a 4-lane track keeps the default of 2
        component.selectedTrackId = "t2";
        component.onTrackChange();
        expect(component.internalNumLanes).toBe(4);
        expect(component.numStepUpDrivers).toBe(2);
        expect(component.stepUpDrivers.length).toBe(2);
      });

      it("should default step-up pool count to the max step-up in an existing rotation set", fakeAsync(() => {
        const activatedRoute = TestBed.inject(ActivatedRoute);
        spyOn(activatedRoute.snapshot.queryParamMap, "get").and.callFake(
          (key: string) => (key === "id" ? "su-asset-1" : null),
        );

        mockDataService.listAssets.and.returnValue(
          of([
            {
              name: "Single Step-Up Asset",
              numLanes: 4,
              customRotations: [
                {
                  numDrivers: 4,
                  heats: [{ driverIndices: [1, 2, -1, 0], step: 2 }],
                },
              ],
              model: { entityId: "su-asset-1" },
            } as any,
          ]),
        );

        component.ngOnInit();
        tick();
        expect(component.numStepUpDrivers).toBe(1);
        expect(component.stepUpDrivers.length).toBe(1);

        mockDataService.listAssets.and.returnValue(
          of([
            {
              name: "Four Step-Up Asset",
              numLanes: 4,
              customRotations: [
                {
                  numDrivers: 6,
                  heats: [{ driverIndices: [-4, -1, 1, 2], step: 2 }],
                },
              ],
              model: { entityId: "su-asset-1" },
            } as any,
          ]),
        );

        component.ngOnInit();
        tick();
        expect(component.numStepUpDrivers).toBe(4);
        expect(component.stepUpDrivers.length).toBe(4);
      }));

      it("should update stepUpDrivers when onNumStepUpDriversChange is called", () => {
        fixture.detectChanges();
        component.numStepUpDrivers = 1;
        component.onNumStepUpDriversChange();
        expect(component.numStepUpDrivers).toBe(1);
        expect(component.stepUpDrivers.length).toBe(1);
        expect(component.stepUpDrivers[0].id).toBe(-1);

        component.numStepUpDrivers = 5;
        component.onNumStepUpDriversChange();
        expect(component.numStepUpDrivers).toBe(5);
        expect(component.stepUpDrivers.length).toBe(5);
        expect(component.stepUpDrivers[4].id).toBe(-5);
        expect(component.stepUpDrivers[4].name).toBe("Step-Up 5");
      });

      it("should allow dropping step-up driver onto heat lane", () => {
        fixture.detectChanges();
        component.addRotation();
        const rot = component.internalRotations[0];
        const event = {
          previousContainer: { id: "step-up-pool" },
          container: { id: "rot-0-heat-0-lane-0" },
          item: { data: { id: -1 } },
        } as any;

        component.onDrop(event);
        expect(rot.heats?.[0]?.driverIndices?.[0]).toBe(-1);
        expect(component.isDirtyState()).toBeTrue();
      });

      it("should toggle step-up boundary on heat and recalculate step numbers", () => {
        fixture.detectChanges();
        component.addRotation();
        const rot = component.internalRotations[0];
        component.addHeat(rot);
        expect(rot.heats?.length).toBe(2);

        expect(rot.heats?.[0]?.isStepUpBoundary).toBeFalse();
        expect(rot.heats?.[0]?.step).toBe(1);
        expect(rot.heats?.[1]?.step).toBe(1);

        component.toggleStepUpBoundary(rot, rot.heats![0]);
        expect(rot.heats?.[0]?.isStepUpBoundary).toBeTrue();
        expect(rot.heats?.[0]?.step).toBe(1);
        expect(rot.heats?.[1]?.step).toBe(2);
        expect(component.isDirtyState()).toBeTrue();

        // Toggle back off
        component.toggleStepUpBoundary(rot, rot.heats![0]);
        expect(rot.heats?.[0]?.isStepUpBoundary).toBeFalse();
        expect(rot.heats?.[0]?.step).toBe(1);
        expect(rot.heats?.[1]?.step).toBe(1);
      });

      it("should display a step-up driver in its lane cell", () => {
        fixture.detectChanges();
        component.addRotation();
        // The grid shows the open rotation, which is the one just added
        const rot = component.activeRotation!;
        rot.heats![0].driverIndices![0] = -1;
        fixture.detectChanges();

        const stepUpCell = fixture.nativeElement.querySelector(
          "[data-testid='cell-0-0']",
        ) as HTMLElement;
        expect(stepUpCell).toBeTruthy();
        expect(stepUpCell.classList.contains("su")).toBeTrue();
        expect(stepUpCell.querySelector(".cell-arrow")).toBeTruthy();
        expect(stepUpCell.textContent).toContain("1");
        expect(stepUpCell.getAttribute("title")).toContain("RD_STEP_UP_N");
      });

      it("should automatically expand rotation numDrivers to maximum driver index in heats on save", fakeAsync(() => {
        mockDataService.saveCustomRotation = jasmine
          .createSpy("saveCustomRotation")
          .and.returnValue(of({}));
        fixture.detectChanges();
        component.internalAssetName = "Step-Up";
        component.addRotation();
        const rot = component.internalRotations[0];
        rot.numDrivers = 4;
        rot.heats![0].driverIndices = [10, 9, 8, 0];
        mockDataService.saveCustomRotation.calls.reset();

        component.save();
        tick();

        expect(rot.numDrivers).toBe(10);
        expect(mockDataService.saveCustomRotation).toHaveBeenCalledWith(
          "Step-Up",
          jasmine.any(Number),
          jasmine.arrayContaining([
            jasmine.objectContaining({ numDrivers: 10 }),
          ]),
          undefined,
        );
      }));
    });
  });

  describe("Sorting & Smart Insertion", () => {
    it("should sort rotations ascending by driver count on initial load", fakeAsync(() => {
      const mockAsset = {
        name: "Unsorted Asset",
        numLanes: 4,
        customRotations: [
          { numDrivers: 8, heats: [{ driverIndices: [1, 2, 3, 4] }] },
          { numDrivers: 4, heats: [{ driverIndices: [1, 2, 3, 4] }] },
          { numDrivers: 6, heats: [{ driverIndices: [1, 2, 3, 4] }] },
        ],
        model: { entityId: "unsorted-id" },
      };

      const activatedRoute = TestBed.inject(ActivatedRoute);
      spyOn(activatedRoute.snapshot.queryParamMap, "get").and.callFake(
        (key: string) => (key === "id" ? "unsorted-id" : null),
      );

      mockDataService.listAssets.and.returnValue(of([mockAsset as any]));

      component.ngOnInit();
      tick();

      expect(component.internalRotations.map((r) => r.numDrivers)).toEqual([
        4, 6, 8,
      ]);
      expect(component.isRotationsSorted()).toBeTrue();
    }));

    it("should smart-insert rotations on addRotation filling gaps and sorting", () => {
      fixture.detectChanges();
      component.selectedTrackId = "t2";
      component.onTrackChange();
      expect(component.internalRotations.length).toBe(0);

      // First rotation defaults to internalNumLanes (4)
      component.addRotation();
      expect(component.internalRotations[0].numDrivers).toBe(4);

      // Second rotation fills next available (5)
      component.addRotation();
      expect(component.internalRotations.map((r) => r.numDrivers)).toEqual([
        4, 5,
      ]);

      // Manually adjust the second rotation to 7 drivers (leaves 5 and 6 missing)
      component.internalRotations[1].numDrivers = 7;

      // Third rotation should choose 5 and insert before 7
      component.addRotation();
      expect(component.internalRotations.map((r) => r.numDrivers)).toEqual([
        4, 5, 7,
      ]);

      // Fourth rotation should choose 6 and insert before 7
      component.addRotation();
      expect(component.internalRotations.map((r) => r.numDrivers)).toEqual([
        4, 5, 6, 7,
      ]);
    });

    it("should expand numVirtualDrivers when adding a rotation with driver count exceeding current pool", () => {
      fixture.detectChanges();
      component.selectedTrackId = "t2";
      component.onTrackChange();
      component.numVirtualDrivers = 5;
      component.updateVirtualDriversList();
      component.internalRotations = [
        { numDrivers: 4, heats: [], isExpanded: true },
        { numDrivers: 5, heats: [], isExpanded: true },
      ];

      component.addRotation(); // candidate = 6 (exceeds 5)
      expect(component.numVirtualDrivers).toBe(6);
      expect(component.virtualDrivers.length).toBe(6);
    });

    it("should manually sort rotations and register undo state when sortRotations is called", () => {
      fixture.detectChanges();
      component.internalRotations = [
        { numDrivers: 8, heats: [], isExpanded: true },
        { numDrivers: 4, heats: [], isExpanded: true },
        { numDrivers: 6, heats: [], isExpanded: true },
      ];

      expect(component.isRotationsSorted()).toBeFalse();

      spyOn(component, "captureState").and.callThrough();
      component.sortRotations();

      expect(component.internalRotations.map((r) => r.numDrivers)).toEqual([
        4, 6, 8,
      ]);
      expect(component.isRotationsSorted()).toBeTrue();
      expect(component.captureState).toHaveBeenCalled();
    });

    it("should do nothing in sortRotations when 1 or fewer rotations exist", () => {
      fixture.detectChanges();
      component.internalRotations = [{ numDrivers: 4 }];
      spyOn(component, "captureState");

      component.sortRotations();
      expect(component.captureState).not.toHaveBeenCalled();
    });

    it("should render the sort button in title-actions and trigger sortRotations on click", () => {
      fixture.detectChanges();
      component.internalRotations = [
        { numDrivers: 6, heats: [], isExpanded: true },
        { numDrivers: 4, heats: [], isExpanded: true },
      ];
      fixture.detectChanges();

      const sortBtn = fixture.nativeElement.querySelector(
        "#sort-rotations-btn",
      ) as HTMLButtonElement;
      expect(sortBtn).toBeTruthy();
      expect(
        sortBtn.querySelector(".material-icons")?.textContent?.trim(),
      ).toBe("swap_vert");
      expect(sortBtn.disabled).toBeFalse();
      expect(sortBtn.classList.contains("needs-sort")).toBeTrue();

      spyOn(component, "sortRotations").and.callThrough();
      sortBtn.click();
      fixture.detectChanges();

      expect(component.sortRotations).toHaveBeenCalled();
      expect(component.internalRotations.map((r) => r.numDrivers)).toEqual([
        4, 6,
      ]);
    });

    it("should disable sort button when saving or internalRotations length <= 1", () => {
      fixture.detectChanges();
      component.internalRotations = [{ numDrivers: 4 }];
      fixture.detectChanges();

      const sortBtn = fixture.nativeElement.querySelector(
        "#sort-rotations-btn",
      ) as HTMLButtonElement;
      expect(sortBtn.disabled).toBeTrue();

      component.internalRotations.push({ numDrivers: 5 });
      component.savingCount = 1;
      fixture.detectChanges();
      expect(sortBtn.disabled).toBeTrue();
    });

    it("should sort rotations before saving in save()", () => {
      fixture.detectChanges();
      component.internalAssetName = "Test Asset";
      component.internalRotations = [
        {
          numDrivers: 6,
          heats: [{ driverIndices: [1, 2, 3, 4], group: 0 }],
          isExpanded: true,
        },
        {
          numDrivers: 4,
          heats: [{ driverIndices: [1, 2, 3, 4], group: 0 }],
          isExpanded: true,
        },
      ];

      component.save();

      expect(component.internalRotations.map((r) => r.numDrivers)).toEqual([
        4, 6,
      ]);
      expect(mockDataService.saveCustomRotation).toHaveBeenCalledWith(
        "Test Asset",
        component.internalNumLanes,
        jasmine.arrayContaining([
          jasmine.objectContaining({ numDrivers: 4 }),
          jasmine.objectContaining({ numDrivers: 6 }),
        ]),
        undefined,
      );
    });
  });

  describe("Driver Highlighting in Custom Rotation Editor", () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.internalAssetName = "Highlight Test";
      component.internalRotations = [
        {
          numDrivers: 4,
          isExpanded: true,
          heats: [
            { driverIndices: [1, 2, 0, 0], group: 0 },
            { driverIndices: [3, 4, -1, 0], group: 0 },
          ],
        },
      ];
      component.updateDropListConnections();
      fixture.detectChanges();
    });

    it("should toggle a driver's highlight when its chip is clicked in the drivers palette", () => {
      expect(component.isDriverHighlighted(1)).toBeFalse();
      expect(component.getDriverHighlightColor(1)).toBeNull();

      const chips = fixture.debugElement.queryAll(
        By.css("#driver-pool .palette-chip"),
      );
      expect(chips.length).toBe(4);

      // Click Driver 1
      chips[0].nativeElement.click();
      fixture.detectChanges();

      expect(component.isDriverHighlighted(1)).toBeTrue();
      expect(component.getDriverHighlightColor(1)).toBeTruthy();
      expect(chips[0].nativeElement.classList.contains("hl")).toBeTrue();
      expect(chips[1].nativeElement.classList.contains("hl")).toBeFalse();

      const grid = fixture.nativeElement.querySelector(
        "#rotation-grid",
      ) as HTMLElement;
      expect(grid.classList.contains("has-driver-highlight")).toBeTrue();

      // Heat 1 has driver 1, Heat 2 does not
      const heatCards = fixture.debugElement.queryAll(By.css(".heat-card"));
      expect(
        heatCards[0].nativeElement.classList.contains("heat-has-highlight"),
      ).toBeTrue();
      expect(
        heatCards[1].nativeElement.classList.contains("heat-dimmed"),
      ).toBeTrue();

      // One pip in Heat 1
      expect(heatCards[0].queryAll(By.css(".heat-pip")).length).toBe(1);

      // Lane 1 of Heat 1 (driver 1) is highlighted
      const laneCell = fixture.nativeElement.querySelector(
        "[data-testid='cell-0-0']",
      ) as HTMLElement;
      expect(laneCell.classList.contains("hl")).toBeTrue();

      // Click Driver 1 again to remove the highlight
      chips[0].nativeElement.click();
      fixture.detectChanges();

      expect(component.isDriverHighlighted(1)).toBeFalse();
      expect(component.hasHighlightedDrivers()).toBeFalse();
      expect(chips[0].nativeElement.classList.contains("hl")).toBeFalse();
      expect(
        heatCards[0].nativeElement.classList.contains("heat-has-highlight"),
      ).toBeFalse();
      expect(grid.classList.contains("has-driver-highlight")).toBeFalse();
    });

    it("should toggle step-up driver highlight when clicked in step-up pool", () => {
      const stepUpChips = fixture.debugElement.queryAll(
        By.css("#step-up-pool .palette-chip"),
      );
      expect(stepUpChips.length).toBeGreaterThan(0);

      // Click Step-Up 1 (ID -1)
      stepUpChips[0].nativeElement.click();
      fixture.detectChanges();

      expect(component.isDriverHighlighted(-1)).toBeTrue();
      expect(component.getDriverHighlightColor(-1)).toBeTruthy();
      expect(stepUpChips[0].nativeElement.classList.contains("hl")).toBeTrue();

      const heatCards = fixture.debugElement.queryAll(By.css(".heat-card"));
      // Heat 2 contains step-up driver -1
      expect(
        heatCards[1].nativeElement.classList.contains("heat-has-highlight"),
      ).toBeTrue();
    });

    it("should toggle driver highlight from the lane balance panel", () => {
      const balanceDrivers = fixture.debugElement.queryAll(
        By.css("#lane-balance-panel .mx-driver"),
      );
      expect(balanceDrivers.length).toBe(4);

      balanceDrivers[0].nativeElement.click();
      fixture.detectChanges();
      expect(component.isDriverHighlighted(1)).toBeTrue();
      expect(
        balanceDrivers[0].nativeElement.classList.contains("hl"),
      ).toBeTrue();

      // Click again to toggle off
      balanceDrivers[0].nativeElement.click();
      fixture.detectChanges();
      expect(component.isDriverHighlighted(1)).toBeFalse();
    });

    it("should select a lane cell on click without highlighting its driver", () => {
      const laneCell = fixture.nativeElement.querySelector(
        "[data-testid='cell-0-0']",
      ) as HTMLElement;
      laneCell.click();
      fixture.detectChanges();

      expect(component.grid.isSelected(0, 0)).toBeTrue();
      expect(component.isDriverHighlighted(1)).toBeFalse();
    });

    it("should allow multiple drivers to be highlighted with distinct colors", () => {
      component.toggleDriverHighlight(1);
      component.toggleDriverHighlight(2);
      fixture.detectChanges();

      expect(component.isDriverHighlighted(1)).toBeTrue();
      expect(component.isDriverHighlighted(2)).toBeTrue();

      const color1 = component.getDriverHighlightColor(1);
      const color2 = component.getDriverHighlightColor(2);
      expect(color1).not.toBe(color2);

      const heatCards = fixture.debugElement.queryAll(By.css(".heat-card"));
      const pips = heatCards[0].queryAll(By.css(".heat-pip"));
      expect(pips.length).toBe(2);
    });

    it("should clear all highlights with clearDriverHighlights()", () => {
      component.toggleDriverHighlight(1);
      component.toggleDriverHighlight(3);
      expect(component.hasHighlightedDrivers()).toBeTrue();

      component.clearDriverHighlights();
      fixture.detectChanges();

      expect(component.hasHighlightedDrivers()).toBeFalse();
      expect(component.isDriverHighlighted(1)).toBeFalse();
      expect(component.isDriverHighlighted(3)).toBeFalse();
    });
  });

  describe("Original Heat Number Display", () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.internalAssetName = "Original Heat Test";
      component.internalRotations = [
        {
          numDrivers: 4,
          isExpanded: true,
          heats: [
            { driverIndices: [1, 2, 3, 4], group: 0 },
            { driverIndices: [2, 3, 4, 1], group: 0 },
          ],
        },
      ];
      initializeRotationOriginalHeatNumbers(component.internalRotations);
      component.updateDropListConnections();
      fixture.detectChanges();
    });

    it("should initialize originalHeatNumber on heats and render original heat tags", () => {
      const heat1 = component.internalRotations[0].heats![0] as any;
      const heat2 = component.internalRotations[0].heats![1] as any;
      expect(heat1.originalHeatNumber).toBe(1);
      expect(heat2.originalHeatNumber).toBe(2);

      expect(component.getOriginalHeatDisplay(heat1)).toBe("1");
      expect(component.getOriginalHeatDisplay(heat2)).toBe("2");

      const tags = fixture.debugElement.queryAll(By.css(".original-heat-tag"));
      expect(tags.length).toBe(2);
      expect(tags[0].nativeElement.getAttribute("data-original-heat")).toBe(
        "1",
      );
      expect(tags[1].nativeElement.getAttribute("data-original-heat")).toBe(
        "2",
      );
    });

    it("should display '--' for newly added heats without originalHeatNumber", () => {
      component.addHeat(component.internalRotations[0]);
      fixture.detectChanges();

      const addedHeat = component.internalRotations[0].heats![2] as any;
      expect(addedHeat.originalHeatNumber).toBeUndefined();
      expect(component.getOriginalHeatDisplay(addedHeat)).toBe("--");

      const tags = fixture.debugElement.queryAll(By.css(".original-heat-tag"));
      expect(tags.length).toBe(3);
      const newTag = tags[2].nativeElement as HTMLElement;
      expect(newTag.getAttribute("data-original-heat")).toBe("--");
      expect(newTag.textContent).toContain("#--");
      expect(newTag.classList.contains("is-new")).toBeTrue();
      expect(tags[0].nativeElement.classList.contains("is-new")).toBeFalse();
    });

    it("should preserve originalHeatNumber when heats are reordered", () => {
      // Reorder heats: move heat at index 1 to index 0
      component.dropHeat(component.internalRotations[0], {
        previousIndex: 1,
        currentIndex: 0,
      } as any);
      fixture.detectChanges();

      const reorderedHeats = component.internalRotations[0].heats! as any[];
      expect(reorderedHeats[0].originalHeatNumber).toBe(2);
      expect(reorderedHeats[1].originalHeatNumber).toBe(1);

      expect(component.getOriginalHeatDisplay(reorderedHeats[0])).toBe("2");
      expect(component.getOriginalHeatDisplay(reorderedHeats[1])).toBe("1");

      const tags = fixture.debugElement.queryAll(By.css(".original-heat-tag"));
      expect(tags[0].nativeElement.getAttribute("data-original-heat")).toBe(
        "2",
      );
      expect(tags[1].nativeElement.getAttribute("data-original-heat")).toBe(
        "1",
      );
    });
  });

  describe("Lane Driver Removal via Double Click", () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.internalAssetName = "Remove Driver Test";
      component.internalRotations = [
        {
          numDrivers: 4,
          isExpanded: true,
          heats: [{ driverIndices: [1, 2, 3, 4], group: 0 }],
        },
      ];
      component.updateDropListConnections();
      fixture.detectChanges();
    });

    it("should remove driver from lane and set driver index to 0", () => {
      const heat = component.internalRotations[0].heats![0];
      expect(heat.driverIndices![1]).toBe(2);

      component.removeFromHeat(component.internalRotations[0], heat, 1);
      fixture.detectChanges();

      expect(heat.driverIndices![1]).toBe(0);

      // Verify lane 2 in DOM renders as an empty cell
      const laneCell = fixture.nativeElement.querySelector(
        "[data-testid='cell-0-1']",
      ) as HTMLElement;
      expect(laneCell.classList.contains("empty")).toBeTrue();
      expect(laneCell.textContent).toContain("RD_EMPTY_LANE");
    });

    it("should empty a lane when its cell is double-clicked", () => {
      const heat = component.internalRotations[0].heats![0];
      spyOn(component, "captureState").and.callThrough();
      const laneCell = fixture.nativeElement.querySelector(
        "[data-testid='cell-0-0']",
      ) as HTMLElement;
      expect(laneCell.classList.contains("empty")).toBeFalse();

      laneCell.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      fixture.detectChanges();

      expect(heat.driverIndices).toEqual([0, 2, 3, 4]);
      expect(laneCell.classList.contains("empty")).toBeTrue();
      expect(component.captureState).toHaveBeenCalled();
    });
  });

  describe("Custom Rotation Heat Filtering and Group Header Select", () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.internalAssetName = "Filter Test";
      component.internalRotations = [
        {
          numDrivers: 4,
          isExpanded: true,
          heats: [
            { driverIndices: [1, 2, 3, 4], group: 0, step: 1 },
            { driverIndices: [1, 2, 3, 4], group: 1, step: 1 },
            {
              driverIndices: [-1, 2, 3, 4],
              group: 1,
              step: 2,
              isStepUpBoundary: true,
            },
          ],
        },
      ];
      component.updateDropListConnections();
      fixture.detectChanges();
    });

    it("should accurately report the group and step filters of a rotation", () => {
      const rot = component.internalRotations[0];
      expect(component.filters.hasGroupFilter(rot)).toBeTrue();
      expect(component.filters.hasStepFilter(rot)).toBeTrue();

      const noFilterRot = {
        numDrivers: 4,
        heats: [{ driverIndices: [1, 2, 3, 4], group: 0, step: 1 }],
      };
      expect(component.filters.hasGroupFilter(noFilterRot)).toBeFalse();
      expect(component.filters.hasStepFilter(noFilterRot)).toBeFalse();
    });

    it("should filter heats by selectedGroup and selectedStep", () => {
      const rot = component.internalRotations[0];
      expect(component.filters.heats(rot).length).toBe(3);

      component.filters.setGroup(rot, 1);
      expect(component.filters.heats(rot).length).toBe(2);
      expect(component.filters.visibleIndices(rot)).toEqual([1, 2]);

      component.filters.setStep(rot, 2);
      expect(component.filters.heats(rot).length).toBe(1);
      expect(component.filters.heats(rot)[0].step).toBe(2);
      expect(component.filters.visibleIndices(rot)).toEqual([2]);

      component.filters.clear(rot);
      expect(component.filters.heats(rot).length).toBe(3);
      expect(rot.selectedGroup).toBeNull();
      expect(rot.selectedStep).toBeNull();
    });

    it("should render only the filtered heats, keeping their true heat numbers", () => {
      const rot = component.internalRotations[0];
      component.filters.setGroup(rot, 1);
      fixture.detectChanges();

      const rows = Array.from(
        fixture.nativeElement.querySelectorAll(".heat-card"),
      ) as HTMLElement[];
      expect(rows.map((r) => r.getAttribute("data-testid"))).toEqual([
        "heat-row-1",
        "heat-row-2",
      ]);
      expect(rows[0].querySelector(".heat-title-text")?.textContent).toContain(
        "2",
      );
    });

    it("should apply a group picked in the filter bar and clear the cell selection", () => {
      const rot = component.internalRotations[0];
      component.grid.select(0, 0);
      const filterBar = fixture.debugElement.query(
        By.css("app-heats-filter-bar"),
      );
      filterBar.triggerEventHandler("groupChange", 1);
      fixture.detectChanges();

      expect(rot.selectedGroup).toBe(1);
      expect(component.grid.selected).toBeNull();
      expect(fixture.nativeElement.querySelectorAll(".heat-card").length).toBe(
        2,
      );

      filterBar.triggerEventHandler("clearFilters", undefined);
      fixture.detectChanges();
      expect(rot.selectedGroup).toBeNull();
      expect(fixture.nativeElement.querySelectorAll(".heat-card").length).toBe(
        3,
      );
    });

    it("should return the true heat index even when filtered", () => {
      const rot = component.internalRotations[0];
      const heat3 = rot.heats![2];

      component.filters.setStep(rot, 2);
      const filtered = component.filters.heats(rot);
      expect(filtered.length).toBe(1);
      expect(component.getHeatIndex(rot, filtered[0])).toBe(2);
      expect(component.getHeatIndex(rot, heat3)).toBe(2);
    });

    it("should update heat group via onHeatGroupChange from the 1-based group number", () => {
      const rot = component.internalRotations[0];
      const heat = rot.heats![0];
      expect(heat.group).toBe(0);

      component.onHeatGroupChange(rot, heat, 3); // Group 3 is index 2
      expect(heat.group).toBe(2);

      // Below 1 or not a number falls back to group 1 (index 0)
      component.onHeatGroupChange(rot, heat, 0);
      expect(heat.group).toBe(0);
      component.onHeatGroupChange(rot, heat, NaN);
      expect(heat.group).toBe(0);
    });

    it("should change a heat's group from the group input in the grid", () => {
      const rot = component.internalRotations[0];
      const input = fixture.nativeElement.querySelector(
        "[data-testid='heat-group-input-0']",
      ) as HTMLInputElement;
      expect(input).toBeTruthy();
      expect(input.value).toBe("1");

      spyOn(component, "captureState").and.callThrough();
      input.value = "2";
      input.dispatchEvent(new Event("change"));

      expect(rot.heats![0].group).toBe(1);
      expect(component.captureState).toHaveBeenCalled();
    });

    it("should handle dropHeat correctly when filtered", () => {
      const rot = component.internalRotations[0];
      // Filter to group 1 (which has indices 1 and 2 in rot.heats)
      component.filters.setGroup(rot, 1);
      const filtered = component.filters.heats(rot);
      expect(filtered.length).toBe(2);

      const event = {
        previousIndex: 0, // was index 1 in full list
        currentIndex: 1, // was index 2 in full list
      } as any;

      component.dropHeat(rot, event);

      // Verify reordering in full heats list
      expect(rot.heats![1].isStepUpBoundary).toBeTrue();
      expect(!!rot.heats![2].isStepUpBoundary).toBeFalse();
    });

    it("should render the heats filter bar without the step-divider switch", () => {
      const filterBar = fixture.debugElement.query(
        By.css("app-heats-filter-bar"),
      );
      expect(filterBar).toBeTruthy();
      expect(filterBar.componentInstance.showStepDividerToggle()).toBeFalse();
      expect(filterBar.componentInstance.hasStepFilter()).toBeTrue();

      const barEl = filterBar.nativeElement as HTMLElement;
      expect(barEl.querySelector(".btn-toggle-group-dividers")).toBeTruthy();
      expect(barEl.querySelector(".btn-toggle-step-dividers")).toBeNull();
    });

    it("should show group dividers only, since the grid draws its own step rows", () => {
      const rot = component.internalRotations[0];
      component.filters.toggleGroupDividers(true);
      fixture.detectChanges();

      expect(component.filters.divider(rot, 0)).toBeNull();

      const div1 = component.filters.divider(rot, 1);
      expect(div1).not.toBeNull();
      expect(div1?.groupChanged).toBeTrue();
      expect(div1?.stepChanged).toBeFalse();

      // Heat 3 only changes step: no divider from the filter view
      expect(component.filters.divider(rot, 2)).toBeNull();
      expect(
        fixture.nativeElement.querySelectorAll("app-heats-grid-divider").length,
      ).toBe(1);
      // The step boundary is drawn as the grid's own cut line instead
      expect(
        fixture.nativeElement.querySelectorAll("[data-testid='step-cutline']")
          .length,
      ).toBe(1);

      component.filters.toggleGroupDividers(false);
      fixture.detectChanges();
      expect(component.filters.showGroupDividers()).toBeFalse();
      expect(component.filters.divider(rot, 1)).toBeNull();
      expect(
        fixture.nativeElement.querySelectorAll("app-heats-grid-divider").length,
      ).toBe(0);

      component.filters.toggleGroupDividers(true);
      expect(component.filters.showGroupDividers()).toBeTrue();
      expect(component.filters.divider(rot, 1)).not.toBeNull();
    });
  });

  describe("Heat Grid", () => {
    const keydown = (key: string, target: EventTarget = window): void => {
      target.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true }),
      );
      fixture.detectChanges();
    };
    const cell = (heat: number, lane: number): HTMLElement =>
      fixture.nativeElement.querySelector(
        `[data-testid='cell-${heat}-${lane}']`,
      );
    const tab = (i: number): HTMLButtonElement =>
      fixture.nativeElement.querySelector(`[data-testid='rotation-tab-${i}']`);

    beforeEach(() => {
      fixture.detectChanges();
      // Track t2 has 4 lanes
      component.selectedTrackId = "t2";
      component.onTrackChange();
      component.internalAssetName = "Grid Test";
      component.internalRotations = [
        {
          numDrivers: 4,
          heats: [
            { driverIndices: [1, 2, 3, 4], group: 0 },
            { driverIndices: [0, 0, 0, 0], group: 0 },
          ],
        },
        {
          numDrivers: 6,
          heats: [{ driverIndices: [1, 2, 3, 4], group: 0 }],
        },
      ];
      component.selectRotation(0);
      fixture.detectChanges();
    });

    it("should render one tab per rotation and switch the open rotation on click", () => {
      expect(component.internalNumLanes).toBe(4);
      expect(
        fixture.nativeElement.querySelectorAll(".rotation-tab:not(.add)")
          .length,
      ).toBe(2);
      expect(tab(0).classList.contains("active")).toBeTrue();
      expect(tab(0).getAttribute("aria-selected")).toBe("true");
      expect(tab(1).classList.contains("active")).toBeFalse();
      expect(fixture.nativeElement.querySelectorAll(".heat-card").length).toBe(
        2,
      );
      expect(
        fixture.nativeElement.querySelectorAll("#driver-pool .palette-chip")
          .length,
      ).toBe(4);

      tab(1).click();
      fixture.detectChanges();

      expect(component.activeRotationIdx).toBe(1);
      expect(component.activeRotation).toBe(component.internalRotations[1]);
      expect(component.internalRotations[1].isExpanded).toBeTrue();
      expect(component.internalRotations[0].isExpanded).toBeFalse();
      expect(tab(1).classList.contains("active")).toBeTrue();
      expect(tab(1).getAttribute("aria-selected")).toBe("true");
      expect(tab(0).classList.contains("active")).toBeFalse();
      expect(fixture.nativeElement.querySelectorAll(".heat-card").length).toBe(
        1,
      );
      // The palette follows the open rotation's driver count
      expect(
        fixture.nativeElement.querySelectorAll("#driver-pool .palette-chip")
          .length,
      ).toBe(6);
    });

    it("should connect only the open rotation's lanes as drop targets", () => {
      expect(component.heatDropListIds).toContain("rot-0-heat-1-lane-3");
      expect(component.heatDropListIds).not.toContain("rot-1-heat-0-lane-0");

      component.selectRotation(1);
      expect(component.heatDropListIds).toContain("rot-1-heat-0-lane-0");
      expect(component.heatDropListIds).not.toContain("rot-0-heat-0-lane-0");
    });

    it("should clear the cell selection and clamp the index when switching tabs", () => {
      component.grid.select(0, 1);
      component.selectRotation(1);
      expect(component.grid.selected).toBeNull();

      component.selectRotation(5);
      expect(component.activeRotationIdx).toBe(1);
      component.selectRotation(-3);
      expect(component.activeRotationIdx).toBe(0);
    });

    it("should keep a valid tab open after removing the open rotation", () => {
      component.selectRotation(1);
      component.removeRotation(1);
      expect(component.internalRotations.length).toBe(1);
      expect(component.activeRotationIdx).toBe(0);
      expect(component.activeRotation).toBe(component.internalRotations[0]);
    });

    it("should open the new rotation's tab when a rotation is added", () => {
      const addTab = fixture.nativeElement.querySelector(
        "[data-testid='add-rotation-tab']",
      ) as HTMLButtonElement;
      addTab.click();
      fixture.detectChanges();

      expect(component.internalRotations.length).toBe(3);
      expect(component.activeRotation?.numDrivers).toBe(5);
      expect(component.activeRotationIdx).toBe(1);
      expect(tab(1).classList.contains("active")).toBeTrue();
    });

    it("should fill the open rotation as a round robin", () => {
      const rot = component.internalRotations[0];
      spyOn(component, "captureState").and.callThrough();
      component.grid.select(1, 1);

      const fillBtn = fixture.nativeElement.querySelector(
        "#fill-round-robin-btn",
      ) as HTMLButtonElement;
      expect(fillBtn).toBeTruthy();
      fillBtn.click();
      fixture.detectChanges();

      expect(rot.heats!.map((h) => h.driverIndices)).toEqual([
        [1, 2, 3, 4],
        [2, 3, 4, 1],
        [3, 4, 1, 2],
        [4, 1, 2, 3],
      ]);
      expect(component.isRotationEqual(rot)).toBeTrue();
      expect(component.hasValidationErrors()).toBeFalse();
      expect(component.grid.selected).toBeNull();
      expect(component.captureState).toHaveBeenCalled();
      expect(fixture.nativeElement.querySelectorAll(".heat-card").length).toBe(
        4,
      );
      expect(component.heatDropListIds).toContain("rot-0-heat-3-lane-3");
    });

    it("should select a cell on click and type a driver into it", () => {
      const rot = component.internalRotations[0];
      spyOn(component, "captureState").and.callThrough();

      cell(1, 2).click();
      fixture.detectChanges();
      expect(component.grid.isSelected(1, 2)).toBeTrue();
      expect(cell(1, 2).classList.contains("sel")).toBeTrue();

      keydown("3");

      expect(rot.heats![1].driverIndices).toEqual([0, 0, 3, 0]);
      // The selection moves on to the next lane
      expect(component.grid.isSelected(1, 3)).toBeTrue();
      expect(cell(1, 3).classList.contains("sel")).toBeTrue();
      expect(cell(1, 2).textContent?.trim()).toBe("RE_ROT_DRIVER_N");
      expect(mockTranslationService.translate).toHaveBeenCalledWith(
        "RE_ROT_DRIVER_N",
        { n: 3 },
      );
      expect(component.captureState).toHaveBeenCalled();
    });

    it("should display driver lane assignments as 'Driver X' using RE_ROT_DRIVER_N", () => {
      mockTranslationService.translate.and.callFake(
        (key: string, params?: Record<string, unknown>) => {
          if (key === "RE_ROT_DRIVER_N") {
            return `Driver ${params?.["n"]}`;
          }
          return key;
        },
      );
      fixture.detectChanges();

      expect(cell(0, 0).textContent?.trim()).toBe("Driver 1");
      expect(cell(0, 0).getAttribute("title")).toBe("Driver 1");
      expect(cell(0, 3).textContent?.trim()).toBe("Driver 4");
      expect(cell(1, 0).textContent?.trim()).toBe("RD_EMPTY_LANE");
    });

    it("should swap places when the typed driver is already in the heat", () => {
      const rot = component.internalRotations[0];
      cell(0, 0).click();
      keydown("3");

      // Driver 3 moves to lane 1, driver 1 takes driver 3's old lane
      expect(rot.heats![0].driverIndices).toEqual([3, 2, 1, 4]);
      expect(component.heatHasError(rot, 0)).toBeFalse();
      expect(component.grid.isSelected(0, 1)).toBeTrue();
    });

    it("should ignore drivers above the rotation's count and type step-ups after 's'", () => {
      const rot = component.internalRotations[0];
      cell(1, 0).click();

      keydown("5"); // only 4 drivers
      expect(rot.heats![1].driverIndices).toEqual([0, 0, 0, 0]);
      expect(component.grid.isSelected(1, 0)).toBeTrue();

      keydown("s");
      keydown("1");
      expect(rot.heats![1].driverIndices).toEqual([-1, 0, 0, 0]);
      expect(cell(1, 0).classList.contains("su")).toBeTrue();
      expect(cell(1, 0).getAttribute("title")).toBe("RD_STEP_UP_N");
    });

    it("should empty the cell on Delete and deselect on Escape", () => {
      const rot = component.internalRotations[0];
      cell(0, 2).click();
      keydown("Delete");
      expect(rot.heats![0].driverIndices).toEqual([1, 2, 0, 4]);
      expect(cell(0, 2).classList.contains("empty")).toBeTrue();

      keydown("Escape");
      expect(component.grid.selected).toBeNull();
      expect(fixture.nativeElement.querySelector(".grid-cell.sel")).toBeNull();
    });

    it("should not type into the grid while a text field has focus", () => {
      const rot = component.internalRotations[0];
      cell(1, 0).click();
      const desc = fixture.nativeElement.querySelector(
        "#rotation-desc-input-0",
      ) as HTMLInputElement;
      expect(desc).toBeTruthy();

      const label = desc.closest("label.rot-inline-field") as HTMLLabelElement;
      expect(label).toBeTruthy();
      expect(label.getAttribute("for")).toBe("rotation-desc-input-0");
      expect(label.querySelector(".rot-label")?.textContent?.trim()).toBe(
        "AM_LABEL_ROTATION_DESCRIPTION",
      );

      keydown("2", desc);
      expect(rot.heats![1].driverIndices).toEqual([0, 0, 0, 0]);
    });

    it("should place a palette driver dropped on a cell", () => {
      const rot = component.internalRotations[0];
      const dragEvent = () => ({
        preventDefault: jasmine.createSpy("preventDefault"),
        dataTransfer: null,
      });
      const chip = fixture.debugElement.query(
        By.css("[data-testid='palette-driver-2']"),
      );
      const target = fixture.debugElement.query(
        By.css("[data-testid='cell-1-3']"),
      );

      chip.triggerEventHandler("dragstart", dragEvent());
      const drop = dragEvent();
      target.triggerEventHandler("drop", drop);
      fixture.detectChanges();

      expect(rot.heats![1].driverIndices).toEqual([0, 0, 0, 2]);
      expect(drop.preventDefault).toHaveBeenCalled();
      expect(component.grid.drag).toBeNull();
      expect(component.grid.isSelected(1, 3)).toBeTrue();
    });

    it("should list the drivers who sit out each heat below the heat row as Driver X", () => {
      mockTranslationService.translate.and.callFake(
        (key: string, params?: Record<string, unknown>) => {
          if (key === "RE_ROT_DRIVER_N") {
            return `Driver ${params?.["n"]}`;
          }
          return key;
        },
      );
      fixture.detectChanges();

      const sitsOutRow = (row: number): HTMLElement | null =>
        fixture.nativeElement.querySelector(
          `[data-testid='heat-row-${row}'] [data-testid='sits-out-${row}']`,
        );
      const sitsOut = (row: number): string[] =>
        Array.from(
          fixture.nativeElement.querySelectorAll(
            `[data-testid='heat-row-${row}'] [data-testid='sits-out-${row}'] .sits-out-chip`,
          ),
        ).map((s) => (s as HTMLElement).textContent!.trim());

      expect(sitsOutRow(0)).toBeNull();
      expect(sitsOut(1)).toEqual([
        "Driver 1",
        "Driver 2",
        "Driver 3",
        "Driver 4",
      ]);

      component.selectRotation(1);
      fixture.detectChanges();
      expect(sitsOut(0)).toEqual(["Driver 5", "Driver 6"]);

      // Clicking a sit-out chip highlights that driver
      const firstChip = sitsOutRow(0)!.querySelector(
        ".sits-out-chip",
      ) as HTMLElement;
      firstChip.click();
      fixture.detectChanges();
      expect(component.isDriverHighlighted(5)).toBeTrue();
      expect(firstChip.classList.contains("hl")).toBeTrue();
    });

    it("should collapse and expand all sit-out sections via the global toggle and per-heat toggle", () => {
      component.selectRotation(1);
      component.addHeat(component.internalRotations[1]);
      fixture.detectChanges();

      const toggleAllBtn = fixture.nativeElement.querySelector(
        "app-heats-filter-bar #toggle-all-sitouts-btn",
      ) as HTMLButtonElement;
      expect(toggleAllBtn).toBeTruthy();
      expect(toggleAllBtn.getAttribute("aria-label")).toBe(
        "RD_COLLAPSE_ALL_SIT_OUTS",
      );
      expect(toggleAllBtn.getAttribute("aria-expanded")).toBe("true");
      expect(toggleAllBtn.textContent).toContain("unfold_less");
      expect(toggleAllBtn.textContent).toContain("RD_COLLAPSE_ALL_SIT_OUTS");
      expect(fixture.nativeElement.querySelectorAll(".sits-out").length).toBe(
        2,
      );

      toggleAllBtn.click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll(".sits-out").length).toBe(
        0,
      );
      expect(
        fixture.nativeElement.querySelectorAll(".sits-out-row.is-collapsed")
          .length,
      ).toBe(2);
      expect(toggleAllBtn.getAttribute("aria-label")).toBe(
        "RD_EXPAND_ALL_SIT_OUTS",
      );
      expect(toggleAllBtn.getAttribute("aria-expanded")).toBe("false");
      expect(toggleAllBtn.textContent).toContain("unfold_more");

      // Expand one heat individually
      const firstToggle = fixture.nativeElement.querySelector(
        ".sits-out-toggle",
      ) as HTMLButtonElement;
      firstToggle.click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll(".sits-out").length).toBe(
        1,
      );
      expect(toggleAllBtn.getAttribute("aria-label")).toBe(
        "RD_COLLAPSE_ALL_SIT_OUTS",
      );
      expect(toggleAllBtn.getAttribute("aria-expanded")).toBe("true");

      // Collapse all again, then expand all
      toggleAllBtn.click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll(".sits-out").length).toBe(
        0,
      );
      toggleAllBtn.click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll(".sits-out").length).toBe(
        2,
      );
    });

    it("should place a sit-out driver dragged into the heat grid as if from the drivers list", () => {
      const rot = component.internalRotations[1];
      component.selectRotation(1);
      fixture.detectChanges();

      const dragEvent = () => ({
        preventDefault: jasmine.createSpy("preventDefault"),
        dataTransfer: null,
      });
      const sitOutChip = fixture.debugElement.query(
        By.css("[data-testid='sits-out-driver-5']"),
      );
      expect(sitOutChip).toBeTruthy();
      expect(sitOutChip.attributes["draggable"]).toBe("true");

      const target = fixture.debugElement.query(
        By.css("[data-testid='cell-0-2']"),
      );

      sitOutChip.triggerEventHandler("dragstart", dragEvent());
      const drop = dragEvent();
      target.triggerEventHandler("drop", drop);
      fixture.detectChanges();

      expect(rot.heats![0].driverIndices).toEqual([1, 2, 5, 4]);
      expect(drop.preventDefault).toHaveBeenCalled();
      expect(component.grid.drag).toBeNull();
      expect(component.grid.isSelected(0, 2)).toBeTrue();
    });

    it("should end a step at a heat with the boundary button and remove it again", () => {
      const rot = component.internalRotations[0];
      const badges = fixture.nativeElement.querySelectorAll(".boundary-badge");
      // No boundary button below the last heat
      expect(badges.length).toBe(1);
      expect(
        fixture.nativeElement.querySelector("[data-testid='step-cutline']"),
      ).toBeNull();

      mockDataService.saveCustomRotation.calls.reset();
      (badges[0] as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(rot.heats![0].isStepUpBoundary).toBeTrue();
      expect(rot.heats![0].step).toBe(1);
      expect(rot.heats![1].step).toBe(2);
      // The edit is recorded and auto-saved
      expect(mockDataService.saveCustomRotation).toHaveBeenCalled();

      const cutline = fixture.nativeElement.querySelector(
        "[data-testid='step-cutline']",
      ) as HTMLElement;
      expect(cutline).toBeTruthy();
      expect(cutline.textContent).toContain("RE_ROT_STEP_ENDS");
      expect(fixture.nativeElement.querySelector(".boundary-badge")).toBeNull();
      expect(
        fixture.nativeElement.querySelector(".heat-meta")?.textContent,
      ).toContain("RD_STEP_LADDER_STEP");

      (cutline.querySelector(".cutline-remove") as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(rot.heats![0].isStepUpBoundary).toBeFalse();
      expect(rot.heats![1].step).toBe(1);
      expect(
        fixture.nativeElement.querySelector("[data-testid='step-cutline']"),
      ).toBeNull();
    });

    it("provides section-level guided tour steps for Custom Rotation Editor", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(3);
      expect(steps[1].selector).toBe("#driver-pool");
      expect(steps[2].selector).toBe("#step-up-pool");
    });
  });
});
