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
        lanes: Array.from({ length: lanes }, (_, i) =>
          lane(i + 1, i + 1, "#f00"),
        ),
      },
      {
        heatNumber: 2,
        group: 1,
        lanes: Array.from({ length: lanes }, (_, i) =>
          lane(i + 1, i === 0 ? 0 : i + 2, "#00f"),
        ),
      },
    ];
    const q = (sel: string) =>
      Array.from(fixture.nativeElement.querySelectorAll(sel)) as HTMLElement[];

    beforeEach(() => {
      fixture.componentRef.setInput("layout", "table");
    });

    it("has a row per heat and a column per lane", () => {
      fixture.componentRef.setInput("heats", heats(4));
      fixture.detectChanges();
      expect(q(".ht-lane").length).toBe(4);
      expect(q(".ht-row.heat-item").length).toBe(2);
      expect(q(".ht-heat").map((e) => e.textContent!.trim())).toEqual([
        "1",
        "2",
      ]);
      expect(q(".heat-number").length).toBe(0);
    });

    it("labels each lane header and names each seed, marking empty lanes", () => {
      fixture.componentRef.setInput("heats", heats(4));
      fixture.detectChanges();
      expect(q(".ht-lane").map((e) => e.textContent!.trim())).toEqual([
        "RM_LABEL_LANE 1",
        "RM_LABEL_LANE 2",
        "RM_LABEL_LANE 3",
        "RM_LABEL_LANE 4",
      ]);
      const cells = q(".ht-cell");
      expect(cells[0].textContent!.trim()).toBe("RM_LABEL_SEED 1");
      expect(cells[4].classList).toContain("empty");
      expect(cells[4].textContent!.trim()).toBe("–");
    });

    it("keeps Lane N headers and Seed N labels even with more than 4 lanes", () => {
      fixture.componentRef.setInput("heats", heats(6));
      fixture.detectChanges();
      expect(q(".ht-lane").map((e) => e.textContent!.trim())).toEqual([
        "RM_LABEL_LANE 1",
        "RM_LABEL_LANE 2",
        "RM_LABEL_LANE 3",
        "RM_LABEL_LANE 4",
        "RM_LABEL_LANE 5",
        "RM_LABEL_LANE 6",
      ]);
      expect(q(".ht-cell")[0].textContent!.trim()).toBe("RM_LABEL_SEED 1");
      expect(q(".ht-cell")[5].textContent!.trim()).toBe("RM_LABEL_SEED 6");
    });

    it("puts a group row above the first heat of each group", () => {
      fixture.componentRef.setInput("heats", heats(4));
      fixture.componentRef.setInput("showGroups", true);
      fixture.componentRef.setInput("groupNames", ["Finals", ""]);
      fixture.detectChanges();
      expect(q(".ht-group").map((e) => e.textContent!.trim())).toEqual([
        "Finals",
        "RE_GROUPS_LABEL 2",
      ]);
      expect(component.tableGroupLabel(1)).toBe("");
    });

    it("picks a free lane when lanes can be chosen", () => {
      fixture.componentRef.setInput("heats", heats(4));
      fixture.componentRef.setInput("canDragLanes", true);
      fixture.detectChanges();
      const picked: number[] = [];
      component.laneSelected.subscribe((i) => picked.push(i));
      const cells = q(".ht-cell");
      expect(cells[1].classList).toContain("draggable");
      cells[1].click();
      expect(picked).toEqual([]);
    });
  });
});
