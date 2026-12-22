import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { NO_ERRORS_SCHEMA } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import { HeatListComponent } from "./heat-list.component";
import { HeatListHarness } from "./testing/heat-list.harness";

describe("HeatListComponent", () => {
  let component: HeatListComponent;
  let fixture: ComponentFixture<HeatListComponent>;
  let harness: HeatListHarness;
  let mockTranslationService: jasmine.SpyObj<TranslationService>;

  beforeEach(async () => {
    mockTranslationService = jasmine.createSpyObj("TranslationService", [
      "translate",
    ]);
    mockTranslationService.translate.and.callFake((key: string) => key);

    await TestBed.configureTestingModule({
      imports: [HeatListComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(HeatListComponent);
    component = fixture.componentInstance;
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      HeatListHarness,
    );
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should not display heat list when heats array is empty", async () => {
    fixture.componentRef.setInput("heats", []);
    fixture.detectChanges();

    // We expect an error if it doesn't exist, wait no, getHeatCount() returns 0.
    // Let's assert heat count is 0
    expect(await harness.getHeatCount()).toBe(0);
  });

  it("should display heats when heats array has data", async () => {
    fixture.componentRef.setInput("heats", [
      {
        heatNumber: 1,
        lanes: [
          {
            laneNumber: 1,
            driverNumber: 5,
            backgroundColor: "#FF0000",
            foregroundColor: "#FFFFFF",
          },
          {
            laneNumber: 2,
            driverNumber: 3,
            backgroundColor: "#00FF00",
            foregroundColor: "#000000",
          },
        ],
      },
    ]);
    fixture.detectChanges();
    expect(await harness.getHeatCount()).toBe(1);
    expect(await harness.getHeatNumberLabel(0)).toContain(
      "RM_LABEL_HEAT_NUMBER",
    );
  });

  it("should render correct number of heat items", async () => {
    fixture.componentRef.setInput("heats", [
      { heatNumber: 1, lanes: [] },
      { heatNumber: 2, lanes: [] },
      { heatNumber: 3, lanes: [] },
    ]);
    fixture.detectChanges();
    const count = await harness.getHeatCount();
    expect(count).toBe(3);
  });

  it("should apply lane colors correctly", async () => {
    fixture.componentRef.setInput("heats", [
      {
        heatNumber: 1,
        lanes: [
          {
            laneNumber: 1,
            driverNumber: 5,
            backgroundColor: "rgb(255, 0, 0)",
            foregroundColor: "rgb(255, 255, 255)",
          },
        ],
      },
    ]);
    fixture.detectChanges();
    const lanes = await harness.getLanesForHeat(0);
    expect(lanes.length).toBe(1);
    expect(lanes[0].bgColor).toBe("rgb(255, 0, 0)");
    expect(lanes[0].fgColor).toBe("rgb(255, 255, 255)");
  });

  it("should show header when showHeader is true", async () => {
    fixture.componentRef.setInput("heats", [{ heatNumber: 1, lanes: [] }]);
    fixture.componentRef.setInput("showHeader", true);
    fixture.detectChanges();
    expect(await harness.hasHeader()).toBeTrue();
  });

  it("should hide header when showHeader is false", async () => {
    fixture.componentRef.setInput("heats", [{ heatNumber: 1, lanes: [] }]);
    fixture.componentRef.setInput("showHeader", false);
    fixture.detectChanges();
    expect(await harness.hasHeader()).toBeFalse();
  });

  it("should display correct Step-Up placeholder with 1-based index", () => {
    mockTranslationService.translate.and.callFake(
      (key: string, params?: any) => {
        if (key === "RD_STEP_UP_N") {
          return `Step-Up ${params?.n}`;
        }
        return key;
      },
    );

    fixture.componentRef.setInput("heats", [
      {
        heatNumber: 1,
        lanes: [
          { laneNumber: 1, isStepUp: true, stepUpIndex: 1 },
          { laneNumber: 2, isStepUp: true, stepUpIndex: 2 },
        ],
      },
    ]);
    fixture.detectChanges();

    const laneTexts = fixture.debugElement
      .queryAll(By.css(".driver-number"))
      .map((el) => el.nativeElement.textContent.trim());

    expect(laneTexts[0]).toBe("Step-Up 1");
    expect(laneTexts[1]).toBe("Step-Up 2");
  });

  describe("Solo Rotation", () => {
    beforeEach(() => {
      fixture.componentRef.setInput("canDragLanes", true);
      fixture.componentRef.setInput("heats", [
        {
          heatNumber: 1,
          lanes: [
            { laneNumber: 1, driverNumber: 1 },
            { laneNumber: 2, driverNumber: null },
            { laneNumber: 3, driverNumber: null },
            { laneNumber: 4, driverNumber: null },
          ],
        },
      ]);
      fixture.detectChanges();
    });

    it("should emit laneSelected when an empty lane is clicked", fakeAsync(() => {
      spyOn(component.laneSelected, "emit");
      const laneItems = fixture.debugElement.queryAll(By.css(".lane-item"));
      laneItems[2].nativeElement.click(); // Click Lane 3
      tick();
      expect(component.laneSelected.emit).toHaveBeenCalledWith(2);
    }));

    it("should not emit laneSelected when the occupied lane is clicked", fakeAsync(() => {
      spyOn(component.laneSelected, "emit");
      const laneItems = fixture.debugElement.queryAll(By.css(".lane-item"));
      laneItems[0].nativeElement.click(); // Click Lane 1 (occupied)
      tick();
      expect(component.laneSelected.emit).not.toHaveBeenCalled();
    }));

    it("should not emit laneSelected when clicking if canDragLanes is false", fakeAsync(() => {
      fixture.componentRef.setInput("canDragLanes", false);
      fixture.detectChanges();
      spyOn(component.laneSelected, "emit");
      const laneItems = fixture.debugElement.queryAll(By.css(".lane-item"));
      laneItems[2].nativeElement.click();
      tick();
      expect(component.laneSelected.emit).not.toHaveBeenCalled();
    }));

    it("should display custom group name when showGroups is true and groupNames input is set", async () => {
      fixture.componentRef.setInput("showGroups", true);
      fixture.componentRef.setInput("groupNames", ["Group A", "Super Group"]);
      fixture.componentRef.setInput("heats", [
        { heatNumber: 1, group: 1, lanes: [] },
      ]);
      fixture.detectChanges();

      const labelText = await harness.getHeatNumberLabel(0);
      expect(labelText).toContain("Super Group");
    });
  });

  describe("table layout", () => {
    const lane = (n: number, driver: number, color: string) => ({
      laneNumber: n,
      driverNumber: driver,
      backgroundColor: color,
      foregroundColor: "#fff",
    });
    const heats = (lanes: number) => [
      {
        heatNumber: 1,
        group: 0,
        step: 1,
        lanes: Array.from({ length: lanes }, (_, i) =>
          lane(i + 1, i + 1, "#f00"),
        ),
      },
      {
        heatNumber: 2,
        group: 1,
        step: 1,
        lanes: Array.from({ length: lanes }, (_, i) =>
          lane(i + 1, i === 0 ? 0 : i + 2, "#00f"),
        ),
      },
    ];
    const q = (sel: string) =>
      Array.from(fixture.nativeElement.querySelectorAll(sel)) as HTMLElement[];

    beforeEach(() => {
      localStorage.removeItem("rc_race_editor_sit_outs_state");
      localStorage.removeItem("rc_show_group_heat_dividers");
      localStorage.removeItem("rc_show_step_heat_dividers");
      localStorage.removeItem("rc_show_heat_dividers");
      mockTranslationService.translate.and.callFake(
        (key: string, params?: any) => {
          if (key === "DR_LABEL_LANE") return `Lane ${params?.lane}`;
          if (key === "RE_ROT_DRIVER_N") return `Driver ${params?.n}`;
          if (key === "RD_EMPTY_LANE") return "Empty Lane";
          if (key === "DR_LABEL_GROUP") return `Group ${params?.group}`;
          if (key === "RD_FILTER_GROUP_N") return `Group ${params?.n}`;
          if (key === "RD_FILTER_STEP_N") return `Step ${params?.n}`;
          if (key === "RD_STEP_LADDER_STEP") return `Step ${params?.step}`;
          if (key === "RD_STEP_UP_N") return `Step-Up ${params?.n}`;
          if (key === "RD_HEAT") return "Heat";
          if (key === "RE_ROT_LANE_SHORT") return `L${params?.lane}`;
          if (key === "RE_ROT_LONGEST_WAIT")
            return `Longest wait: ${params?.count} heats`;
          if (key === "RE_ROT_SITS_OUT") return "Sits out";
          if (key === "RE_ROT_BALANCE_BAD")
            return `${params?.count} driver(s) not even across the lanes`;
          return key;
        },
      );
      fixture = TestBed.createComponent(HeatListComponent);
      component = fixture.componentInstance;
      fixture.componentRef.setInput("layout", "table");
    });

    it("renders a row per heat, colored lane headers, and fake Driver X nicknames", () => {
      fixture.componentRef.setInput("heats", heats(4));
      fixture.componentRef.setInput("driverCount", 5);
      fixture.detectChanges();

      expect(q(".gh-lane").map((e) => e.textContent!.trim())).toEqual([
        "Lane 1",
        "Lane 2",
        "Lane 3",
        "Lane 4",
      ]);
      expect(q(".heat-title-text").map((e) => e.textContent!.trim())).toEqual([
        "Heat 1",
        "Heat 2",
      ]);
      const cells = q(".grid-cell");
      expect(cells[0].textContent!.trim()).toBe("Driver 1");
      expect(cells[1].textContent!.trim()).toBe("Driver 2");
      expect(cells[4].classList).toContain("empty");
      expect(cells[4].textContent!.trim()).toBe("Empty Lane");
    });

    it("keeps Lane N headers and Driver N labels with more than 4 lanes", () => {
      fixture.componentRef.setInput("heats", heats(6));
      fixture.detectChanges();

      expect(q(".gh-lane").map((e) => e.textContent!.trim())).toEqual([
        "Lane 1",
        "Lane 2",
        "Lane 3",
        "Lane 4",
        "Lane 5",
        "Lane 6",
      ]);
      expect(q(".grid-cell")[0].textContent!.trim()).toBe("Driver 1");
      expect(q(".grid-cell")[5].textContent!.trim()).toBe("Driver 6");
    });

    it("supports group filters and toggling group markers (dividers)", () => {
      fixture.componentRef.setInput("heats", heats(4));
      fixture.componentRef.setInput("showGroups", true);
      fixture.componentRef.setInput("maxGroups", 2);
      fixture.componentRef.setInput("groupNames", ["Finals", ""]);
      fixture.detectChanges();

      // Group filter tabs show All Groups, Finals, Group 2
      const filterTabs = q(
        "app-heats-filter-bar .group-filter-section .filter-tab",
      );
      expect(filterTabs.length).toBe(3);
      expect(filterTabs[1].textContent).toContain("Finals");
      expect(filterTabs[2].textContent).toContain("Group 2");

      // Group divider appears between Heat 1 (group 0) and Heat 2 (group 1)
      expect(q("app-heats-grid-divider").length).toBe(1);
      expect(
        q(
          "app-heats-grid-divider .group-chip .chip-text",
        )[0].textContent!.trim(),
      ).toBe("Group 2");

      // Hide group dividers button hides the divider
      const dividerToggle = q(
        ".btn-toggle-group-dividers",
      )[0] as HTMLButtonElement;
      expect(dividerToggle).toBeTruthy();
      dividerToggle.click();
      fixture.detectChanges();
      expect(q("app-heats-grid-divider").length).toBe(0);

      // Show group dividers back on
      dividerToggle.click();
      fixture.detectChanges();
      expect(q("app-heats-grid-divider").length).toBe(1);

      // Filter to Group 1 (Finals)
      (filterTabs[1] as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(q(".heat-card").length).toBe(1);
      expect(q(".heat-title-text")[0].textContent!.trim()).toBe("Heat 1");

      // Clear filter restores both heats
      (q(".btn-clear-filters")[0] as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(q(".heat-card").length).toBe(2);
    });

    it("supports sit-out expanders per heat and globally", () => {
      fixture.componentRef.setInput("heats", heats(4));
      fixture.componentRef.setInput("driverCount", 6);
      fixture.detectChanges();

      // Sit-out rows appear for both heats (default collapsed)
      const sitOutRows = q(".sits-out-row");
      expect(sitOutRows.length).toBe(2);
      expect(q(".sits-out-row.is-collapsed").length).toBe(2);
      expect(q(".sits-out").length).toBe(0);
      expect(q(".sits-out-label")[0].textContent!.trim()).toBe("Sits out (2)");

      // Expand first heat individually
      (q(".sits-out-toggle")[0] as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(q(".sits-out").length).toBe(1);
      expect(
        Array.from(q(".sits-out-chip")).map((el) => el.textContent!.trim()),
      ).toEqual(["Driver 5", "Driver 6"]);

      // Global expand/collapse button: since heat 0 is expanded, first click collapses all, second expands all
      const toggleAllBtn = q("#toggle-all-sitouts-btn")[0] as HTMLButtonElement;
      expect(toggleAllBtn).toBeTruthy();
      toggleAllBtn.click();
      fixture.detectChanges();
      expect(q(".sits-out").length).toBe(0);

      // Clicking again expands all
      toggleAllBtn.click();
      fixture.detectChanges();
      expect(q(".sits-out").length).toBe(2);

      // Clicking again collapses all
      toggleAllBtn.click();
      fixture.detectChanges();
      expect(q(".sits-out").length).toBe(0);
    });

    it("renders lane balance and rest between heats views and highlights drivers on click", () => {
      fixture.componentRef.setInput("heats", [
        {
          heatNumber: 1,
          group: 0,
          lanes: [lane(1, 1, "#f00"), lane(2, 2, "#0f0")],
        },
        {
          heatNumber: 2,
          group: 0,
          lanes: [lane(1, 2, "#f00"), lane(2, 1, "#0f0")],
        },
        {
          heatNumber: 3,
          group: 0,
          lanes: [lane(1, 3, "#f00"), lane(2, 0, "#0f0")],
        },
      ]);
      fixture.componentRef.setInput("driverCount", 3);
      fixture.detectChanges();

      const balancePanel = fixture.nativeElement.querySelector(
        "#heat-preview-lane-balance",
      ) as HTMLElement;
      expect(balancePanel).toBeTruthy();
      expect(balancePanel.textContent).toContain(
        "1 driver(s) not even across the lanes",
      );
      expect(balancePanel.querySelectorAll(".mx-head").length).toBe(2);
      expect(
        Array.from(balancePanel.querySelectorAll(".mx-driver")).map((e) =>
          (e as HTMLElement).textContent!.trim(),
        ),
      ).toEqual(["Driver 1", "Driver 2", "Driver 3"]);

      const restPanel = fixture.nativeElement.querySelector(
        "#heat-preview-rest",
      ) as HTMLElement;
      expect(restPanel).toBeTruthy();
      const restStrips = restPanel.querySelectorAll(".rest-strip");
      expect(restStrips.length).toBe(3);
      expect(restStrips[0].querySelectorAll("i.on").length).toBe(2);
      expect(restStrips[2].querySelectorAll("i.on").length).toBe(1);

      // Clicking a driver in lane balance highlights that driver across grid and panels
      (balancePanel.querySelector(".mx-driver") as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(component.highlight.isDriverHighlighted(1)).toBeTrue();
      expect(q(".grid-cell.hl").length).toBe(2);
      expect(q(".heat-card.heat-dimmed").length).toBe(1);
    });

    it("supports step-up labels, step filters, and step boundary cutlines", () => {
      fixture.componentRef.setInput("stepUp", 1);
      fixture.componentRef.setInput("heats", [
        {
          heatNumber: 1,
          group: 0,
          step: 1,
          isStepUpBoundary: true,
          lanes: [lane(1, 1, "#f00"), lane(2, 2, "#0f0")],
        },
        {
          heatNumber: 2,
          group: 0,
          step: 2,
          isStepUpBoundary: false,
          lanes: [
            {
              laneNumber: 1,
              isStepUp: true,
              stepUpIndex: 1,
              backgroundColor: "#f00",
              foregroundColor: "#fff",
            },
            lane(2, 3, "#0f0"),
          ],
        },
      ]);
      fixture.componentRef.setInput("driverCount", 3);
      fixture.detectChanges();

      expect(q(".grid-cell.su").length).toBe(1);
      expect(q(".grid-cell.su")[0].textContent).toContain("Step-Up 1");
      expect(q(".step-cutline").length).toBe(1);
      expect(
        q("app-heats-filter-bar .step-filter-section .filter-tab").length,
      ).toBe(3);
    });

    it("picks a free lane when lanes can be chosen", () => {
      fixture.componentRef.setInput("heats", heats(4));
      fixture.componentRef.setInput("canDragLanes", true);
      fixture.detectChanges();

      const picked: number[] = [];
      component.laneSelected.subscribe((i) => picked.push(i));
      const cells = q(".grid-cell");
      expect(cells[1].classList).toContain("draggable");
      // Occupied cell toggles highlight, does not emit laneSelected
      cells[1].click();
      expect(picked).toEqual([]);
      // Empty cell in heat 2 (index 4 -> laneNumber 1 -> laneIndex 0) emits laneSelected
      expect(cells[4].classList).toContain("clickable");
      cells[4].click();
      expect(picked).toEqual([0]);
    });

    it("expands the main heat grid without a vertical scrollbar and constrains the aside to match grid height", () => {
      const manyHeats = Array.from({ length: 12 }, (_, idx) => ({
        heatNumber: idx + 1,
        group: 0,
        lanes: [
          lane(1, (idx % 4) + 1, "#f00"),
          lane(2, ((idx + 1) % 4) + 1, "#0f0"),
          lane(3, ((idx + 2) % 4) + 1, "#00f"),
          lane(4, ((idx + 3) % 4) + 1, "#ff0"),
        ],
      }));
      fixture.componentRef.setInput("heats", manyHeats);
      fixture.componentRef.setInput("driverCount", 4);
      fixture.detectChanges();

      const gridWrap = fixture.nativeElement.querySelector(
        ".grid-wrap",
      ) as HTMLElement;
      const gridStyle = window.getComputedStyle(gridWrap);
      expect(gridStyle.maxHeight).toBe("none");
      expect(gridStyle.overflowY).toBe("hidden");
      expect(gridWrap.scrollHeight).toBeLessThanOrEqual(gridWrap.clientHeight);

      const aside = fixture.nativeElement.querySelector(
        ".heat-preview-aside",
      ) as HTMLElement;
      expect(aside).toBeTruthy();
      expect(aside.scrollHeight).toBeLessThanOrEqual(aside.clientHeight);
    });
  });
});
