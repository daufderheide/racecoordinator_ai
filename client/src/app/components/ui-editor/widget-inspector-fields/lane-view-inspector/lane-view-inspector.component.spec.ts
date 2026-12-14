import { ComponentFixture, TestBed } from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { FontService } from "@app/services/font.service";

import { LaneViewInspectorComponent } from "./lane-view-inspector.component";

describe("LaneViewInspectorComponent", () => {
  let component: LaneViewInspectorComponent;
  let fixture: ComponentFixture<LaneViewInspectorComponent>;
  let changeSpy: jasmine.Spy;
  let fontServiceSpy: jasmine.SpyObj<FontService>;

  beforeEach(async () => {
    const fontSpy = jasmine.createSpyObj("FontService", ["loadLocalFonts"], {
      availableFonts: () => ["Font A", "Font B"],
    });

    await TestBed.configureTestingModule({
      imports: [FormsModule, LaneViewInspectorComponent, TranslatePipe],
      providers: [{ provide: FontService, useValue: fontSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(LaneViewInspectorComponent);
    component = fixture.componentInstance;
    fontServiceSpy = TestBed.inject(FontService) as jasmine.SpyObj<FontService>;

    fixture.componentRef.setInput("settings", {
      timeDecimalPlaces: 3,
      lapDecimalPlaces: 2,
      columnFontFamily: "",
      columnFontSize: 24,
      columnTextColor: "",
      dataFontFamily: "",
      dataFontSize: 54,
      dataTextColor: "",
      insetTimeDecimalPlaces: 3,
      insetLapDecimalPlaces: 2,
      insetFontFamily: "",
      insetFontSize: 24,
      insetTextColor: "",
    });
    fixture.componentRef.setInput("globalSettings", {
      racedayColumns: ["col1", "col2"],
      practiceRacedayColumns: ["pcol1"],
      columnVisibility: { col1: "Always" },
      practiceColumnVisibility: { pcol1: "FuelRaceOnly" },
    });
    fixture.componentRef.setInput("availableColumns", [
      { key: "col1", label: "Col 1" },
    ]);
    fixture.componentRef.setInput("isPracticeMode", false);

    changeSpy = spyOn(component.change, "emit");
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should emit change when settings change", () => {
    component.onSettingsChange();
    expect(changeSpy).toHaveBeenCalled();
  });

  it("should bind insetTimeDecimalPlaces and emit change on selection", () => {
    const selects = Array.from(
      fixture.nativeElement.querySelectorAll("app-custom-select"),
    ) as HTMLElement[];
    const selectEl =
      selects.find((el) =>
        el
          .closest(".inspector-section")
          ?.textContent?.includes("UE_INSPECTOR_LANE_VIEW_TIME_DECIMAL_PLACES"),
      ) ?? selects[3];
    const trigger = selectEl.querySelector(
      ".custom-select-trigger",
    ) as HTMLElement;
    trigger.click();
    fixture.detectChanges();
    const opt = selectEl.querySelector(
      '.custom-select-option[data-value="1"]',
    ) as HTMLElement;
    opt?.click();
    fixture.detectChanges();
    expect(Number(component.settings().insetTimeDecimalPlaces)).toBe(1);
    expect(changeSpy).toHaveBeenCalled();
  });

  it("should bind insetLapDecimalPlaces and emit change on selection", () => {
    const selects = Array.from(
      fixture.nativeElement.querySelectorAll("app-custom-select"),
    ) as HTMLElement[];
    const selectEl =
      selects.find((el) =>
        el
          .closest(".inspector-section")
          ?.textContent?.includes("UE_INSPECTOR_LANE_VIEW_LAP_DECIMAL_PLACES"),
      ) ?? selects[4];
    const trigger = selectEl.querySelector(
      ".custom-select-trigger",
    ) as HTMLElement;
    trigger.click();
    fixture.detectChanges();
    const opt = selectEl.querySelector(
      '.custom-select-option[data-value="0"]',
    ) as HTMLElement;
    opt?.click();
    fixture.detectChanges();
    expect(Number(component.settings().insetLapDecimalPlaces)).toBe(0);
    expect(changeSpy).toHaveBeenCalled();
  });

  it("should update color and emit change on onColorChange", () => {
    const event = {
      target: {
        value: "#ff0000",
      },
    } as any;

    component.onColorChange("columnTextColor", event);
    expect(component.settings().columnTextColor).toBe("#ff0000");
    expect(changeSpy).toHaveBeenCalled();
  });

  it("should reset color to empty string and emit change on resetColor", () => {
    component.settings().columnTextColor = "#ffffff";
    component.resetColor("columnTextColor");
    expect(component.settings().columnTextColor).toBe("");
    expect(changeSpy).toHaveBeenCalled();
  });

  it("should trigger loadLocalFonts on font service when select element is focused", () => {
    const selects = Array.from(
      fixture.nativeElement.querySelectorAll("app-custom-select"),
    ) as HTMLElement[];
    const selectEl =
      selects.find((el) =>
        el
          .closest(".inspector-section")
          ?.textContent?.includes("UE_INSPECTOR_FONT_FAMILY"),
      ) ?? selects[1];
    selectEl.dispatchEvent(new Event("focus"));
    expect(fontServiceSpy.loadLocalFonts).toHaveBeenCalled();
  });

  it("should disable font size inputs when disableFontSizes is true", async () => {
    fixture.componentRef.setInput("disableFontSizes", true);
    fixture.detectChanges();
    await fixture.whenStable();
    const sliders = fixture.nativeElement.querySelectorAll(
      'input[type="range"]',
    );
    expect(sliders.length).toBeGreaterThan(0);
    sliders.forEach((slider: HTMLInputElement) => {
      expect(slider.disabled).toBeTrue();
    });
  });

  it("should get current columns based on practice mode", () => {
    expect(component.currentColumns).toEqual(["col1", "col2"]);
    fixture.componentRef.setInput("isPracticeMode", true);
    expect(component.currentColumns).toEqual(["pcol1"]);
  });

  it("should handle deleteColumn", () => {
    component.deleteColumn("col1");
    expect(component.globalSettings()?.racedayColumns).toEqual(["col2"]);
    expect(changeSpy).toHaveBeenCalled();
  });

  it("should return the correct column label", () => {
    expect(component.getColumnLabel("col1")).toBe("Col 1");
    expect(component.getColumnLabel("imageset_fuel-gauge-builtin")).toBe(
      "RD_COL_FUEL_GAUGE",
    );
    expect(component.getColumnLabel("default_fuel_gauge")).toBe(
      "RD_COL_FUEL_GAUGE",
    );
    expect(component.getColumnLabel("Default Fuel Gauge")).toBe(
      "RD_COL_FUEL_GAUGE",
    );
    expect(component.getColumnLabel("ghostPacing")).toBe(
      "RD_COL_GHOST_PACING_LANE_RECORD",
    );
    expect(component.getColumnLabel("ghostPacingPB")).toBe(
      "RD_COL_GHOST_PACING_PERSONAL_BEST",
    );
    expect(component.getColumnLabel("ghostPacingPersonalAvg")).toBe(
      "RD_COL_GHOST_PACING_PERSONAL_AVG",
    );
    expect(component.getColumnLabel("ghostPacingPersonalMedian")).toBe(
      "RD_COL_GHOST_PACING_PERSONAL_MEDIAN",
    );
    expect(component.getColumnLabel("ghostPacingLeaderAvg")).toBe(
      "RD_COL_GHOST_PACING_LEADER_AVG",
    );
    expect(component.getColumnLabel("ghostPacingLeaderMedian")).toBe(
      "RD_COL_GHOST_PACING_LEADER_MEDIAN",
    );
    expect(component.getColumnLabel("ghostPacingLeaderBest")).toBe(
      "RD_COL_GHOST_PACING_LEADER_BEST",
    );
    expect(component.getColumnLabel("overallGhostPacing")).toBe(
      "RD_COL_OVERALL_GHOST_PACING_RECORD",
    );
    expect(component.getColumnLabel("overallGhostPacingPB")).toBe(
      "RD_COL_OVERALL_GHOST_PACING_PERSONAL_BEST",
    );
    expect(component.getColumnLabel("overallGhostPacingPersonalAvg")).toBe(
      "RD_COL_OVERALL_GHOST_PACING_PERSONAL_AVG",
    );
    expect(component.getColumnLabel("overallGhostPacingPersonalMedian")).toBe(
      "RD_COL_OVERALL_GHOST_PACING_PERSONAL_MEDIAN",
    );
    expect(component.getColumnLabel("overallGhostPacingLeaderAvg")).toBe(
      "RD_COL_OVERALL_GHOST_PACING_LEADER_AVG",
    );
    expect(component.getColumnLabel("overallGhostPacingLeaderMedian")).toBe(
      "RD_COL_OVERALL_GHOST_PACING_LEADER_MEDIAN",
    );
    expect(component.getColumnLabel("overallGhostPacingLeaderBest")).toBe(
      "RD_COL_OVERALL_GHOST_PACING_LEADER_BEST",
    );
    expect(component.getColumnLabel("unknown")).toBe("unknown");
  });

  it("should return correct column label for analysis and lap columns in availableColumns", () => {
    fixture.componentRef.setInput("availableColumns", [
      { key: "physicalLapCount", label: "UI_EDITOR_COL_LAP_COUNT" },
      { key: "standardDeviation", label: "RD_COL_STD_DEV" },
      { key: "consistencyScore", label: "RD_COL_CONSISTENCY" },
      { key: "averageTop5", label: "RD_COL_AVG_TOP_5" },
      { key: "averageTop10", label: "RD_COL_AVG_TOP_10" },
      { key: "averageTop15", label: "RD_COL_AVG_TOP_15" },
      { key: "top2Consecutive", label: "RD_COL_TOP_2_CONSECUTIVE" },
      { key: "top3Consecutive", label: "RD_COL_TOP_3_CONSECUTIVE" },
    ]);
    expect(component.getColumnLabel("physicalLapCount")).toBe(
      "UI_EDITOR_COL_LAP_COUNT",
    );
    expect(component.getColumnLabel("standardDeviation")).toBe(
      "RD_COL_STD_DEV",
    );
    expect(component.getColumnLabel("consistencyScore")).toBe(
      "RD_COL_CONSISTENCY",
    );
    expect(component.getColumnLabel("averageTop5")).toBe("RD_COL_AVG_TOP_5");
    expect(component.getColumnLabel("averageTop10")).toBe("RD_COL_AVG_TOP_10");
    expect(component.getColumnLabel("averageTop15")).toBe("RD_COL_AVG_TOP_15");
    expect(component.getColumnLabel("top2Consecutive")).toBe(
      "RD_COL_TOP_2_CONSECUTIVE",
    );
    expect(component.getColumnLabel("top3Consecutive")).toBe(
      "RD_COL_TOP_3_CONSECUTIVE",
    );
  });

  it("should handle drag drop reordering", () => {
    const event = {
      previousIndex: 0,
      currentIndex: 1,
    } as any;
    component.drop(event);
    // current columns were ['col1', 'col2']. after drop they become ['col2', 'col1']
    expect(component.currentColumns).toEqual(["col2", "col1"]);
    expect(changeSpy).toHaveBeenCalled();
  });

  it("should handle onDragStart", () => {
    const dataTransferSpy = jasmine.createSpyObj("DataTransfer", ["setData"]);
    const event = { dataTransfer: dataTransferSpy } as any;
    component.onDragStart(event, { key: "newCol", label: "New Column" });
    expect(dataTransferSpy.setData).toHaveBeenCalledWith(
      "application/json",
      JSON.stringify({
        type: "new-column",
        key: "newCol",
        label: "New Column",
      }),
    );
    expect(dataTransferSpy.effectAllowed).toBe("copy");
  });

  it("should set and get custom label", () => {
    fixture.componentRef.setInput("widget", { customSettings: {} });
    component.setCustomLabel("col1", "Custom Label");
    expect(component.widget()?.customSettings["columnLabels"]["col1"]).toBe(
      "Custom Label",
    );
    expect(changeSpy).toHaveBeenCalled();
    expect(component.getCustomLabel("col1")).toBe("Custom Label");
  });

  it("should get default column width when no custom width is set", () => {
    expect(component.getColumnWidth("driver.nickname")).toBe(0);
    expect(component.getColumnWidth("lapCount")).toBe(216);
    expect(component.getColumnWidth("physicalLapCount")).toBe(210);
  });

  it("should get and set custom column width in widget customSettings and globalSettings", () => {
    fixture.componentRef.setInput("widget", { customSettings: {} });
    component.setColumnWidth("col1", 350);
    expect(component.widget()?.customSettings["columnWidths"]["col1"]).toBe(
      350,
    );
    expect(component.globalSettings()?.columnWidths?.["col1"]).toBe(350);
    expect(changeSpy).toHaveBeenCalled();
    expect(component.getColumnWidth("col1")).toBe(350);
  });

  it("should handle practice mode column widths", () => {
    fixture.componentRef.setInput("isPracticeMode", true);
    fixture.componentRef.setInput("widget", { customSettings: {} });
    component.setColumnWidth("pcol1", 500);
    expect(component.globalSettings()?.practiceColumnWidths?.["pcol1"]).toBe(
      500,
    );
    expect(component.getColumnWidth("pcol1")).toBe(500);
  });

  it("should return default width of 170 for laneNumber in practice mode with horizontal layout", () => {
    fixture.componentRef.setInput("isPracticeMode", true);
    fixture.componentRef.setInput("settings", { isVertical: false });
    expect(component.getColumnWidth("laneNumber")).toBe(170);

    fixture.componentRef.setInput("settings", { isVertical: true });
    expect(component.getColumnWidth("laneNumber")).toBe(120);
  });

  it("should clean up column width on deleteColumn", () => {
    fixture.componentRef.setInput("widget", {
      customSettings: { columnWidths: { col1: 300 } },
    });
    const global = component.globalSettings();
    if (global) {
      global.columnWidths = { col1: 300 };
    }
    component.deleteColumn("col1");
    expect(global?.columnWidths?.["col1"]).toBeUndefined();
    expect(
      component.widget()?.customSettings["columnWidths"]["col1"],
    ).toBeUndefined();
    expect(changeSpy).toHaveBeenCalled();
  });

  it("should parse invalid or negative width values as 0", () => {
    fixture.componentRef.setInput("widget", { customSettings: {} });
    component.setColumnWidth("col1", "");
    expect(component.getColumnWidth("col1")).toBe(0);

    component.setColumnWidth("col1", -50);
    expect(component.getColumnWidth("col1")).toBe(0);

    component.setColumnWidth("col1", "abc");
    expect(component.getColumnWidth("col1")).toBe(0);
  });

  it("should use customUi columnsJson when provided", () => {
    const customUi = {
      entity_id: "custom_ui_1",
      name: "Custom UI 1",
      columnsJson: JSON.stringify(["colA", "ghostPacingPersonalAvg"]),
    } as any;
    fixture.componentRef.setInput("customUi", customUi);
    fixture.componentRef.setInput("availableColumns", [
      { key: "colA", label: "Col A" },
      { key: "ghostPacingPersonalAvg", label: "Pacing Personal Avg" },
      { key: "unusedCol", label: "Unused Col" },
    ]);
    fixture.detectChanges();

    expect(component.currentColumns).toEqual([
      "colA",
      "ghostPacingPersonalAvg",
    ]);
    expect(component.unusedColumns).toEqual([
      { key: "unusedCol", label: "Unused Col" },
    ]);

    // Test drop reordering with customUi
    const dropEvent: any = { previousIndex: 0, currentIndex: 1 };
    component.drop(dropEvent);
    expect(JSON.parse(customUi.columnsJson)).toEqual([
      "ghostPacingPersonalAvg",
      "colA",
    ]);
    expect(changeSpy).toHaveBeenCalled();

    // Test deleteColumn with customUi
    component.deleteColumn("colA");
    expect(JSON.parse(customUi.columnsJson)).toEqual([
      "ghostPacingPersonalAvg",
    ]);
    expect(component.unusedColumns.map((c) => c.key)).toContain("colA");
  });

  it("should handle sortByStandings and highlightRowOnLap defaults and updates", () => {
    expect(component.sortByStandings).toBeTrue();
    expect(component.highlightRowOnLap).toBeTrue();

    component.sortByStandings = false;
    expect(component.settings().sortByStandings).toBeFalse();
    expect(component.sortByStandings).toBeFalse();
    expect(changeSpy).toHaveBeenCalled();

    component.highlightRowOnLap = false;
    expect(component.settings().highlightRowOnLap).toBeFalse();
    expect(component.highlightRowOnLap).toBeFalse();
    expect(changeSpy).toHaveBeenCalled();

    expect(component.highlightLapStyle).toBe("none");
    component.highlightLapStyle = "shimmer";
    expect(component.settings().highlightLapStyle).toBe("shimmer");
    expect(component.highlightLapStyle).toBe("shimmer");
    expect(component.highlightRowOnLap).toBeTrue();
    expect(changeSpy).toHaveBeenCalled();

    // Re-enable via highlightRowOnLap = true defaults to shimmer
    component.highlightRowOnLap = false;
    expect(component.highlightLapStyle).toBe("none");
    component.highlightRowOnLap = true;
    expect(component.highlightLapStyle).toBe("shimmer");

    // Legacy settings without highlightLapStyle
    delete (component.settings() as any).highlightLapStyle;
    component.settings().highlightRowOnLap = true;
    expect(component.highlightLapStyle).toBe("classic");
    component.settings().highlightRowOnLap = false;
    expect(component.highlightLapStyle).toBe("none");
  });

  it("should toggle sortByStandings in template and update highlightLapStyle in template", () => {
    const sortCheckbox = fixture.nativeElement.querySelector(
      "#help-raceday-sort input[type='checkbox']",
    ) as HTMLInputElement;
    expect(sortCheckbox).toBeTruthy();
    sortCheckbox.click();
    fixture.detectChanges();
    expect(component.sortByStandings).toBeFalse();

    const highlightSelect = fixture.nativeElement.querySelector(
      "#help-raceday-highlight app-custom-select",
    );
    expect(highlightSelect).toBeTruthy();
    component.highlightLapStyle = "none";
    fixture.detectChanges();
    expect(component.highlightRowOnLap).toBeFalse();
  });

  it("should hide sortByStandings when isPracticeMode is true", () => {
    fixture.componentRef.setInput("isPracticeMode", true);
    fixture.detectChanges();

    const sortSection =
      fixture.nativeElement.querySelector("#help-raceday-sort");
    expect(sortSection).toBeNull();

    const highlightSection = fixture.nativeElement.querySelector(
      "#help-raceday-highlight",
    );
    expect(highlightSection).toBeTruthy();
  });

  describe("Column Grouping & Folder Treatment", () => {
    beforeEach(() => {
      fixture.componentRef.setInput("availableColumns", [
        { key: "driver.name", label: "RD_COL_NAME" },
        { key: "lapCount", label: "RD_COL_LAP" },
        { key: "lastLapTime", label: "RD_COL_LAP_TIME" },
        { key: "standardDeviation", label: "RD_COL_STD_DEV" },
        { key: "gap", label: "UI_EDITOR_COL_HEAT_GAP" },
        { key: "ghostPacing", label: "RD_COL_GHOST_PACING_LANE_RECORD" },
        { key: "participant.fuelLevel", label: "RD_COL_FUEL_LEVEL" },
        { key: "winProbability", label: "RD_COL_WIN_PROB" },
        { key: "qrCode", label: "RD_COL_LANE_QR" },
      ]);
      // current columns have col1, col2, so all above availableColumns are unused
      fixture.detectChanges();
    });

    it("should return column groups with count badges for unused columns", () => {
      const groups = component.getColumnGroups();
      expect(groups.length).toBe(2);
      expect(groups.map((g) => g.id)).toEqual(["heat-data", "overall-data"]);
      expect(groups[0].totalCount).toBe(8);
      expect(groups[0].subgroups.length).toBe(8);
      expect(groups[1].totalCount).toBe(3);
      expect(groups[1].subgroups.length).toBe(3);

      const heatAnalysis = groups[0].subgroups.find(
        (sg) => sg.id === "heat-data-sg-analysis",
      );
      expect(heatAnalysis?.columns[0].key).toBe("standardDeviation");

      const overallPredictions = groups[1].subgroups.find(
        (sg) => sg.id === "overall-data-sg-predictions",
      );
      expect(overallPredictions?.columns[0].key).toBe("winProbability");
    });

    it("should toggle column group expansion", () => {
      expect(
        component.columnGroupExpandedStates.get("heat-data"),
      ).toBeUndefined();
      component.toggleColumnGroup("heat-data");
      expect(component.columnGroupExpandedStates.get("heat-data")).toBeFalse();

      component.toggleColumnGroup("heat-data");
      expect(component.columnGroupExpandedStates.get("heat-data")).toBeTrue();

      expect(
        component.columnGroupExpandedStates.get("heat-data-sg-analysis"),
      ).toBeUndefined();
      component.toggleColumnGroup("heat-data-sg-analysis");
      expect(
        component.columnGroupExpandedStates.get("heat-data-sg-analysis"),
      ).toBeTrue();
    });

    it("should save collapsed state to settings.collapsedColumnGroups and emit change on toggle", () => {
      component.toggleColumnGroup("heat-data");
      expect(
        component.settings().collapsedColumnGroups["heat-data"],
      ).toBeTrue();
      expect(changeSpy).toHaveBeenCalled();

      component.toggleColumnGroup("heat-data");
      expect(
        component.settings().collapsedColumnGroups["heat-data"],
      ).toBeFalse();
    });

    it("should load collapsed state from settings.collapsedColumnGroups object on initialization", () => {
      const customFixture = TestBed.createComponent(LaneViewInspectorComponent);
      const customComp = customFixture.componentInstance;
      customFixture.componentRef.setInput("settings", {
        collapsedColumnGroups: {
          "heat-data": true,
          "heat-data-sg-telemetry": false,
        },
      });
      customFixture.componentRef.setInput("globalSettings", {});
      customFixture.componentRef.setInput("availableColumns", [
        { key: "participant.fuelLevel", label: "Fuel" },
      ]);
      customFixture.detectChanges();

      expect(customComp.columnGroupExpandedStates.get("heat-data")).toBeFalse();
      expect(
        customComp.columnGroupExpandedStates.get("heat-data-sg-telemetry"),
      ).toBeTrue();

      const groups = customComp.getColumnGroups();
      const heatGroup = groups.find((g) => g.id === "heat-data");
      expect(heatGroup?.expanded).toBeFalse();
      const telemetrySg = heatGroup?.subgroups.find(
        (sg) => sg.id === "heat-data-sg-telemetry",
      );
      expect(telemetrySg?.expanded).toBeTrue();
    });

    it("should load collapsed state from settings.collapsedColumnGroups array on initialization", () => {
      const customFixture = TestBed.createComponent(LaneViewInspectorComponent);
      const customComp = customFixture.componentInstance;
      customFixture.componentRef.setInput("settings", {
        collapsedColumnGroups: ["heat-data", "heat-data-sg-gaps"],
      });
      customFixture.componentRef.setInput("globalSettings", {});
      customFixture.componentRef.setInput("availableColumns", [
        { key: "gap", label: "Gap" },
      ]);
      customFixture.detectChanges();

      expect(customComp.columnGroupExpandedStates.get("heat-data")).toBeFalse();
      expect(
        customComp.columnGroupExpandedStates.get("heat-data-sg-gaps"),
      ).toBeFalse();

      // Toggle one that was in array to expand it
      customComp.toggleColumnGroup("heat-data");
      expect(customComp.settings().collapsedColumnGroups).not.toContain(
        "heat-data",
      );
      expect(customComp.settings().collapsedColumnGroups).toContain(
        "heat-data-sg-gaps",
      );
    });

    it("should filter groups and columns by search term", () => {
      component.columnSearchTerm = "pacing";
      fixture.detectChanges();

      const groups = component.getColumnGroups();
      expect(groups.length).toBe(1);
      expect(groups[0].id).toBe("heat-data");
      expect(groups[0].subgroups.length).toBe(1);
      expect(groups[0].subgroups[0].id).toBe("heat-data-sg-pacing");
      expect(groups[0].subgroups[0].columns[0].key).toBe("ghostPacing");
      expect(groups[0].expanded).toBeTrue();
      expect(groups[0].subgroups[0].expanded).toBeTrue();
    });

    it("should clear column search", () => {
      component.columnSearchTerm = "test";
      component.clearColumnSearch();
      expect(component.columnSearchTerm).toBe("");
    });

    it("should render folder headers and toggle expansion in DOM", () => {
      const headers = fixture.nativeElement.querySelectorAll(
        ".toolbox-group-header",
      );
      expect(headers.length).toBe(2);

      const firstHeader = headers[0] as HTMLElement;
      expect(firstHeader.classList.contains("expanded")).toBeTrue();
      const folderIcon = firstHeader.querySelector(".toolbox-folder-icon");
      expect(folderIcon?.textContent?.trim()).toBe("folder_open");

      // Click top-level header to collapse
      firstHeader.click();
      fixture.detectChanges();

      expect(firstHeader.classList.contains("expanded")).toBeFalse();
      expect(folderIcon?.textContent?.trim()).toBe("folder");

      // Click again to expand
      firstHeader.click();
      fixture.detectChanges();
      expect(firstHeader.classList.contains("expanded")).toBeTrue();

      // Subgroup headers inside the expanded top-level group
      const subHeaders = fixture.nativeElement.querySelectorAll(
        ".toolbox-subgroup-header",
      );
      expect(subHeaders.length).toBeGreaterThan(0);
      const firstSubHeader = subHeaders[0] as HTMLElement;
      expect(firstSubHeader.classList.contains("expanded")).toBeFalse();
      const subFolderIcon = firstSubHeader.querySelector(
        ".toolbox-folder-icon",
      );
      expect(subFolderIcon?.textContent?.trim()).toBe("folder");

      // Click subfolder header to expand
      firstSubHeader.click();
      fixture.detectChanges();

      expect(firstSubHeader.classList.contains("expanded")).toBeTrue();
      expect(subFolderIcon?.textContent?.trim()).toBe("folder_open");
    });

    it("should display no matches message when search yields no columns", () => {
      component.columnSearchTerm = "nonexistent_term_xyz";
      fixture.detectChanges();

      const emptyMsg = fixture.nativeElement.querySelector(".toolbox-subtitle");
      expect(emptyMsg).toBeTruthy();
      const headers = fixture.nativeElement.querySelectorAll(
        ".toolbox-group-header",
      );
      expect(headers.length).toBe(0);
    });
  });

  describe("Manage Columns Row Layout", () => {
    it("should render each column item with header input, width wrapper, and delete button on the same row", () => {
      const items = fixture.nativeElement.querySelectorAll(
        ".inspector-column-item",
      );
      expect(items.length).toBe(2);

      const firstItem = items[0] as HTMLElement;
      const colRow = firstItem.querySelector(".col-row");
      expect(colRow).toBeTruthy();

      const headerInput = colRow?.querySelector(
        ".col-header-input",
      ) as HTMLInputElement;
      expect(headerInput).toBeTruthy();

      const widthWrapper = colRow?.querySelector(".col-width-wrapper");
      expect(widthWrapper).toBeTruthy();

      const widthInput = widthWrapper?.querySelector(
        ".col-width-input",
      ) as HTMLInputElement;
      expect(widthInput).toBeTruthy();

      const deleteBtn = colRow?.querySelector(
        ".delete-btn",
      ) as HTMLButtonElement;
      expect(deleteBtn).toBeTruthy();
    });

    it("should invoke deleteColumn when clicking the row delete button", () => {
      spyOn(component, "deleteColumn").and.callThrough();
      const firstDeleteBtn = fixture.nativeElement.querySelector(
        ".inspector-column-item .delete-btn",
      ) as HTMLElement;
      expect(firstDeleteBtn).toBeTruthy();

      firstDeleteBtn.click();
      expect(component.deleteColumn).toHaveBeenCalledWith("col1");
    });

    it("should update column width when typing in the width input", () => {
      spyOn(component, "setColumnWidth").and.callThrough();
      const firstWidthInput = fixture.nativeElement.querySelector(
        ".inspector-column-item .col-width-input",
      ) as HTMLInputElement;
      expect(firstWidthInput).toBeTruthy();

      firstWidthInput.value = "1250";
      firstWidthInput.dispatchEvent(new Event("input"));
      fixture.detectChanges();

      expect(component.setColumnWidth).toHaveBeenCalledWith("col1", 1250);
    });

    it("should render drag handle to the left of the header input without overlapping", () => {
      const firstItem = fixture.nativeElement.querySelector(
        ".inspector-column-item",
      ) as HTMLElement;
      const dragHandle = firstItem.querySelector(
        ".col-drag-handle",
      ) as HTMLElement;
      const colInfo = firstItem.querySelector(".col-info") as HTMLElement;
      expect(dragHandle).toBeTruthy();
      expect(colInfo).toBeTruthy();

      // drag handle precedes col-info in DOM and acts as sibling in flex layout
      expect(dragHandle.nextElementSibling).toBe(colInfo);
    });
  });

  describe("Column Decimals Management", () => {
    it("should correctly identify lap and time columns", () => {
      expect(component.isTimeColumn("lastLapTime")).toBeTrue();
      expect(component.isTimeColumn("bestLapTime")).toBeTrue();
      expect(component.isTimeColumn("lapCount")).toBeFalse();
      expect(component.isTimeColumn("driver.name")).toBeFalse();

      expect(component.isLapColumn("lapCount")).toBeTrue();
      expect(component.isLapColumn("overallLapCount")).toBeTrue();
      expect(component.isLapColumn("totalLaps")).toBeTrue();
      expect(component.isLapColumn("heatTotalLaps")).toBeTrue();
      expect(component.isLapColumn("raceTotalLaps")).toBeTrue();
      expect(component.isLapColumn("overallTotalLaps")).toBeTrue();
      expect(component.isLapColumn("lastLapTime")).toBeFalse();
      expect(component.isLapColumn("driver.name")).toBeFalse();

      expect(component.isLapOrTimeColumn("lastLapTime")).toBeTrue();
      expect(component.isLapOrTimeColumn("lapCount")).toBeTrue();
      expect(component.isLapOrTimeColumn("driver.name")).toBeFalse();
    });

    it("should resolve primary property from customUi columnLayoutsJson if present", () => {
      fixture.componentRef.setInput("customUi", {
        columnLayoutsJson: JSON.stringify({
          col1: { "center-center": "lastLapTime" },
        }),
      } as any);

      expect(component.isTimeColumn("col1")).toBeTrue();
      expect(component.isLapOrTimeColumn("col1")).toBeTrue();
    });

    it("should default getColumnDecimalPlaces to timeDecimalPlaces or lapDecimalPlaces when unset", () => {
      component.settings().timeDecimalPlaces = 3;
      component.settings().lapDecimalPlaces = 2;

      expect(component.getColumnDecimalPlaces("lastLapTime")).toBe(3);
      expect(component.getColumnDecimalPlaces("lapCount")).toBe(2);
    });

    it("should return column-specific decimal places when configured within [0, 3]", () => {
      component.settings().columnDecimals = {
        lastLapTime: 1,
        bestLapTime: 3,
        lapCount: 0,
      };

      expect(component.getColumnDecimalPlaces("lastLapTime")).toBe(1);
      expect(component.getColumnDecimalPlaces("bestLapTime")).toBe(3);
      expect(component.getColumnDecimalPlaces("lapCount")).toBe(0);
    });

    it("should allow setting decimal places individually on different columns within [0, 3] and emit change", () => {
      fixture.componentRef.setInput("widget", {
        id: "widget-lane-view",
        widgetType: "lane-view",
        customSettings: {},
      } as any);

      component.setColumnDecimalPlaces("lastLapTime", 1);
      component.setColumnDecimalPlaces("bestLapTime", 3);

      expect(component.getColumnDecimalPlaces("lastLapTime")).toBe(1);
      expect(component.getColumnDecimalPlaces("bestLapTime")).toBe(3);
      expect(
        component.widget().customSettings["columnDecimals"]["lastLapTime"],
      ).toBe(1);
      expect(
        component.widget().customSettings["columnDecimals"]["bestLapTime"],
      ).toBe(3);
      expect(changeSpy).toHaveBeenCalled();
    });

    it("should clean up columnDecimals when deleteColumn is called", () => {
      fixture.componentRef.setInput("widget", {
        id: "widget-lane-view",
        widgetType: "lane-view",
        customSettings: {
          columnDecimals: {
            lastLapTime: 1,
            bestLapTime: 3,
          },
        },
      } as any);
      component.settings().columnDecimals = {
        lastLapTime: 1,
        bestLapTime: 3,
      };

      component.deleteColumn("lastLapTime");

      expect(
        component.widget().customSettings["columnDecimals"]["lastLapTime"],
      ).toBeUndefined();
      expect(
        component.widget().customSettings["columnDecimals"]["bestLapTime"],
      ).toBe(3);
      expect(
        component.settings().columnDecimals["lastLapTime"],
      ).toBeUndefined();
      expect(component.settings().columnDecimals["bestLapTime"]).toBe(3);
      expect(changeSpy).toHaveBeenCalled();
    });

    it("should render col-decimals-wrapper with [0, 3] options for time and lap columns but not other columns", () => {
      fixture.componentRef.setInput("globalSettings", {
        racedayColumns: ["driver.name", "lastLapTime", "lapCount"],
      });
      fixture.detectChanges();

      const items = fixture.nativeElement.querySelectorAll(
        ".inspector-column-item",
      );
      expect(items.length).toBe(3);

      const nameDecimals = items[0].querySelector(".col-decimals-wrapper");
      expect(nameDecimals).toBeNull();

      const timeDecimals = items[1].querySelector(".col-decimals-wrapper");
      expect(timeDecimals).toBeTruthy();

      const lapDecimals = items[2].querySelector(".col-decimals-wrapper");
      expect(lapDecimals).toBeTruthy();

      // Range is strictly [0, 3] for both
      const timeOptions = items[1].querySelectorAll("app-custom-option");
      const timeValues = Array.from(timeOptions).map((o: any) =>
        o.textContent?.trim(),
      );
      expect(timeValues).toEqual(["0", "1", "2", "3"]);

      const lapOptions = items[2].querySelectorAll("app-custom-option");
      const lapValues = Array.from(lapOptions).map((o: any) =>
        o.textContent?.trim(),
      );
      expect(lapValues).toEqual(["0", "1", "2", "3"]);
    });

    it("should not render onlyShowDecimalsWhenNotRacing checkbox for lap columns", () => {
      fixture.componentRef.setInput("globalSettings", {
        racedayColumns: ["driver.name", "lastLapTime", "lapCount"],
      });
      fixture.detectChanges();

      const items = fixture.nativeElement.querySelectorAll(
        ".inspector-column-item",
      );
      expect(items.length).toBe(3);

      const lapToggle = items[2].querySelector(".col-segments-toggle-row");
      expect(lapToggle).toBeNull();
    });
  });

  describe("Total Time Column Timer Options", () => {
    it("should correctly identify total time columns", () => {
      expect(component.isTotalTimeColumn("totalTime")).toBeTrue();
      expect(component.isTotalTimeColumn("overallTotalTime")).toBeTrue();
      expect(component.isTotalTimeColumn("lapCount")).toBeFalse();
      expect(component.isTotalTimeColumn("lastLapTime")).toBeFalse();
    });

    it("should toggle column time options expansion state", () => {
      expect(component.isColumnTimeOptionsExpanded("totalTime")).toBeFalse();
      component.toggleColumnTimeOptions("totalTime");
      expect(component.isColumnTimeOptionsExpanded("totalTime")).toBeTrue();
      component.toggleColumnTimeOptions("totalTime");
      expect(component.isColumnTimeOptionsExpanded("totalTime")).toBeFalse();
    });

    it("should get and set column time display format", () => {
      expect(component.getColumnTimeDisplayFormat("totalTime")).toBe("dynamic");
      component.setColumnTimeDisplayFormat("totalTime", "mm_ss");
      expect(component.getColumnTimeDisplayFormat("totalTime")).toBe("mm_ss");
      expect(changeSpy).toHaveBeenCalled();
    });

    it("should get and set column subsecond mode, threshold, and decimals", () => {
      expect(component.getColumnTimeSubsecondMode("totalTime")).toBe("never");
      component.setColumnTimeSubsecondMode("totalTime", "always");
      expect(component.getColumnTimeSubsecondMode("totalTime")).toBe("always");

      expect(component.getColumnTimeSubsecondThreshold("totalTime")).toBe(10);
      component.setColumnTimeSubsecondThreshold("totalTime", 15);
      expect(component.getColumnTimeSubsecondThreshold("totalTime")).toBe(15);

      expect(component.getColumnTimeSubsecondDecimals("totalTime")).toBe(2);
      component.setColumnTimeSubsecondDecimals("totalTime", 3);
      expect(component.getColumnTimeSubsecondDecimals("totalTime")).toBe(3);

      expect(changeSpy).toHaveBeenCalled();
    });

    it("should compute correct column preview values", () => {
      component.setColumnTimeDisplayFormat("totalTime", "dynamic");
      component.setColumnTimeSubsecondMode("totalTime", "threshold");
      component.setColumnTimeSubsecondThreshold("totalTime", 10);
      component.setColumnTimeSubsecondDecimals("totalTime", 2);

      expect(component.getColumnPreview("totalTime", 3665)).toBe("1:01:05");
      expect(component.getColumnPreview("totalTime", 75)).toBe("1:15");
      expect(component.getColumnPreview("totalTime", 45)).toBe("45");
      expect(component.getColumnPreview("totalTime", 8.45)).toBe("8.45");
    });

    it("should clean up column time options on deleteColumn", () => {
      fixture.componentRef.setInput("widget", {
        customSettings: {
          columnTimeDisplayFormat: { totalTime: "mm_ss" },
          columnTimeSubsecondMode: { totalTime: "always" },
          columnTimeSubsecondThreshold: { totalTime: 12 },
          columnTimeSubsecondDecimals: { totalTime: 3 },
        },
      } as any);
      component.settings().columnTimeDisplayFormat = { totalTime: "mm_ss" };
      component.settings().columnTimeSubsecondMode = { totalTime: "always" };
      component.settings().columnTimeSubsecondThreshold = { totalTime: 12 };
      component.settings().columnTimeSubsecondDecimals = { totalTime: 3 };
      component.toggleColumnTimeOptions("totalTime");
      expect(component.isColumnTimeOptionsExpanded("totalTime")).toBeTrue();

      component.deleteColumn("totalTime");

      expect(component.isColumnTimeOptionsExpanded("totalTime")).toBeFalse();
      expect(
        component.settings().columnTimeDisplayFormat["totalTime"],
      ).toBeUndefined();
      expect(
        component.settings().columnTimeSubsecondMode["totalTime"],
      ).toBeUndefined();
      expect(
        component.settings().columnTimeSubsecondThreshold["totalTime"],
      ).toBeUndefined();
      expect(
        component.settings().columnTimeSubsecondDecimals["totalTime"],
      ).toBeUndefined();
      expect(
        component.widget().customSettings["columnTimeDisplayFormat"][
          "totalTime"
        ],
      ).toBeUndefined();
    });

    it("should render more_time button and toggle format panel in template", () => {
      fixture.componentRef.setInput("globalSettings", {
        racedayColumns: ["totalTime"],
        practiceRacedayColumns: [],
        columnVisibility: {},
        practiceColumnVisibility: {},
      });
      fixture.detectChanges();

      const toggleBtn = fixture.nativeElement.querySelector(
        ".col-format-toggle-btn",
      );
      expect(toggleBtn).toBeTruthy();

      // Initially closed
      let panel = fixture.nativeElement.querySelector(".col-time-format-panel");
      expect(panel).toBeNull();

      // Click to open
      toggleBtn.click();
      fixture.detectChanges();

      panel = fixture.nativeElement.querySelector(".col-time-format-panel");
      expect(panel).toBeTruthy();
      const previewGrid = panel.querySelector(".timer-preview-grid");
      expect(previewGrid).toBeTruthy();
    });

    it("should toggle and persist lastLapTimeIndicator comparison options", () => {
      fixture.componentRef.setInput("globalSettings", {
        racedayColumns: ["lastLapTimeIndicator"],
        practiceRacedayColumns: [],
        columnVisibility: {},
        practiceColumnVisibility: {},
      });
      fixture.detectChanges();

      expect(
        component.isLastLapIndicatorColumn("lastLapTimeIndicator"),
      ).toBeTrue();

      const toggleBtn = fixture.nativeElement.querySelector(
        ".col-format-toggle-btn",
      );
      expect(toggleBtn).toBeTruthy();
      toggleBtn.click();
      fixture.detectChanges();

      expect(
        component.isColumnLastLapOptionsExpanded("lastLapTimeIndicator"),
      ).toBeTrue();

      component.setColumnLastLapComparison(
        "lastLapTimeIndicator",
        "previous_lap",
      );
      component.setColumnLastLapCustomTime("lastLapTimeIndicator", 4.5);
      component.setColumnLastLapArrowDirection(
        "lastLapTimeIndicator",
        "down_better",
      );

      expect(component.getColumnLastLapComparison("lastLapTimeIndicator")).toBe(
        "previous_lap",
      );
      expect(component.getColumnLastLapCustomTime("lastLapTimeIndicator")).toBe(
        4.5,
      );
      expect(
        component.getColumnLastLapArrowDirection("lastLapTimeIndicator"),
      ).toBe("down_better");

      component.deleteColumn("lastLapTimeIndicator");
      expect(
        component.settings().columnLastLapComparison["lastLapTimeIndicator"],
      ).toBeUndefined();
    });
  });
});
