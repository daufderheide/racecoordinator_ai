import { Pipe, PipeTransform } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { DriverHeatData } from "@app/race/driver_heat_data";

import { AddLapSectionsDialogComponent } from "./add-lap-sections-dialog.component";

@Pipe({ name: "translate" })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

describe("AddLapSectionsDialogComponent", () => {
  let component: AddLapSectionsDialogComponent;
  let fixture: ComponentFixture<AddLapSectionsDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddLapSectionsDialogComponent, MockTranslatePipe],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AddLapSectionsDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should not display content when visible is false", () => {
    fixture.componentRef.setInput("visible", false);
    fixture.detectChanges();
    const backdrop = fixture.nativeElement.querySelector(".modal-backdrop");
    expect(backdrop).toBeNull();
  });

  it("should display content and show correct labels when visible is true", () => {
    const participant = {
      driver: { name: "John Doe", nickname: "Johnny", entity_id: "driver-1" },
    } as any;
    const hd = new DriverHeatData("hd-1", participant, 2);
    hd.userLaps = 0.5;

    fixture.componentRef.setInput("driverHeatData", hd);
    fixture.componentRef.setInput("numTrackSections", 100);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const backdrop = fixture.nativeElement.querySelector(".modal-backdrop");
    expect(backdrop).not.toBeNull();

    const driverNameEl =
      fixture.nativeElement.querySelector(".driver-info-panel");
    expect(driverNameEl.textContent).toContain("John Doe");

    const laneEl = fixture.nativeElement.querySelector(".lane-pill");
    expect(laneEl.textContent.trim()).toBe("3");

    const trackSectionsEl = fixture.nativeElement.querySelector(
      ".calculation-info .calc-value",
    );
    expect(trackSectionsEl.textContent.trim()).toBe("100");

    const inputEl = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    expect(inputEl.value).toBe("50"); // 0.5 * 100
  });

  it("should calculate laps correctly on input change", () => {
    fixture.componentRef.setInput("numTrackSections", 80);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const inputEl = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    inputEl.value = "20";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();

    expect(component.sectionsInput()).toBe(20);
    expect(component.calculatedLaps()).toBe(0.25); // 20 / 80

    const previewValEl = fixture.nativeElement.querySelector(".preview-value");
    expect(previewValEl.textContent).toContain("20");
    expect(previewValEl.textContent).toContain("0.25");
  });

  it("should emit confirm event on apply click", () => {
    spyOn(component.confirm, "emit");

    fixture.componentRef.setInput("numTrackSections", 100);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const inputEl = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    inputEl.value = "25";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();

    const applyBtn = fixture.nativeElement.querySelector(
      ".btn-confirm",
    ) as HTMLButtonElement;
    applyBtn.click();

    expect(component.confirm.emit).toHaveBeenCalledWith({
      userLaps: 0.25,
      userTime: 0,
    });
  });

  it("should emit cancel event on cancel click", () => {
    spyOn(component.cancel, "emit");
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const cancelBtn = fixture.nativeElement.querySelector(
      ".btn-cancel",
    ) as HTMLButtonElement;
    cancelBtn.click();

    expect(component.cancel.emit).toHaveBeenCalled();
  });

  it("should display auto segments info only when isAutoSegments is true", () => {
    const participant = {
      driver: { name: "Jane Doe", nickname: "Janie", entity_id: "driver-2" },
    } as any;
    const hd = new DriverHeatData("hd-2", participant, 1);
    hd.autoCalculatedLaps = 0.75;

    fixture.componentRef.setInput("driverHeatData", hd);
    fixture.componentRef.setInput("numTrackSections", 100);
    fixture.componentRef.setInput("visible", true);

    // Case 1: isAutoSegments is false
    fixture.componentRef.setInput("isAutoSegments", false);
    fixture.detectChanges();
    let textContent =
      fixture.nativeElement.querySelector(".result-preview").textContent;
    expect(textContent).not.toContain("RD_ADD_LAP_SECTIONS_AUTO_SEGMENTS");

    // Case 2: isAutoSegments is true
    fixture.componentRef.setInput("isAutoSegments", true);
    fixture.detectChanges();
    textContent =
      fixture.nativeElement.querySelector(".result-preview").textContent;
    expect(textContent).toContain("RD_ADD_LAP_SECTIONS_AUTO_SEGMENTS");
    expect(textContent).toContain("75"); // 0.75 * 100 auto segments
    expect(textContent).toContain("0.75");
  });

  it("should display heat and driver selectors in menu mode", () => {
    const mockHeats = [
      {
        heatNumber: 1,
        started: true,
        heatDrivers: [
          {
            laneIndex: 0,
            userLaps: 1.0,
            driver: { name: "Alice" },
          },
          {
            laneIndex: 1,
            userLaps: 2.0,
            driver: { name: "Bob" },
          },
        ],
      },
      {
        heatNumber: 2,
        started: true,
        heatDrivers: [
          {
            laneIndex: 0,
            userLaps: 3.0,
            driver: { name: "Charlie" },
          },
        ],
      },
    ] as any[];

    fixture.componentRef.setInput("heats", mockHeats);
    fixture.componentRef.setInput("isMenuMode", true);
    fixture.componentRef.setInput("numTrackSections", 100);
    fixture.componentRef.setInput("currentHeatNumber", 1);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const heatSelect = fixture.nativeElement.querySelector(
      "#heatSelect",
    ) as HTMLSelectElement;
    const driverSelect = fixture.nativeElement.querySelector(
      "#driverSelect",
    ) as HTMLSelectElement;
    expect(heatSelect).not.toBeNull();
    expect(driverSelect).not.toBeNull();

    // Alice is selected by default in Heat 1
    const driverInfoText =
      fixture.nativeElement.querySelector(".driver-info-panel").textContent;
    expect(driverInfoText).toContain("Alice");

    // Change heat to 2
    component.onHeatSelectChange(1);
    fixture.detectChanges();

    // Charlie should be active
    const driverInfoText2 =
      fixture.nativeElement.querySelector(".driver-info-panel").textContent;
    expect(driverInfoText2).toContain("Charlie");
  });

  it("should display no heats message and disable apply button if heats list is empty in menu mode", () => {
    const mockHeats = [] as any[];

    fixture.componentRef.setInput("heats", mockHeats);
    fixture.componentRef.setInput("isMenuMode", true);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const noHeatsPanel = fixture.nativeElement.querySelector(".no-heats-panel");
    expect(noHeatsPanel).not.toBeNull();
    expect(noHeatsPanel.textContent).toContain("RD_ADD_LAP_SECTIONS_NO_HEATS");

    const confirmBtn = fixture.nativeElement.querySelector(
      ".btn-confirm",
    ) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBeTrue();
  });

  it("should allow selecting and modifying unstarted heats in menu mode", () => {
    const mockHeats = [
      {
        heatNumber: 1,
        started: false,
        heatDrivers: [
          {
            laneIndex: 0,
            userLaps: 0,
            driver: { name: "Alice" },
          },
        ],
      },
    ] as any[];

    fixture.componentRef.setInput("heats", mockHeats);
    fixture.componentRef.setInput("isMenuMode", true);
    fixture.componentRef.setInput("currentHeatNumber", 1);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const noHeatsPanel = fixture.nativeElement.querySelector(".no-heats-panel");
    expect(noHeatsPanel).toBeNull();

    const heatSelect = fixture.nativeElement.querySelector("#heatSelect");
    expect(heatSelect).not.toBeNull();
    expect(heatSelect.querySelectorAll("app-custom-option").length).toBe(1);

    const driverInfoText =
      fixture.nativeElement.querySelector(".driver-info-panel").textContent;
    expect(driverInfoText).toContain("Alice");
  });

  it("should preserve edits across selectors and emit batch confirm payload on confirm in menu mode", () => {
    spyOn(component.confirm, "emit");

    const mockHeats = [
      {
        heatNumber: 1,
        started: false,
        heatDrivers: [
          {
            laneIndex: 0,
            userLaps: 1.0,
            driver: { name: "Alice" },
          },
          {
            laneIndex: 1,
            userLaps: 2.0,
            driver: { name: "Bob" },
          },
        ],
      },
    ] as any[];

    fixture.componentRef.setInput("heats", mockHeats);
    fixture.componentRef.setInput("isMenuMode", true);
    fixture.componentRef.setInput("numTrackSections", 100);
    fixture.componentRef.setInput("currentHeatNumber", 1);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    // Set Alice's input to 50
    const inputEl = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    inputEl.value = "50";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();

    // Select Bob
    component.onDriverSelectChange(1);
    fixture.detectChanges();

    // Verify Bob's value loads (2.0 * 100 = 200)
    expect(inputEl.value).toBe("200");

    // Set Bob's input to 250
    inputEl.value = "250";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();

    // Select Alice again
    component.onDriverSelectChange(0);
    fixture.detectChanges();

    // Verify Alice's edited value (50) is preserved
    expect(inputEl.value).toBe("50");

    // Confirm/Apply
    component.onConfirm();

    expect(component.confirm.emit).toHaveBeenCalledWith({
      isBatch: true,
      updates: [
        { heatNumber: 1, laneIndex: 0, userLaps: 0.5, userTime: 0 },
        { heatNumber: 1, laneIndex: 1, userLaps: 2.5, userTime: 0 },
      ],
    });
  });

  it("should default to the current heat even if it has not started", () => {
    const mockHeats = [
      {
        heatNumber: 1,
        started: true,
        heatDrivers: [
          { laneIndex: 0, userLaps: 1.0, driver: { name: "Alice" } },
        ],
      },
      {
        heatNumber: 2,
        started: false,
        heatDrivers: [{ laneIndex: 0, userLaps: 2.0, driver: { name: "Bob" } }],
      },
      {
        heatNumber: 3,
        started: false,
        heatDrivers: [
          { laneIndex: 0, userLaps: 3.0, driver: { name: "Charlie" } },
        ],
      },
    ] as any[];

    // Case 1: Current heat is heat 2 (unstarted)
    fixture.componentRef.setInput("heats", mockHeats);
    fixture.componentRef.setInput("isMenuMode", true);
    fixture.componentRef.setInput("currentHeatNumber", 2);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    expect(component.selectedHeatIndex()).toBe(1);

    // Close and reset visible to re-trigger dialog opening effect
    fixture.componentRef.setInput("visible", false);
    fixture.detectChanges();

    // Case 2: Current heat is heat 3 (unstarted)
    fixture.componentRef.setInput("currentHeatNumber", 3);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    expect(component.selectedHeatIndex()).toBe(2);
  });

  it("should register updates specifically to the selected heat instead of the current heat when selecting a different heat in the dropdown", () => {
    spyOn(component.confirm, "emit");

    const mockHeats = [
      {
        heatNumber: 1,
        started: true,
        heatDrivers: [
          { laneIndex: 0, userLaps: 1.0, driver: { name: "Alice" } },
        ],
      },
      {
        heatNumber: 2,
        started: true,
        heatDrivers: [{ laneIndex: 0, userLaps: 2.0, driver: { name: "Bob" } }],
      },
    ] as any[];

    fixture.componentRef.setInput("heats", mockHeats);
    fixture.componentRef.setInput("isMenuMode", true);
    fixture.componentRef.setInput("currentHeatNumber", 2);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    // Default should be index 1 (Heat 2) because currentHeatNumber is 2 and it has started
    expect(component.selectedHeatIndex()).toBe(1);

    // Simulate changing dropdown to index 0 (Heat 1)
    component.onHeatSelectChange(0);
    fixture.detectChanges();

    // Set input to 150 sections (1.5 laps)
    const inputEl = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    inputEl.value = "150";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();

    // Confirm/Apply
    component.onConfirm();

    // Verification: updates must only contain Heat 1 update, NOT Heat 2
    expect(component.confirm.emit).toHaveBeenCalledWith({
      isBatch: true,
      updates: [{ heatNumber: 1, laneIndex: 0, userLaps: 1.5, userTime: 0 }],
    });
  });

  it("should focus and select the input when heat or driver changes in menu mode", async () => {
    const mockHeats = [
      {
        heatNumber: 1,
        started: true,
        heatDrivers: [
          { laneIndex: 0, userLaps: 1.0, driver: { name: "Alice" } },
          { laneIndex: 1, userLaps: 1.0, driver: { name: "Charlie" } },
        ],
      },
      {
        heatNumber: 2,
        started: true,
        heatDrivers: [{ laneIndex: 0, userLaps: 2.0, driver: { name: "Bob" } }],
      },
    ] as any[];

    fixture.componentRef.setInput("heats", mockHeats);
    fixture.componentRef.setInput("isMenuMode", true);
    fixture.componentRef.setInput("currentHeatNumber", 1);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0)); // clear initial timeout

    const inputEl = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    spyOn(inputEl, "focus");
    spyOn(inputEl, "select");

    // Change heat
    component.onHeatSelectChange(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(inputEl.focus).toHaveBeenCalled();
    expect(inputEl.select).toHaveBeenCalled();

    (inputEl.focus as jasmine.Spy).calls.reset();
    (inputEl.select as jasmine.Spy).calls.reset();

    // Change heat back to test driver change
    component.onHeatSelectChange(0);
    await new Promise((r) => setTimeout(r, 0));
    (inputEl.focus as jasmine.Spy).calls.reset();
    (inputEl.select as jasmine.Spy).calls.reset();

    // Change driver
    component.onDriverSelectChange(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(inputEl.focus).toHaveBeenCalled();
    expect(inputEl.select).toHaveBeenCalled();
  });

  it("should handle historical race record format with heat.drivers, lane, and driverName", () => {
    const historicalHeats = [
      {
        heatNumber: 1,
        drivers: [
          {
            lane: 2,
            userLaps: 0.5,
            name: "Historical Racer",
            laps: [{ lapTime: 3.2 }],
          },
        ],
      },
    ] as any[];

    fixture.componentRef.setInput("heats", historicalHeats);
    fixture.componentRef.setInput("isMenuMode", true);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const drivers = component.currentHeatDrivers();
    expect(drivers.length).toBe(1);
    expect(drivers[0].laneIndex).toBe(2);
    expect(drivers[0].driverName).toBe("Historical Racer");
  });

  it("should update time adjustment and preview calculated total time", () => {
    spyOn(component.confirm, "emit");

    const participant = {
      driver: { name: "Test Driver", entity_id: "driver-1" },
    } as any;
    const hd = new DriverHeatData("hd-1", participant, 0);
    hd.totalTime = 60.0;
    hd.userTime = 1.5;

    fixture.componentRef.setInput("driverHeatData", hd);
    fixture.componentRef.setInput("numTrackSections", 100);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const timeInput = fixture.nativeElement.querySelector(
      "#timeAdjustmentInput",
    ) as HTMLInputElement;
    expect(timeInput).not.toBeNull();
    expect(timeInput.value).toBe("1.5");

    // Modify time adjustment to 3.250
    timeInput.value = "3.250";
    timeInput.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();

    expect(component.timeAdjustmentInput()).toBe(3.25);
    // Base physical time = 60.0 - 1.5 = 58.5. New total = 58.5 + 3.25 = 61.75
    expect(component.calculatedTotalTime()).toBeCloseTo(61.75, 2);

    const applyBtn = fixture.nativeElement.querySelector(
      ".btn-confirm",
    ) as HTMLButtonElement;
    applyBtn.click();

    expect(component.confirm.emit).toHaveBeenCalledWith({
      userLaps: 0,
      userTime: 3.25,
    });
  });

  it("should display title Adjust Lap Sections/Time and arrange lap elements before time adjustment at the bottom", () => {
    const participant = {
      driver: { name: "Test Driver", entity_id: "driver-1" },
    } as any;
    const hd = new DriverHeatData("hd-1", participant, 0);

    fixture.componentRef.setInput("driverHeatData", hd);
    fixture.componentRef.setInput("numTrackSections", 100);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const titleEl = fixture.nativeElement.querySelector(".modal-title");
    expect(titleEl).not.toBeNull();
    expect(titleEl.textContent.trim()).toBe("RD_ADD_LAP_SECTIONS_TITLE");

    const sectionsInput = fixture.nativeElement.querySelector(
      "#sectionsInput",
    ) as HTMLInputElement;
    const timeInput = fixture.nativeElement.querySelector(
      "#timeAdjustmentInput",
    ) as HTMLInputElement;

    expect(sectionsInput).not.toBeNull();
    expect(timeInput).not.toBeNull();
    expect(sectionsInput.classList.contains("selector-input")).toBeTrue();
    expect(timeInput.classList.contains("selector-input")).toBeTrue();
    expect(timeInput.getAttribute("step")).toBe("0.5");

    // Verify DOM order: sectionsInput appears before timeAdjustmentInput
    const inputRows = fixture.nativeElement.querySelectorAll(".input-row");
    expect(inputRows.length).toBe(2);
    expect(inputRows[0].contains(sectionsInput)).toBeTrue();
    expect(inputRows[1].contains(timeInput)).toBeTrue();

    // Verify time adjustment preview is at the bottom
    const previewBoxes =
      fixture.nativeElement.querySelectorAll(".result-preview");
    expect(previewBoxes.length).toBe(2);
    expect(previewBoxes[1].classList.contains("time-preview")).toBeTrue();
    expect(previewBoxes[1].textContent).toContain(
      "RD_ADD_LAP_SECTIONS_TOTAL_TIME_PREVIEW",
    );
  });

  it("should configure time adjustment input with step=0.5 and increment/decrement by 0.5s", () => {
    const participant = {
      driver: { name: "Test Driver", entity_id: "driver-1" },
    } as any;
    const hd = new DriverHeatData("hd-1", participant, 0);

    fixture.componentRef.setInput("driverHeatData", hd);
    fixture.componentRef.setInput("numTrackSections", 100);
    fixture.componentRef.setInput("visible", true);
    fixture.detectChanges();

    const timeInput = fixture.nativeElement.querySelector(
      "#timeAdjustmentInput",
    ) as HTMLInputElement;

    expect(timeInput).not.toBeNull();
    expect(timeInput.getAttribute("step")).toBe("0.5");

    timeInput.value = "0";
    timeInput.stepUp();
    timeInput.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();

    expect(component.timeAdjustmentInput()).toBe(0.5);

    timeInput.stepDown();
    timeInput.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();

    expect(component.timeAdjustmentInput()).toBe(0);
  });

  describe("Crash and Learn in AddLapSectionsDialog", () => {
    const mockRace = {
      crash_and_learn_options: {
        enabled: true,
        max_crashes: 3,
        heat_crash_lap_penalty: 1.0,
        heat_time_penalty: 2.5,
        dq_heat_score_percentage: 100.0,
      },
    };

    it("should display crashes stepper and penalties when CNL is enabled", () => {
      const participant = {
        driver: { name: "Crash Driver", entity_id: "driver-c" },
      } as any;
      const hd = new DriverHeatData("hd-c", participant, 1);
      hd.crashes = 2;

      fixture.componentRef.setInput("race", mockRace);
      fixture.componentRef.setInput("driverHeatData", hd);
      fixture.componentRef.setInput("numTrackSections", 100);
      fixture.componentRef.setInput("visible", true);
      fixture.detectChanges();

      expect(component.isCnlEnabled()).toBeTrue();
      expect(component.crashesInput()).toBe(2);
      expect(component.calculatedPenaltyLaps()).toBe(2.0); // 2 * 1.0
      expect(component.calculatedPenaltyTime()).toBe(5.0); // 2 * 2.5
      expect(component.isDisqualifiedPreview()).toBeFalse(); // 2 <= 3

      // Verify penalty labels rendered
      const penaltyLapsEl = fixture.nativeElement.querySelector(
        ".result-preview .penalty-value",
      );
      expect(penaltyLapsEl).not.toBeNull();
      expect(penaltyLapsEl.textContent).toContain("-2.00");

      const penaltyTimeEl = fixture.nativeElement.querySelector(
        ".time-preview .penalty-value",
      );
      expect(penaltyTimeEl).not.toBeNull();
      expect(penaltyTimeEl.textContent).toContain("+5.000s");
    });

    it("should trigger disqualification preview on 4th crash when max is 3 and clear on decrement", () => {
      const participant = {
        driver: { name: "DQ Driver", entity_id: "driver-dq" },
      } as any;
      const hd = new DriverHeatData("hd-dq", participant, 0);
      hd.crashes = 3;

      fixture.componentRef.setInput("race", mockRace);
      fixture.componentRef.setInput("driverHeatData", hd);
      fixture.componentRef.setInput("numTrackSections", 100);
      fixture.componentRef.setInput("visible", true);
      fixture.detectChanges();

      expect(component.isDisqualifiedPreview()).toBeFalse(); // 3 <= 3
      let dqBanner = fixture.nativeElement.querySelector(".dq-warning-banner");
      expect(dqBanner).toBeNull();

      // Increment to 4
      component.incrementCrashes();
      fixture.detectChanges();

      expect(component.crashesInput()).toBe(4);
      expect(component.isDisqualifiedPreview()).toBeTrue(); // 4 > 3
      dqBanner = fixture.nativeElement.querySelector(".dq-warning-banner");
      expect(dqBanner).not.toBeNull();
      expect(dqBanner.textContent).toContain("RD_DISQUALIFIED");

      // Decrement back to 3
      component.decrementCrashes();
      fixture.detectChanges();

      expect(component.crashesInput()).toBe(3);
      expect(component.isDisqualifiedPreview()).toBeFalse();
      dqBanner = fixture.nativeElement.querySelector(".dq-warning-banner");
      expect(dqBanner).toBeNull();
    });

    it("should include crashes in confirm emit", () => {
      spyOn(component.confirm, "emit");
      const participant = {
        driver: { name: "Emit Driver", entity_id: "driver-e" },
      } as any;
      const hd = new DriverHeatData("hd-e", participant, 0);
      hd.crashes = 1;

      fixture.componentRef.setInput("race", mockRace);
      fixture.componentRef.setInput("driverHeatData", hd);
      fixture.componentRef.setInput("numTrackSections", 100);
      fixture.componentRef.setInput("visible", true);
      fixture.detectChanges();

      component.incrementCrashes(); // now 2
      component.onConfirm();

      expect(component.confirm.emit).toHaveBeenCalledWith({
        userLaps: 0,
        userTime: 0,
        crashes: 2,
      });
    });
  });

  describe("Default heat and driver selection when opened from overall data source widgets", () => {
    function makeHeatDriver(
      participantId: string,
      driverId: string,
      name: string,
      laneIndex: number,
      opts?: {
        userLaps?: number;
        userTime?: number;
        totalTime?: number;
        actualDriverId?: string;
        actualDriverName?: string;
        teamId?: string;
        teamName?: string;
      },
    ): DriverHeatData {
      const driverModel: any = {
        entity_id: driverId,
        name,
        nickname: name,
      };
      const participant: any = {
        objectId: participantId,
        driver: driverModel,
        ...(opts?.teamId
          ? { team: { entity_id: opts.teamId, name: opts.teamName || "Team" } }
          : {}),
      };
      const actualDriver: any = opts?.actualDriverId
        ? {
            entity_id: opts.actualDriverId,
            name: opts.actualDriverName || name,
          }
        : undefined;
      const hd = new DriverHeatData(
        `hd-${participantId}-${laneIndex}`,
        participant,
        laneIndex,
        actualDriver,
      );
      if (opts?.userLaps !== undefined) hd.userLaps = opts.userLaps;
      if (opts?.userTime !== undefined) hd.userTime = opts.userTime;
      if (opts?.totalTime !== undefined) hd.totalTime = opts.totalTime;
      return hd;
    }

    it("should default to the current heat and clicked driver when the driver is racing in the started current heat", () => {
      const h1 = {
        heatNumber: 1,
        started: true,
        heatDrivers: [
          makeHeatDriver("rp-alice", "d-alice", "Alice", 0, { userLaps: 0.25 }),
          makeHeatDriver("rp-bob", "d-bob", "Bob", 1, { userLaps: 0.5 }),
        ],
      };
      const h2 = {
        heatNumber: 2,
        started: true,
        heatDrivers: [
          makeHeatDriver("rp-charlie", "d-charlie", "Charlie", 0, {
            userLaps: 0.75,
          }),
          makeHeatDriver("rp-bob", "d-bob", "Bob", 1, {
            userLaps: 1.0,
            totalTime: 25.0,
            userTime: 1.0,
          }),
        ],
      };
      const h3 = {
        heatNumber: 3,
        started: false,
        heatDrivers: [
          makeHeatDriver("rp-bob", "d-bob", "Bob", 0, { userLaps: 0 }),
          makeHeatDriver("rp-dave", "d-dave", "Dave", 1, { userLaps: 0 }),
        ],
      };

      // Synthetic overall DriverHeatData for Bob (laneIndex = -1, matching by participant.objectId)
      const clickedBob = new DriverHeatData(
        "rp-bob",
        {
          objectId: "rp-bob",
          driver: { entity_id: "d-bob", name: "Bob" },
        } as any,
        -1,
      );

      fixture.componentRef.setInput("heats", [h1, h2, h3]);
      fixture.componentRef.setInput("isMenuMode", true);
      fixture.componentRef.setInput("currentHeatNumber", 2);
      fixture.componentRef.setInput("numTrackSections", 100);
      fixture.componentRef.setInput("driverHeatData", clickedBob);
      fixture.componentRef.setInput("visible", true);
      fixture.detectChanges();

      expect(component.selectedHeatIndex()).toBe(1); // Heat 2 (current heat, started)
      expect(component.selectedLaneIndex()).toBe(1); // Bob in lane index 1 of Heat 2
      expect(component.activeDriverHeatData()?.driverName).toBe("Bob");
      expect(component.sectionsInput()).toBe(100); // userLaps = 1.0 * 100
      expect(component.timeAdjustmentInput()).toBe(1.0);
      expect(component.calculatedTotalTime()).toBeCloseTo(25.0, 2);
    });

    it("should default to the last heat the driver raced in when they are not in the current heat", () => {
      const h1 = {
        heatNumber: 1,
        started: true,
        heatDrivers: [
          makeHeatDriver("rp-alice", "d-alice", "Alice", 0, { userLaps: 0.5 }),
          makeHeatDriver("rp-bob", "d-bob", "Bob", 1),
        ],
      };
      const h2 = {
        heatNumber: 2,
        started: true,
        heatDrivers: [
          makeHeatDriver("rp-bob", "d-bob", "Bob", 0),
          makeHeatDriver("rp-charlie", "d-charlie", "Charlie", 1),
        ],
      };
      const h3 = {
        heatNumber: 3,
        started: false,
        heatDrivers: [
          makeHeatDriver("rp-alice", "d-alice", "Alice", 1, { userLaps: 0 }),
        ],
      };

      const clickedAlice = new DriverHeatData(
        "rp-alice",
        {
          objectId: "rp-alice",
          driver: { entity_id: "d-alice", name: "Alice" },
        } as any,
        -1,
      );

      fixture.componentRef.setInput("heats", [h1, h2, h3]);
      fixture.componentRef.setInput("isMenuMode", true);
      fixture.componentRef.setInput("currentHeatNumber", 2);
      fixture.componentRef.setInput("numTrackSections", 100);
      fixture.componentRef.setInput("driverHeatData", clickedAlice);
      fixture.componentRef.setInput("visible", true);
      fixture.detectChanges();

      expect(component.selectedHeatIndex()).toBe(0); // Heat 1 (last heat Alice raced in)
      expect(component.selectedLaneIndex()).toBe(0);
      expect(component.activeDriverHeatData()?.driverName).toBe("Alice");
      expect(component.sectionsInput()).toBe(50);
    });

    it("should default to the previous raced heat if the current heat has not started yet", () => {
      const h1 = {
        heatNumber: 1,
        started: true,
        heatDrivers: [
          makeHeatDriver("rp-bob", "d-bob", "Bob", 0),
          makeHeatDriver("rp-alice", "d-alice", "Alice", 1, { userLaps: 0.25 }),
        ],
      };
      const h2 = {
        heatNumber: 2,
        started: false, // Current heat has not started yet
        heatDrivers: [
          makeHeatDriver("rp-alice", "d-alice", "Alice", 0),
          makeHeatDriver("rp-charlie", "d-charlie", "Charlie", 1),
        ],
      };

      const clickedAlice = h2.heatDrivers[0]; // activeHeatDriver from Heat 2

      fixture.componentRef.setInput("heats", [h1, h2]);
      fixture.componentRef.setInput("isMenuMode", true);
      fixture.componentRef.setInput("currentHeatNumber", 2);
      fixture.componentRef.setInput("numTrackSections", 100);
      fixture.componentRef.setInput("driverHeatData", clickedAlice);
      fixture.componentRef.setInput("visible", true);
      fixture.detectChanges();

      expect(component.selectedHeatIndex()).toBe(0); // Heat 1
      expect(component.selectedLaneIndex()).toBe(1); // Alice is lane 1 in Heat 1
      expect(component.sectionsInput()).toBe(25);
    });

    it("should default to the first heat the driver races in when the driver has not raced in any heat yet", () => {
      const h1 = {
        heatNumber: 1,
        started: true,
        heatDrivers: [makeHeatDriver("rp-alice", "d-alice", "Alice", 0)],
      };
      const h2 = {
        heatNumber: 2,
        started: false,
        heatDrivers: [makeHeatDriver("rp-alice", "d-alice", "Alice", 0)],
      };
      const h3 = {
        heatNumber: 3,
        started: false,
        heatDrivers: [
          makeHeatDriver("rp-alice", "d-alice", "Alice", 0),
          makeHeatDriver("rp-dave", "d-dave", "Dave", 1),
        ],
      };
      const h4 = {
        heatNumber: 4,
        started: false,
        heatDrivers: [makeHeatDriver("rp-dave", "d-dave", "Dave", 0)],
      };

      const clickedDave = new DriverHeatData(
        "rp-dave",
        {
          objectId: "rp-dave",
          driver: { entity_id: "d-dave", name: "Dave" },
        } as any,
        -1,
      );

      fixture.componentRef.setInput("heats", [h1, h2, h3, h4]);
      fixture.componentRef.setInput("isMenuMode", true);
      fixture.componentRef.setInput("currentHeatNumber", 1);
      fixture.componentRef.setInput("driverHeatData", clickedDave);
      fixture.componentRef.setInput("visible", true);
      fixture.detectChanges();

      expect(component.selectedHeatIndex()).toBe(2); // Heat 3 (first heat Dave races in)
      expect(component.selectedLaneIndex()).toBe(1); // Dave is index 1 in Heat 3
      expect(component.activeDriverHeatData()?.driverName).toBe("Dave");
    });

    it("should match team participants across heats even when actualDriver differs", () => {
      const h1 = {
        heatNumber: 1,
        started: true,
        heatDrivers: [
          makeHeatDriver("rp-other", "d-other", "Other", 0),
          makeHeatDriver("rp-team-a", "d-lead", "Lead", 1, {
            teamId: "team-a",
            teamName: "Team A",
            actualDriverId: "d-t1",
            actualDriverName: "Teammate 1",
            userLaps: 0.5,
          }),
        ],
      };
      const h2 = {
        heatNumber: 2,
        started: false,
        heatDrivers: [
          makeHeatDriver("rp-team-a", "d-lead", "Lead", 0, {
            teamId: "team-a",
            teamName: "Team A",
            actualDriverId: "d-t2",
            actualDriverName: "Teammate 2",
          }),
        ],
      };

      const clickedTeam = h2.heatDrivers[0];

      fixture.componentRef.setInput("heats", [h1, h2]);
      fixture.componentRef.setInput("isMenuMode", true);
      fixture.componentRef.setInput("currentHeatNumber", 2);
      fixture.componentRef.setInput("numTrackSections", 100);
      fixture.componentRef.setInput("driverHeatData", clickedTeam);
      fixture.componentRef.setInput("visible", true);
      fixture.detectChanges();

      expect(component.selectedHeatIndex()).toBe(0); // Heat 1
      expect(component.selectedLaneIndex()).toBe(1);
      expect(component.sectionsInput()).toBe(50);
    });
  });
});
