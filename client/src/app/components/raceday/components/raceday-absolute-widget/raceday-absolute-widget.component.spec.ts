import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { LaneGridAnimationHelper } from "@app/components/raceday/utils/lane-grid-animation.helper";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import deJson from "../../../../../assets/i18n/de.json";
import enJson from "../../../../../assets/i18n/en.json";
import esJson from "../../../../../assets/i18n/es.json";
import frJson from "../../../../../assets/i18n/fr.json";
import itJson from "../../../../../assets/i18n/it.json";
import nlJson from "../../../../../assets/i18n/nl.json";
import ptJson from "../../../../../assets/i18n/pt.json";
import { RacedayAbsoluteWidgetComponent } from "./raceday-absolute-widget.component";
import { RacedayAbsoluteWidgetHarness } from "./testing/raceday-absolute-widget.harness";

describe("RacedayAbsoluteWidgetComponent", () => {
  let component: RacedayAbsoluteWidgetComponent;
  let fixture: ComponentFixture<RacedayAbsoluteWidgetComponent>;
  let harness: RacedayAbsoluteWidgetHarness;
  let mockParent: any;
  let mockWidget: AbsoluteWidgetNode;

  beforeEach(async () => {
    mockTranslationService.translate.and.callFake(
      (key: string, params?: Record<string, any>) => {
        if (key === "HL_LANE_TAG" && params?.["lane"] != null) {
          return `L${params["lane"]}`;
        }
        return key;
      },
    );

    mockWidget = {
      id: "test-widget",
      widgetType: "timer",
      x: 10,
      y: 20,
      width: 150,
      height: 80,
      zIndex: 100,
    };

    mockParent = {
      visualScale: 1,
      track: undefined,
      heat: undefined,
      heats: [],
      isTeam: () => false,
      getTeammates: () => [],
      getDropdownIcon: () => "",
      getDriverStats: () => "",
      snapToEdges: jasmine
        .createSpy("snapToEdges")
        .and.callFake((x, y, w, h) => ({ x, y, w, h })),
      moveWidgetForward: jasmine.createSpy("moveWidgetForward"),
      moveWidgetBackward: jasmine.createSpy("moveWidgetBackward"),
      removeWidget: jasmine.createSpy("removeWidget"),
      bringToFront: jasmine.createSpy("bringToFront"),
      layoutChanged: {
        emit: jasmine.createSpy("emit"),
      },
      layout: {
        widgets: [],
        baseWidth: 1920,
        baseHeight: 1080,
      },
    };

    await TestBed.configureTestingModule({
      imports: [RacedayAbsoluteWidgetComponent],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayAbsoluteWidgetComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("widget", mockWidget);
    fixture.componentRef.setInput("parentComponent", mockParent);
    fixture.componentRef.setInput("isCustomizing", true);
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      RacedayAbsoluteWidgetHarness,
    );
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should correctly compute isSelected", () => {
    expect(component.isSelected).toBeFalse();
    fixture.componentRef.setInput("selectedWidgetId", "test-widget");
    expect(component.isSelected).toBeTrue();
  });

  it("should use harness to check customization state and labels", async () => {
    expect(await harness.isCustomizing()).toBeTrue();
    expect(await harness.getWidgetTypeLabel()).toBe("timer");
  });

  it("should delegate removeWidget to parent removeWidget via harness", async () => {
    await harness.clickRemove();
    expect(mockParent.removeWidget).toHaveBeenCalledWith("test-widget");
  });

  it("should delegate bringToFront to parent bringToFront", () => {
    component.bringToFront();
    expect(mockParent.bringToFront).toHaveBeenCalledWith("test-widget");
  });

  it("should handle resize start, move, and pointerup with edge snapping and minimum bounds", () => {
    const fakeStartEvent = new PointerEvent("pointerdown", {
      clientX: 100,
      clientY: 100,
    });
    spyOn(fakeStartEvent, "preventDefault");
    spyOn(fakeStartEvent, "stopPropagation");

    // Test resize with 'se' handle
    component.onResizeStart(fakeStartEvent, "se");
    expect(fakeStartEvent.preventDefault).toHaveBeenCalled();

    // Trigger document pointermove
    const fakeMoveEvent = new PointerEvent("pointermove", {
      clientX: 150,
      clientY: 130,
    });
    document.dispatchEvent(fakeMoveEvent);

    expect(mockParent.snapToEdges).toHaveBeenCalled();

    // Trigger document pointerup
    const fakeUpEvent = new PointerEvent("pointerup");
    document.dispatchEvent(fakeUpEvent);
    expect(mockParent.layoutChanged.emit).toHaveBeenCalled();
  });

  it("should handle resize with 'nw' handle and enforce min 50px dimensions", () => {
    const fakeStartEvent = new PointerEvent("pointerdown", {
      clientX: 100,
      clientY: 100,
    });

    component.onResizeStart(fakeStartEvent, "nw");

    // Move so much that it would shrink below 50px
    const fakeMoveEvent = new PointerEvent("pointermove", {
      clientX: 300,
      clientY: 300,
    });
    document.dispatchEvent(fakeMoveEvent);

    expect(component.widget().width).toBe(50);
    expect(component.widget().height).toBe(50);

    document.dispatchEvent(new PointerEvent("pointerup"));
  });

  it("should ignore resize start if isCustomizing is false", () => {
    fixture.componentRef.setInput("isCustomizing", false);
    const fakeStartEvent = new PointerEvent("pointerdown");
    spyOn(fakeStartEvent, "preventDefault");

    component.onResizeStart(fakeStartEvent, "se");
    expect(fakeStartEvent.preventDefault).not.toHaveBeenCalled();
  });

  it("should handle dragging widget with snapping and pointermove/pointerup", () => {
    const target = document.createElement("div");
    const fakeStartEvent = new PointerEvent("pointerdown", {
      clientX: 50,
      clientY: 50,
    });
    Object.defineProperty(fakeStartEvent, "target", { value: target });
    spyOn(fakeStartEvent, "preventDefault");

    component.onDragStart(fakeStartEvent);
    expect(fakeStartEvent.preventDefault).toHaveBeenCalled();
    expect(mockParent.bringToFront).toHaveBeenCalledWith("test-widget");

    // Move
    const fakeMoveEvent = new PointerEvent("pointermove", {
      clientX: 70,
      clientY: 80,
    });
    document.dispatchEvent(fakeMoveEvent);

    expect(mockParent.snapToEdges).toHaveBeenCalled();

    // Up
    document.dispatchEvent(new PointerEvent("pointerup"));
    expect(mockParent.layoutChanged.emit).toHaveBeenCalled();
  });

  it("should select widget without emitting layoutChanged when clicked without moving", () => {
    mockParent.selectWidget = jasmine.createSpy("selectWidget");
    const target = document.createElement("div");
    const fakeStartEvent = new PointerEvent("pointerdown", {
      clientX: 50,
      clientY: 50,
    });
    Object.defineProperty(fakeStartEvent, "target", { value: target });

    component.onDragStart(fakeStartEvent);
    expect(mockParent.selectWidget).toHaveBeenCalledWith("test-widget");

    document.dispatchEvent(new PointerEvent("pointerup"));
    expect(mockParent.layoutChanged.emit).not.toHaveBeenCalled();
  });

  it("should not emit layoutChanged when resize handle is clicked without resizing", () => {
    const fakeStartEvent = new PointerEvent("pointerdown", {
      clientX: 100,
      clientY: 100,
    });

    component.onResizeStart(fakeStartEvent, "se");
    document.dispatchEvent(new PointerEvent("pointerup"));

    expect(mockParent.layoutChanged.emit).not.toHaveBeenCalled();
  });

  it("should clamp widget dragging so it cannot be dragged off the top or left of canvas (y >= 0, x >= 0)", () => {
    const target = document.createElement("div");
    const fakeStartEvent = new PointerEvent("pointerdown", {
      clientX: 200,
      clientY: 200,
    });
    Object.defineProperty(fakeStartEvent, "target", { value: target });

    component.onDragStart(fakeStartEvent);

    // Drag way off the top-left (-500, -500)
    const fakeMoveEvent = new PointerEvent("pointermove", {
      clientX: -500,
      clientY: -500,
    });
    document.dispatchEvent(fakeMoveEvent);

    expect(component.widget().x).toBe(0);
    expect(component.widget().y).toBe(0);

    document.dispatchEvent(new PointerEvent("pointerup"));
  });

  it("should clamp widget dragging so it cannot exceed maximum canvas dimensions", () => {
    const target = document.createElement("div");
    const fakeStartEvent = new PointerEvent("pointerdown", {
      clientX: 50,
      clientY: 50,
    });
    Object.defineProperty(fakeStartEvent, "target", { value: target });

    component.onDragStart(fakeStartEvent);

    // Drag far beyond canvas boundaries
    const fakeMoveEvent = new PointerEvent("pointermove", {
      clientX: 5000,
      clientY: 5000,
    });
    document.dispatchEvent(fakeMoveEvent);

    expect(component.widget().x).toBe(1920 - component.widget().width);
    expect(component.widget().y).toBe(1080 - component.widget().height);

    document.dispatchEvent(new PointerEvent("pointerup"));
  });

  it("should clamp North handle resizing so y does not become negative", () => {
    const fakeStartEvent = new PointerEvent("pointerdown", {
      clientX: 100,
      clientY: 100,
    });

    component.onResizeStart(fakeStartEvent, "n");

    // Move pointer way upwards (-500)
    const fakeMoveEvent = new PointerEvent("pointermove", {
      clientX: 100,
      clientY: -500,
    });
    document.dispatchEvent(fakeMoveEvent);

    expect(component.widget().y).toBeGreaterThanOrEqual(0);
    expect(component.widget().height).toBeGreaterThanOrEqual(50);

    document.dispatchEvent(new PointerEvent("pointerup"));
  });

  it("should not start dragging if clicking resize handle or button", () => {
    const resizeHandle = document.createElement("div");
    resizeHandle.className = "resize-handle";
    const fakeResizeEvent = new PointerEvent("pointerdown");
    Object.defineProperty(fakeResizeEvent, "target", { value: resizeHandle });
    spyOn(fakeResizeEvent, "preventDefault");

    component.onDragStart(fakeResizeEvent);
    expect(fakeResizeEvent.preventDefault).not.toHaveBeenCalled();

    const btn = document.createElement("button");
    const fakeBtnEvent = new PointerEvent("pointerdown");
    Object.defineProperty(fakeBtnEvent, "target", { value: btn });
    spyOn(fakeBtnEvent, "preventDefault");

    component.onDragStart(fakeBtnEvent);
    expect(fakeBtnEvent.preventDefault).not.toHaveBeenCalled();
  });

  it("should handle onWidgetPointerDown to start dragging when clicking widget body in edit mode", () => {
    spyOn(component, "onDragStart");
    const bodyDiv = document.createElement("div");
    bodyDiv.classList.add("branding-panel");
    const pointerEvent = new PointerEvent("pointerdown");
    Object.defineProperty(pointerEvent, "target", { value: bodyDiv });

    component.onWidgetPointerDown(pointerEvent);
    expect(component.onDragStart).toHaveBeenCalledWith(pointerEvent);
  });

  it("should ignore onWidgetPointerDown if not customizing or isCountdownGhost", () => {
    spyOn(component, "onDragStart");
    spyOn(component, "bringToFront");
    fixture.componentRef.setInput("isCustomizing", false);
    fixture.detectChanges();

    const pointerEvent = new PointerEvent("pointerdown");
    component.onWidgetPointerDown(pointerEvent);

    expect(component.onDragStart).not.toHaveBeenCalled();
    expect(component.bringToFront).not.toHaveBeenCalled();
  });

  it("should not start drag in onWidgetPointerDown if clicking resize handle, button, or input", () => {
    spyOn(component, "onDragStart");
    spyOn(component, "bringToFront");

    const handle = document.createElement("div");
    handle.className = "resize-handle se";
    const handleEvent = new PointerEvent("pointerdown");
    Object.defineProperty(handleEvent, "target", { value: handle });
    component.onWidgetPointerDown(handleEvent);
    expect(component.onDragStart).not.toHaveBeenCalled();

    const btn = document.createElement("button");
    const btnEvent = new PointerEvent("pointerdown");
    Object.defineProperty(btnEvent, "target", { value: btn });
    component.onWidgetPointerDown(btnEvent);
    expect(component.onDragStart).not.toHaveBeenCalled();

    const input = document.createElement("input");
    const inputEvent = new PointerEvent("pointerdown");
    Object.defineProperty(inputEvent, "target", { value: input });
    component.onWidgetPointerDown(inputEvent);
    expect(component.onDragStart).not.toHaveBeenCalled();
  });

  it("should bringToFront but not drag in onWidgetPointerDown if clicking lane-column anchor zone", () => {
    spyOn(component, "onDragStart");
    spyOn(component, "bringToFront");

    const anchor = document.createElement("div");
    anchor.className = "anchor-zone top-left";
    const anchorEvent = new PointerEvent("pointerdown");
    Object.defineProperty(anchorEvent, "target", { value: anchor });

    component.onWidgetPointerDown(anchorEvent);
    expect(component.bringToFront).not.toHaveBeenCalled();
    expect(component.onDragStart).not.toHaveBeenCalled();

    const dropZone = document.createElement("div");
    dropZone.className = "drop-zone tl";
    const dropEvent = new PointerEvent("pointerdown");
    Object.defineProperty(dropEvent, "target", { value: dropZone });

    component.onWidgetPointerDown(dropEvent);
    expect(component.bringToFront).not.toHaveBeenCalled();
    expect(component.onDragStart).not.toHaveBeenCalled();

    const insetCell = document.createElement("div");
    insetCell.className = "inset-cell tl";
    const insetEvent = new PointerEvent("pointerdown");
    Object.defineProperty(insetEvent, "target", { value: insetCell });

    component.onWidgetPointerDown(insetEvent);
    expect(component.bringToFront).not.toHaveBeenCalled();
    expect(component.onDragStart).not.toHaveBeenCalled();
  });

  it("should bringToFront but not drag in onWidgetPointerDown if canModifyWidget is false", () => {
    spyOn(component, "onDragStart");
    spyOn(component, "bringToFront");
    spyOnProperty(component, "canModifyWidget", "get").and.returnValue(false);

    const bodyDiv = document.createElement("div");
    const pointerEvent = new PointerEvent("pointerdown");
    Object.defineProperty(pointerEvent, "target", { value: bodyDiv });

    component.onWidgetPointerDown(pointerEvent);
    expect(component.bringToFront).toHaveBeenCalled();
    expect(component.onDragStart).not.toHaveBeenCalled();
  });

  describe("moving several together (phase 4c-2)", () => {
    let other: any;
    let locked: any;
    beforeEach(() => {
      other = { id: "other", x: 300, y: 300, width: 100, height: 100 };
      locked = {
        id: "locked",
        x: 600,
        y: 300,
        width: 100,
        height: 100,
        customSettings: { locked: true },
      };
      mockParent.layout.widgets = [mockWidget, other, locked];
      mockParent.isUIEditorMode = () => true;
      mockParent.selectWidget = jasmine.createSpy("selectWidget");
      mockParent.soleSelected = jasmine.createSpyObj("soleSelected", ["emit"]);
      mockParent.snapWithGuides = jasmine
        .createSpy("snapWithGuides")
        .and.callFake((r: any) => ({ ...r, guidesX: [], guidesY: [] }));
      fixture.componentRef.setInput("selectedWidgetIds", [
        "test-widget",
        "other",
        "locked",
      ]);
      fixture.detectChanges();
    });

    const press = () => {
      const e = new PointerEvent("pointerdown", { clientX: 50, clientY: 50 });
      Object.defineProperty(e, "target", {
        value: document.createElement("div"),
      });
      component.onDragStart(e);
    };

    it("drags the others along, keeps the selection, leaves locked ones", () => {
      press();
      expect(mockParent.selectWidget).not.toHaveBeenCalled();
      document.dispatchEvent(
        new PointerEvent("pointermove", { clientX: 70, clientY: 90 }),
      );
      document.dispatchEvent(new PointerEvent("pointerup"));
      expect([mockWidget.x, mockWidget.y]).toEqual([30, 60]);
      expect([other.x, other.y]).toEqual([320, 340]);
      expect([locked.x, locked.y]).toEqual([600, 300]);
      // snapping ignores the group's own members
      expect(mockParent.snapWithGuides.calls.mostRecent().args[5]).toEqual([
        "other",
      ]);
      expect(mockParent.layoutChanged.emit).toHaveBeenCalled();
      expect(mockParent.soleSelected.emit).not.toHaveBeenCalled();
    });

    it("a click without moving selects only this widget", () => {
      press();
      document.dispatchEvent(new PointerEvent("pointerup"));
      expect(mockParent.soleSelected.emit).toHaveBeenCalledWith("test-widget");
      expect(mockParent.layoutChanged.emit).not.toHaveBeenCalled();
    });

    it("stops the whole group at the canvas edge", () => {
      other.x = 1800; // 20 px from the right edge
      press();
      document.dispatchEvent(
        new PointerEvent("pointermove", { clientX: 150, clientY: 50 }),
      );
      document.dispatchEvent(new PointerEvent("pointerup"));
      expect(other.x).toBe(1820);
      expect(mockWidget.x).toBe(30);
    });
  });

  describe("selecting several (phase 4c-1)", () => {
    it("Shift- or Ctrl-click in the Layout Editor toggles instead of dragging", () => {
      const toggled: string[] = [];
      mockParent.isUIEditorMode = () => true;
      mockParent.selectionToggled = { emit: (id: string) => toggled.push(id) };
      spyOn(component, "onDragStart");
      for (const init of [{ shiftKey: true }, { ctrlKey: true }]) {
        const e = new PointerEvent("pointerdown", init);
        Object.defineProperty(e, "target", {
          value: document.createElement("div"),
        });
        component.onWidgetPointerDown(e);
      }
      expect(toggled).toEqual(["test-widget", "test-widget"]);
      expect(component.onDragStart).not.toHaveBeenCalled();
    });

    it("outside the Layout Editor a Shift-press still drags", () => {
      mockParent.isUIEditorMode = () => false;
      spyOn(component, "onDragStart");
      const e = new PointerEvent("pointerdown", { shiftKey: true });
      Object.defineProperty(e, "target", {
        value: document.createElement("div"),
      });
      component.onWidgetPointerDown(e);
      expect(component.onDragStart).toHaveBeenCalled();
    });

    it("draws a dashed outline on the other selected widgets", () => {
      fixture.componentRef.setInput("selectedWidgetId", "other");
      fixture.componentRef.setInput("selectedWidgetIds", [
        "other",
        "test-widget",
      ]);
      fixture.detectChanges();
      const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
      expect(component.isAlsoSelected).toBeTrue();
      expect(wrapper.classList).toContain("also-selected");
      expect(wrapper.classList).not.toContain("selected");
    });
  });

  describe("layer order while dragging (phase 4b)", () => {
    let lifted: Set<string>;
    beforeEach(() => {
      lifted = new Set();
      const liftedIds: any = () => lifted;
      liftedIds.set = (v: Set<string>) => (lifted = v);
      mockParent.liftedIds = liftedIds;
      mockParent.selectWidget = jasmine.createSpy("selectWidget");
    });

    it("selects without bringing to front, lifts while dragging, drops back after", () => {
      const target = document.createElement("div");
      const down = new PointerEvent("pointerdown", {
        clientX: 50,
        clientY: 50,
      });
      Object.defineProperty(down, "target", { value: target });
      component.onDragStart(down);
      expect(mockParent.selectWidget).toHaveBeenCalledWith("test-widget");
      expect(mockParent.bringToFront).not.toHaveBeenCalled();
      expect(component.computedZIndex).toBe(90000 + 100);

      document.dispatchEvent(new PointerEvent("pointerup"));
      expect(lifted.size).toBe(0);
      expect(component.computedZIndex).toBe(100);
      expect(mockWidget.zIndex).toBe(100);
    });

    it("a press on a widget that can't be dragged only selects it", () => {
      spyOnProperty(component, "canModifyWidget", "get").and.returnValue(false);
      const down = new PointerEvent("pointerdown");
      Object.defineProperty(down, "target", {
        value: document.createElement("div"),
      });
      component.onWidgetPointerDown(down);
      expect(mockParent.selectWidget).toHaveBeenCalledWith("test-widget");
      expect(mockParent.bringToFront).not.toHaveBeenCalled();
    });
  });

  describe("locked widget (phase 4b)", () => {
    beforeEach(() => {
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        customSettings: { locked: true },
      });
      fixture.detectChanges();
    });

    it("shows a lock instead of the grab icon and hides the resize handles", () => {
      const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
      expect(component.isLocked).toBeTrue();
      expect(wrapper.classList).toContain("is-locked");
      expect(
        fixture.nativeElement.querySelector(".widget-header-drag")?.textContent,
      ).toContain("lock");
      const handle = fixture.nativeElement.querySelector(".resize-handle");
      if (handle) expect(getComputedStyle(handle).display).toBe("none");
    });

    it("can still be selected (brought to front) but not dragged or resized", () => {
      const target = document.createElement("div");
      const down = new PointerEvent("pointerdown", {
        clientX: 50,
        clientY: 50,
      });
      Object.defineProperty(down, "target", { value: target });
      spyOn(down, "preventDefault");
      component.onDragStart(down);
      expect(mockParent.bringToFront).toHaveBeenCalledWith("test-widget");
      expect(down.preventDefault).not.toHaveBeenCalled();
      document.dispatchEvent(
        new PointerEvent("pointermove", { clientX: 90, clientY: 90 }),
      );
      document.dispatchEvent(new PointerEvent("pointerup"));
      expect(mockParent.snapToEdges).not.toHaveBeenCalled();
      expect(mockParent.layoutChanged.emit).not.toHaveBeenCalled();

      const r = new PointerEvent("pointerdown");
      spyOn(r, "preventDefault");
      component.onResizeStart(r, "se");
      expect(r.preventDefault).not.toHaveBeenCalled();
    });
  });

  it("should handle removeWidget directly", () => {
    const fakeEvent = new Event("click");
    spyOn(fakeEvent, "stopPropagation");
    component.removeWidget(fakeEvent);
    expect(fakeEvent.stopPropagation).toHaveBeenCalled();
    expect(mockParent.removeWidget).toHaveBeenCalledWith("test-widget");
  });

  it("should apply scale-auto class when scaleMode is 'auto'", () => {
    mockWidget.scaleMode = "auto";
    mockWidget.textScaleFactor = 1.2;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("scale-auto")).toBeTrue();
    expect(wrapper.classList.contains("scale-fixed")).toBeFalse();
  });

  it("should apply scale-fixed class and fontSize styles when scaleMode is 'fixed'", () => {
    mockWidget.scaleMode = "fixed";
    mockWidget.fontSize = 32;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("scale-fixed")).toBeTrue();
    expect(wrapper.classList.contains("scale-auto")).toBeFalse();
  });

  it("should apply custom color and background classes when set", () => {
    mockWidget.textColor = "#ff0000";
    mockWidget.backgroundColor = "#00ff00";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("has-custom-color")).toBeTrue();
    expect(wrapper.classList.contains("has-custom-bg")).toBeTrue();
  });

  it("should apply custom background class and style when set in customSettings", () => {
    mockWidget.backgroundColor = undefined as any;
    mockWidget.customSettings = { backgroundColor: "#123456" };
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("has-custom-bg")).toBeTrue();
    expect(component.effectiveBackgroundColor).toBe("#123456");
  });

  it("applies the background opacity to an own background colour", () => {
    mockWidget.backgroundColor = undefined as any;
    mockWidget.customSettings = {
      backgroundColor: "#c81e1e",
      backgroundOpacity: 50,
    };
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    expect(component.effectiveBackgroundColor).toBe("rgba(200, 30, 30, 0.5)");
  });

  it("clears the inner label widget background when the wrapper applies a custom background and opacity", () => {
    fixture.componentRef.setInput("widget", {
      ...mockWidget,
      widgetType: "label",
      backgroundColor: undefined as any,
      customSettings: {
        text: "Last Lap",
        backgroundColor: "#333333",
        backgroundOpacity: 0,
      },
    });
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(
      ".widget-wrapper",
    ) as HTMLElement;
    const labelEl = fixture.nativeElement.querySelector(
      ".raceday-label-widget",
    ) as HTMLElement;
    expect(wrapper.classList.contains("has-custom-bg")).toBeTrue();
    expect(component.effectiveBackgroundColor).toBe("rgba(51, 51, 51, 0)");
    expect(getComputedStyle(wrapper).backgroundColor).toBe(
      "rgba(51, 51, 51, 0)",
    );
    expect(getComputedStyle(labelEl).backgroundColor).toBe("rgba(0, 0, 0, 0)");

    fixture.componentRef.setInput("widget", {
      ...mockWidget,
      widgetType: "label",
      backgroundColor: undefined as any,
      customSettings: {
        text: "Best Lap",
        backgroundColor: "#c81e1e",
        backgroundOpacity: 50,
      },
    });
    fixture.detectChanges();

    expect(component.effectiveBackgroundColor).toBe("rgba(200, 30, 30, 0.5)");
    expect(getComputedStyle(wrapper).backgroundColor).toBe(
      "rgba(200, 30, 30, 0.5)",
    );
    expect(getComputedStyle(labelEl).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  });

  it("clears inner backgrounds on info-section, action-button, and branding-qr widgets when wrapper has custom bg", () => {
    mockParent.race = { name: "Test Race" };
    mockParent.qrCodeUrl =
      "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    for (const [widgetType, selector] of [
      ["race-name", ".info-section"],
      ["action-start-resume", ".action-button"],
      ["qr", ".branding-qr"],
    ] as const) {
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType,
        backgroundColor: undefined as any,
        customSettings: {
          backgroundColor: "#224466",
          backgroundOpacity: 40,
        },
      });
      fixture.detectChanges();

      const wrapper = fixture.nativeElement.querySelector(
        ".widget-wrapper",
      ) as HTMLElement;
      const inner = fixture.nativeElement.querySelector(
        selector,
      ) as HTMLElement;
      expect(wrapper.classList.contains("has-custom-bg")).toBeTrue();
      expect(component.effectiveBackgroundColor).toBe("rgba(34, 68, 102, 0.4)");
      expect(getComputedStyle(wrapper).backgroundColor).toBe(
        "rgba(34, 68, 102, 0.4)",
      );
      expect(getComputedStyle(inner).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    }
  });

  it("returns null for wrapper effectiveBackgroundColor on lane-column widgets", () => {
    fixture.componentRef.setInput("widget", {
      ...mockWidget,
      widgetType: "lane-column",
      backgroundColor: "#112233",
      customSettings: {
        columnKey: "lapTime",
        backgroundColor: "#112233",
        backgroundOpacity: 50,
      },
    });
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(
      ".widget-wrapper",
    ) as HTMLElement;
    expect(component.effectiveBackgroundColor).toBeNull();
    expect(wrapper.classList.contains("has-custom-bg")).toBeFalse();
  });

  it("draws the shadow option on the wrapper, but not for the see-through Countdown", () => {
    mockWidget.customSettings = { shadow: "soft" };
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("has-widget-shadow")).toBeTrue();
    expect(wrapper.style.getPropertyValue("--widget-shadow")).toContain(
      "rgba(0, 0, 0, 0.45)",
    );

    fixture.componentRef.setInput("widget", {
      ...mockWidget,
      widgetType: "countdown",
    });
    fixture.detectChanges();
    expect(component.effectiveShadow).toBeNull();
  });

  it("has no shadow without the setting (layouts look as before)", () => {
    mockWidget.customSettings = {};
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("has-widget-shadow")).toBeFalse();
  });

  it("should render on-deck widget", () => {
    mockWidget.widgetType = "on-deck";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const onDeck = fixture.nativeElement.querySelector("app-raceday-on-deck");
    expect(onDeck).toBeTruthy();
  });

  it("should render next-heat widget", () => {
    mockWidget.widgetType = "next-heat";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const nextHeat = fixture.nativeElement.querySelector(
      "app-raceday-next-heat",
    );
    expect(nextHeat).toBeTruthy();
  });

  it("should apply pointer-events: none to interactive elements inside widgets when in edit mode", () => {
    mockWidget.widgetType = "on-deck";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("edit-mode")).toBeTrue();

    const select = document.createElement("select");
    const button = document.createElement("button");
    const anchor = document.createElement("a");
    const content = fixture.nativeElement.querySelector(".widget-content");
    content.appendChild(select);
    content.appendChild(button);
    content.appendChild(anchor);

    const selectStyle = window.getComputedStyle(select);
    const buttonStyle = window.getComputedStyle(button);
    const anchorStyle = window.getComputedStyle(anchor);

    expect(selectStyle.pointerEvents).toBe("none");
    expect(buttonStyle.pointerEvents).toBe("none");
    expect(anchorStyle.pointerEvents).toBe("none");

    const deleteColBtn = document.createElement("button");
    deleteColBtn.className = "delete-col-btn";
    const colVisibilitySelect = document.createElement("select");
    colVisibilitySelect.className = "col-visibility-select";
    const deleteAnchorBtn = document.createElement("button");
    deleteAnchorBtn.className = "delete-anchor-btn";

    content.appendChild(deleteColBtn);
    content.appendChild(colVisibilitySelect);
    content.appendChild(deleteAnchorBtn);

    const deleteColStyle = window.getComputedStyle(deleteColBtn);
    const colVisStyle = window.getComputedStyle(colVisibilitySelect);
    const deleteAnchorStyle = window.getComputedStyle(deleteAnchorBtn);

    expect(deleteColStyle.pointerEvents).toBe("auto");
    expect(colVisStyle.pointerEvents).toBe("auto");
    expect(deleteAnchorStyle.pointerEvents).toBe("auto");
  });

  it("should apply widget zIndex for menu-bar when isCustomizing is true and lift while dragged", () => {
    let lifted = new Set<string>();
    const liftedIds: any = () => lifted;
    liftedIds.set = (v: Set<string>) => (lifted = v);
    mockParent.liftedIds = liftedIds;

    mockWidget.widgetType = "menu-bar";
    mockWidget.zIndex = 105;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.style.zIndex).toBe("105");

    lifted = new Set<string>([mockWidget.id]);
    fixture.detectChanges();
    expect(wrapper.style.zIndex).toBe("90105");
  });

  it("should apply widget zIndex for menu-bar when isCustomizing is false", () => {
    mockWidget.widgetType = "menu-bar";
    mockWidget.zIndex = 105;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", false);
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.style.zIndex).toBe("105");
  });

  it("should apply regular zIndex for other widgets in both customizing and live modes", () => {
    mockWidget.widgetType = "timer";
    mockWidget.zIndex = 120;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.style.zIndex).toBe("120");

    fixture.componentRef.setInput("isCustomizing", false);
    fixture.detectChanges();
    expect(wrapper.style.zIndex).toBe("120");
  });

  it("should determine isEditorMode and render timer with editor mode when isCustomizing is true", () => {
    mockWidget.widgetType = "timer";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    expect(component.isEditorMode).toBe(true);
    const timerEl = fixture.nativeElement.querySelector("app-raceday-timer");
    expect(timerEl).toBeTruthy();
  });

  it("should render app-raceday-clock when widgetType is clock", () => {
    mockWidget.widgetType = "clock";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const clockEl = fixture.nativeElement.querySelector("app-raceday-clock");
    expect(clockEl).toBeTruthy();
  });

  it("should always apply top zIndex (>= 100000) for countdown widget in both customizing and live modes", () => {
    mockWidget.widgetType = "countdown";
    mockWidget.zIndex = 105;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(parseInt(wrapper.style.zIndex, 10)).toBeGreaterThanOrEqual(100000);

    fixture.componentRef.setInput("isCustomizing", false);
    fixture.detectChanges();
    expect(parseInt(wrapper.style.zIndex, 10)).toBeGreaterThanOrEqual(100000);
  });

  it("should ensure countdown widget has strictly higher zIndex than closed menu-bar in live mode", () => {
    mockWidget.widgetType = "menu-bar";
    mockWidget.zIndex = 100;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", false);
    fixture.detectChanges();
    const menuZ = component.computedZIndex;

    mockWidget.widgetType = "countdown";
    mockWidget.zIndex = 100;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();
    const countdownZ = component.computedZIndex;

    expect(menuZ).toBe(100);
    expect(countdownZ).toBeGreaterThan(menuZ);
  });

  it("should compute stylesheet z-index from widget zIndex when closed, 999999 when menu is open, and 100000 for countdown in DOM", () => {
    mockWidget.widgetType = "menu-bar";
    mockWidget.zIndex = 105;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", false);
    fixture.detectChanges();

    const menuWrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(window.getComputedStyle(menuWrapper).zIndex).toBe("105");

    const helpBtn = fixture.nativeElement.querySelector(
      "#help-menu-button",
    ) as HTMLButtonElement;
    expect(helpBtn).toBeTruthy();
    helpBtn.click();
    fixture.detectChanges();

    expect(window.getComputedStyle(menuWrapper).zIndex).toBe("999999");
    expect(window.getComputedStyle(menuWrapper).overflow).toBe("visible");

    helpBtn.click();
    fixture.detectChanges();
    expect(window.getComputedStyle(menuWrapper).zIndex).toBe("105");

    mockWidget.widgetType = "countdown";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();

    const countdownWrapper =
      fixture.nativeElement.querySelector(".widget-wrapper");
    expect(window.getComputedStyle(countdownWrapper).zIndex).toBe("100000");
  });

  it("should render next-heat widget with custom settings in fixed scale mode", () => {
    mockWidget.widgetType = "next-heat";
    mockWidget.scaleMode = "fixed";
    mockWidget.customSettings = {
      titleFontSize: 24,
      laneFontSize: 12,
    };
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("scale-fixed")).toBeTrue();
    const nextHeat = fixture.nativeElement.querySelector(
      "app-raceday-next-heat",
    );
    expect(nextHeat).toBeTruthy();
  });

  it("should render next-heat widget with custom settings in auto scale mode", () => {
    mockWidget.widgetType = "next-heat";
    mockWidget.scaleMode = "auto";
    mockWidget.customSettings = {
      titleFontSize: 28,
      laneFontSize: 18,
    };
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("scale-auto")).toBeTrue();
    const nextHeat = fixture.nativeElement.querySelector(
      "app-raceday-next-heat",
    );
    expect(nextHeat).toBeTruthy();
  });

  it("should render on-deck widget with custom settings in fixed scale mode", () => {
    mockWidget.widgetType = "on-deck";
    mockWidget.scaleMode = "fixed";
    mockWidget.customSettings = {
      titleFontSize: 20,
      laneFontSize: 10,
    };
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("scale-fixed")).toBeTrue();
    const onDeck = fixture.nativeElement.querySelector("app-raceday-on-deck");
    expect(onDeck).toBeTruthy();
  });

  it("should render on-deck widget with custom settings in auto scale mode", () => {
    mockWidget.widgetType = "on-deck";
    mockWidget.scaleMode = "auto";
    mockWidget.customSettings = {
      titleFontSize: 22,
      laneFontSize: 14,
    };
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("scale-auto")).toBeTrue();
    const onDeck = fixture.nativeElement.querySelector("app-raceday-on-deck");
    expect(onDeck).toBeTruthy();
  });

  it("should render heat-list widget with custom settings in auto and fixed scale modes", () => {
    mockWidget.widgetType = "heat-list";
    mockWidget.scaleMode = "auto";
    mockWidget.customSettings = {
      showHeader: true,
      autoScrollToCurrent: true,
      highlightCurrentHeat: true,
      heatColumns: "auto",
      laneColumns: "auto",
    };
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();

    const heatList = fixture.nativeElement.querySelector(
      "app-raceday-heat-list",
    );
    expect(heatList).toBeTruthy();
  });

  it("should apply countdown-ghost class and pointer-events none when countdown is unselected in edit mode", () => {
    mockWidget.widgetType = "countdown";
    mockWidget.id = "widget-countdown";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.componentRef.setInput("selectedWidgetId", "widget-other");
    fixture.componentRef.setInput("isCountdownPreviewActive", false);
    fixture.detectChanges();

    expect(component.isCountdownGhost).toBeTrue();
    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("countdown-ghost")).toBeTrue();
    expect(wrapper.style.pointerEvents).toBe("none");

    // When countdown is selected
    fixture.componentRef.setInput("selectedWidgetId", "widget-countdown");
    fixture.detectChanges();

    expect(component.isCountdownGhost).toBeFalse();
    expect(wrapper.classList.contains("countdown-ghost")).toBeFalse();
    expect(wrapper.style.pointerEvents).not.toBe("none");

    // When unselected but preview active
    fixture.componentRef.setInput("selectedWidgetId", "widget-other");
    fixture.componentRef.setInput("isCountdownPreviewActive", true);
    fixture.detectChanges();

    expect(component.isCountdownGhost).toBeFalse();
    expect(wrapper.classList.contains("countdown-ghost")).toBeFalse();
  });

  it("should toggle countdown preview display even when countdown widget is selected", () => {
    mockWidget.widgetType = "countdown";
    mockWidget.id = "widget-countdown";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", true);
    fixture.componentRef.setInput("selectedWidgetId", "widget-countdown");
    fixture.componentRef.setInput("isCountdownPreviewActive", false);
    fixture.detectChanges();

    // When countdown is selected and preview is inactive, lamps/blur overlay should NOT render
    let overlay = fixture.nativeElement.querySelector(
      "app-raceday-countdown .countdown-overlay",
    );
    expect(overlay).toBeNull();

    // When preview is toggled to active, lamps/blur overlay should render
    fixture.componentRef.setInput("isCountdownPreviewActive", true);
    fixture.detectChanges();

    overlay = fixture.nativeElement.querySelector(
      "app-raceday-countdown .countdown-overlay",
    );
    expect(overlay).toBeTruthy();

    // When preview is toggled back to inactive, lamps/blur overlay should hide again
    fixture.componentRef.setInput("isCountdownPreviewActive", false);
    fixture.detectChanges();

    overlay = fixture.nativeElement.querySelector(
      "app-raceday-countdown .countdown-overlay",
    );
    expect(overlay).toBeNull();
  });

  it("should hide countdown widget and set display none when inactive in live raceday", () => {
    mockWidget.widgetType = "countdown";
    mockWidget.id = "widget-countdown";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", false);
    mockParent.showCountdownOverlay = false;
    fixture.detectChanges();

    expect(component.isCountdownWidget).toBeTrue();
    expect(component.isCountdownActive).toBeFalse();
    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(wrapper.classList.contains("countdown-widget")).toBeTrue();
    expect(wrapper.classList.contains("no-print")).toBeTrue();
    expect(wrapper.style.display).toBe("none");

    // When countdown starts in live mode
    mockParent.showCountdownOverlay = true;
    fixture.detectChanges();
    expect(component.isCountdownActive).toBeTrue();
    expect(wrapper.style.display).toBe("");
  });

  it("should show countdown preview in view-only layout editor mode without edit chrome when preview is active", () => {
    mockWidget.widgetType = "countdown";
    mockWidget.id = "widget-countdown";
    mockParent.isUIEditorMode = () => true;
    mockParent.showCountdownOverlay = false;
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.componentRef.setInput("isCustomizing", false);
    fixture.componentRef.setInput("isCountdownPreviewActive", false);
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector(".widget-wrapper");
    expect(component.isEditorMode).toBeTrue();
    expect(component.isCountdownActive).toBeFalse();
    expect(wrapper.style.display).toBe("none");
    expect(
      fixture.nativeElement.querySelector(
        "app-raceday-countdown .countdown-overlay",
      ),
    ).toBeNull();

    // Toggling preview on in view-only mode displays preview lamps without edit chrome
    fixture.componentRef.setInput("isCountdownPreviewActive", true);
    fixture.detectChanges();

    expect(component.isCountdownActive).toBeTrue();
    expect(component.isCountdownGhost).toBeFalse();
    expect(wrapper.style.display).toBe("");
    expect(wrapper.style.pointerEvents).toBe("none");
    expect(wrapper.classList.contains("edit-mode")).toBeFalse();
    expect(
      fixture.nativeElement.querySelector(".customizing-widget-overlay"),
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector(
        "app-raceday-countdown .countdown-overlay",
      ),
    ).toBeTruthy();

    // Toggling preview off hides it again
    fixture.componentRef.setInput("isCountdownPreviewActive", false);
    fixture.detectChanges();

    expect(component.isCountdownActive).toBeFalse();
    expect(wrapper.style.display).toBe("none");
    expect(
      fixture.nativeElement.querySelector(
        "app-raceday-countdown .countdown-overlay",
      ),
    ).toBeNull();
  });

  it("should render app-raceday-lane-column when widgetType is lane-column", () => {
    mockWidget.widgetType = "lane-column";
    mockWidget.id = "widget-lane-col";
    fixture.componentRef.setInput("widget", { ...mockWidget });
    fixture.detectChanges();

    const laneColEl = fixture.nativeElement.querySelector(
      "app-raceday-lane-column",
    );
    expect(laneColEl).toBeTruthy();
  });

  describe("UE_LABEL_CUSTOM_WIDGET_UNAVAILABLE localization", () => {
    const i18nFiles = [
      { lang: "en", json: enJson },
      { lang: "de", json: deJson },
      { lang: "es", json: esJson },
      { lang: "fr", json: frJson },
      { lang: "it", json: itJson },
      { lang: "nl", json: nlJson },
      { lang: "pt", json: ptJson },
    ];

    it("should be defined and non-empty in all 7 supported language files", () => {
      i18nFiles.forEach(({ lang, json }) => {
        const val = (json as Record<string, string>)[
          "UE_LABEL_CUSTOM_WIDGET_UNAVAILABLE"
        ];
        expect(val)
          .withContext(
            `Missing UE_LABEL_CUSTOM_WIDGET_UNAVAILABLE in ${lang}.json`,
          )
          .toBeDefined();
        expect(val.trim().length)
          .withContext(
            `Empty UE_LABEL_CUSTOM_WIDGET_UNAVAILABLE in ${lang}.json`,
          )
          .toBeGreaterThan(0);
      });
    });
  });

  describe("Custom widget rendering", () => {
    it("should render missing placeholder with translated fallback when custom widget component is unavailable", () => {
      mockWidget.widgetType = "custom:missing-widget";
      mockWidget.id = "custom-1";
      fixture.componentRef.setInput("widget", { ...mockWidget });
      fixture.detectChanges();

      const placeholder = fixture.nativeElement.querySelector(
        ".custom-widget-missing-placeholder",
      );
      expect(placeholder).toBeTruthy();

      const title = placeholder.querySelector("strong");
      expect(title?.textContent?.trim()).toBe("missing-widget");

      const message = placeholder.querySelector("span:not(.material-icons)");
      expect(message?.textContent?.trim()).toBe(
        "UE_LABEL_CUSTOM_WIDGET_UNAVAILABLE",
      );
    });

    it("should render custom widget error message when error is present", () => {
      mockWidget.widgetType = "custom:broken-widget";
      mockWidget.id = "custom-2";
      spyOn(component, "getCustomWidgetError").and.returnValue(
        "Syntax error in template",
      );
      fixture.componentRef.setInput("widget", { ...mockWidget });
      fixture.detectChanges();

      const placeholder = fixture.nativeElement.querySelector(
        ".custom-widget-missing-placeholder",
      );
      expect(placeholder).toBeTruthy();

      const message = placeholder.querySelector("span:not(.material-icons)");
      expect(message?.textContent?.trim()).toBe("Syntax error in template");
    });
  });

  describe("Grid context & crosshair highlighting", () => {
    it("should compute smart widgetLabel for lane-column widgets and default for other widgets", () => {
      expect(component.widgetLabel).toBe("timer");

      const headerWidget = {
        ...mockWidget,
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          isHeaderWidget: true,
          customLabel: "Nick",
        },
      };
      fixture.componentRef.setInput("widget", headerWidget);
      expect(component.widgetLabel).toBe("HEADER · NICK");

      const emptyHeaderWidget = {
        ...mockWidget,
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          isHeaderWidget: true,
        },
      };
      fixture.componentRef.setInput("widget", emptyHeaderWidget);
      expect(component.widgetLabel).toBe("HEADER");

      const laneWidget = {
        ...mockWidget,
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          gridLane: 2,
          columnKey: "lastLapTime",
        },
      };
      fixture.componentRef.setInput("widget", laneWidget);
      expect(component.widgetLabel).toBe("L3 · LAST LAP TIME");

      mockTranslationService.translate.and.callFake(
        (key: string, params?: Record<string, any>) => {
          if (key === "HL_LANE_TAG" && params?.["lane"] != null) {
            return `B${params["lane"]}`;
          }
          return key;
        },
      );
      expect(component.widgetLabel).toBe("B3 · LAST LAP TIME");

      mockTranslationService.translate.and.callFake(
        (key: string, params?: Record<string, any>) => {
          if (key === "HL_LANE_TAG" && params?.["lane"] != null) {
            return `L${params["lane"]}`;
          }
          return key;
        },
      );

      const posWidget = {
        ...mockWidget,
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          bindingMode: "position",
          targetIndex: 0,
          customLabel: "Leader",
        },
      };
      fixture.componentRef.setInput("widget", posWidget);
      expect(component.widgetLabel).toBe("P1 · LEADER");

      const overallPosWidget = {
        ...mockWidget,
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          bindingMode: "overallPosition",
          targetIndex: 0,
          customLabel: "Leader",
        },
      };
      fixture.componentRef.setInput("widget", overallPosWidget);
      expect(component.widgetLabel).toBe("OP1 · LEADER");

      const seedWidget = {
        ...mockWidget,
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          bindingMode: "seed",
          targetIndex: 1,
          customLabel: "Seed Two",
        },
      };
      fixture.componentRef.setInput("widget", seedWidget);
      expect(component.widgetLabel).toBe("S2 · SEED TWO");
    });

    it("should correctly compute isGridMirrored and never mark header widgets as mirrored", () => {
      const mockSession = {
        gridId: "g1",
        sourceLaneIndex: 0,
        mirrorRows: true,
      };
      mockParent.gridSession = () => mockSession;
      mockParent.layout = {
        widgets: [{ id: "master-1", customSettings: { gridId: "g1" } }],
      };
      fixture.componentRef.setInput("parentComponent", { ...mockParent });

      // Master widget (lane 0)
      const masterWidget = {
        id: "master-1",
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          gridLane: 0,
          targetIndex: 0,
        },
      };
      fixture.componentRef.setInput("widget", masterWidget);
      expect(component.isGridMirrored).toBeFalse();

      // Mirrored lane widget (lane 1)
      const mirroredWidget = {
        id: "mirror-1",
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          gridMasterId: "master-1",
          gridLane: 1,
          targetIndex: 1,
        },
      };
      fixture.componentRef.setInput("widget", mirroredWidget);
      expect(component.isGridMirrored).toBeTrue();

      // Header widget: isHeaderWidget is true, gridLane & targetIndex are undefined
      const headerWidget = {
        id: "header-1",
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          gridMasterId: "master-1",
          isHeaderWidget: true,
          showHeader: true,
        },
      };
      fixture.componentRef.setInput("widget", headerWidget);
      expect(component.isGridMirrored).toBeFalse();

      // Disabled mirrorRows
      const nonMirroredRowWidget = {
        id: "row-1",
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          gridLane: 1,
          mirrorRows: false,
        },
      };
      fixture.componentRef.setInput("widget", nonMirroredRowWidget);
      expect(component.isGridMirrored).toBeFalse();

      // Inactive grid session (null) should never report mirrored even if gridMasterId exists
      mockParent.gridSession = () => null;
      fixture.componentRef.setInput("parentComponent", { ...mockParent });
      fixture.componentRef.setInput("widget", mirroredWidget);
      expect(component.isGridMirrored).toBeFalse();

      // Session for a different grid should never report mirrored
      mockParent.gridSession = () => ({
        gridId: "g-different",
        sourceLaneIndex: 0,
        mirrorRows: true,
      });
      fixture.componentRef.setInput("parentComponent", { ...mockParent });
      fixture.componentRef.setInput("widget", mirroredWidget);
      expect(component.isGridMirrored).toBeFalse();
    });

    it("should redirect bringToFront to masterId for mirrored child rows even when gridSession is null", () => {
      mockParent.gridSession = () => null;
      mockParent.hasWidgetId = (id: string) => id === "master-1";
      mockParent.layout = {
        widgets: [{ id: "master-1", customSettings: { gridId: "g1" } }],
      };
      fixture.componentRef.setInput("parentComponent", { ...mockParent });

      const mirroredWidget = {
        id: "mirror-1",
        widgetType: "lane-column",
        customSettings: {
          gridId: "g1",
          gridMasterId: "master-1",
          gridLane: 1,
          targetIndex: 1,
        },
      };
      fixture.componentRef.setInput("widget", mirroredWidget);

      component.bringToFront();
      expect(mockParent.bringToFront).toHaveBeenCalledWith("master-1");
    });

    it("should correctly compute isSameGridColumn and isSameGridRow", () => {
      const myColWidget = {
        id: "w-col-1",
        widgetType: "lane-column",
        x: 10,
        y: 10,
        width: 100,
        height: 50,
        zIndex: 1,
        customSettings: {
          gridId: "g1",
          columnKey: "driver.nickname",
          gridLane: 1,
        },
      };
      fixture.componentRef.setInput("widget", myColWidget);

      mockParent.isLayoutCustomizing = true;
      mockParent.selectedWidget = {
        id: "w-col-2",
        customSettings: {
          gridId: "g1",
          columnKey: "driver.nickname",
          gridLane: 2,
        },
      };
      fixture.componentRef.setInput("parentComponent", { ...mockParent });

      // Same columnKey, different lane -> same column = true, same row = false
      expect(component.isSameGridColumn).toBeTrue();
      expect(component.isSameGridRow).toBeFalse();

      // Same lane, different column -> same column = false, same row = true
      mockParent.selectedWidget = {
        id: "w-col-3",
        customSettings: {
          gridId: "g1",
          columnKey: "lapTime",
          gridLane: 1,
        },
      };
      fixture.componentRef.setInput("parentComponent", { ...mockParent });
      expect(component.isSameGridColumn).toBeFalse();
      expect(component.isSameGridRow).toBeTrue();

      // Selected widget itself -> neither column nor row crosshair
      fixture.componentRef.setInput("selectedWidgetId", "w-col-1");
      expect(component.isSameGridColumn).toBeFalse();
      expect(component.isSameGridRow).toBeFalse();
    });
  });

  describe("Grid Standings Animation", () => {
    beforeEach(() => {
      LaneGridAnimationHelper.reset();
      jasmine.clock().install();
      fixture.componentRef.setInput("isCustomizing", false);
    });

    afterEach(() => {
      jasmine.clock().uninstall();
      LaneGridAnimationHelper.reset();
    });

    it("should animate widget into new position when standings change in position mode", async () => {
      const gridWidget: AbsoluteWidgetNode = {
        id: "w-grid-row0",
        widgetType: "lane-column",
        x: 100,
        y: 200,
        width: 150,
        height: 50,
        zIndex: 100,
        customSettings: {
          gridId: "grid-anim-test",
          gridLane: 0,
          targetIndex: 0,
          bindingMode: "position",
          columnKey: "driver.name",
        },
      };

      const parentMock = {
        heat: { objectId: "heat-100" },
        driverRankings: new Map([
          ["driver-a", 1],
          ["driver-b", 2],
        ]),
        heatDrivers: [
          { objectId: "driver-a", laneIndex: 0 },
          { objectId: "driver-b", laneIndex: 1 },
        ],
      };

      // Record baseline position for driver-b at row 1 (y=260)
      const siblingRow1: AbsoluteWidgetNode = {
        ...gridWidget,
        id: "w-grid-row1",
        y: 260,
        customSettings: {
          ...gridWidget.customSettings,
          gridLane: 1,
          targetIndex: 1,
        },
      };
      LaneGridAnimationHelper.recordPosition(
        siblingRow1,
        "driver-b",
        "heat-100",
      );
      await Promise.resolve();

      fixture.componentRef.setInput("widget", gridWidget);
      fixture.componentRef.setInput("parentComponent", parentMock);
      fixture.detectChanges();

      // Initially, widget was at row 0 with driver-a. No animation yet.
      expect(component.isGridAnimating).toBeFalse();

      // Now driver-b takes 1st place!
      parentMock.driverRankings.set("driver-b", 1);
      parentMock.driverRankings.set("driver-a", 2);
      fixture.componentRef.setInput("parentComponent", { ...parentMock });
      fixture.detectChanges();

      // Driver changed from driver-a to driver-b (who was at y=260)
      // DeltaY = 260 - 200 = 60px. isGridAnimating should be true!
      expect(component.isGridAnimating).toBeTrue();
      const el = component.wrapperRef()?.nativeElement;
      expect(el?.classList.contains("grid-animating")).toBeTrue();
      expect(component.computedZIndex).toBe(100);
      expect(el?.style.zIndex).toBe("1100");

      // Advance clock by 300ms
      jasmine.clock().tick(300);
      expect(component.isGridAnimating).toBeFalse();
      expect(el?.classList.contains("grid-animating")).toBeFalse();
      expect(component.computedZIndex).toBe(100);
      expect(el?.style.zIndex).toBe("");
    });

    it("should preserve relative z-index hierarchy between adjacent grid columns while animating", async () => {
      // Simulate two overlapping adjacent columns: TotalTime (zIndex 620) and Gap (zIndex 617)
      const totalTimeWidget: AbsoluteWidgetNode = {
        id: "w-tt-0",
        widgetType: "lane-column",
        x: 100,
        y: 200,
        width: 115,
        height: 50,
        zIndex: 620,
        customSettings: {
          gridId: "grid-z-test",
          gridLane: 0,
          targetIndex: 0,
          bindingMode: "overallPosition",
          columnKey: "overallTotalTime",
        },
      };

      const gapWidget: AbsoluteWidgetNode = {
        id: "w-gap-0",
        widgetType: "lane-column",
        x: 202,
        y: 200,
        width: 110,
        height: 50,
        zIndex: 617,
        customSettings: {
          gridId: "grid-z-test",
          gridLane: 0,
          targetIndex: 0,
          bindingMode: "overallPosition",
          columnKey: "overallGap",
        },
      };

      fixture.componentRef.setInput("widget", totalTimeWidget);
      fixture.detectChanges();
      const elTT = component.wrapperRef()?.nativeElement;
      const restTT = component.computedZIndex;
      expect(restTT).toBe(620);

      // TotalTime animating
      (component as any).applyShiftAnimation(0, 50);
      const animTTZ = Number(elTT?.style.zIndex);
      expect(animTTZ).toBe(1620);

      // Gap at rest vs animating
      fixture.componentRef.setInput("widget", gapWidget);
      fixture.detectChanges();
      const elGap = component.wrapperRef()?.nativeElement;
      const restGap = component.computedZIndex;
      expect(restGap).toBe(617);

      (component as any).applyShiftAnimation(0, 50);
      const animGapZ = Number(elGap?.style.zIndex);
      expect(animGapZ).toBe(1617);

      // Relative order is preserved: TotalTime stays above Gap in both states
      expect(restTT).toBeGreaterThan(restGap);
      expect(animTTZ).toBeGreaterThan(animGapZ);

      // After animation completes, style.zIndex is cleared
      jasmine.clock().tick(300);
      expect(elGap?.style.zIndex).toBe("");
    });

    it("should not animate in lane binding mode", () => {
      const laneWidget: AbsoluteWidgetNode = {
        id: "w-lane-0",
        widgetType: "lane-column",
        x: 100,
        y: 200,
        width: 150,
        height: 50,
        zIndex: 100,
        customSettings: {
          gridId: "grid-anim-test",
          gridLane: 0,
          targetIndex: 0,
          bindingMode: "lane",
          columnKey: "driver.name",
        },
      };

      const parentMock = {
        heat: { objectId: "heat-100" },
        driverRankings: new Map([["driver-a", 1]]),
        heatDrivers: [{ objectId: "driver-a", laneIndex: 0 }],
      };

      fixture.componentRef.setInput("widget", laneWidget);
      fixture.componentRef.setInput("parentComponent", parentMock);
      fixture.detectChanges();

      expect(component.isGridAnimating).toBeFalse();
    });

    it("should not animate when isCustomizing is true", () => {
      const gridWidget: AbsoluteWidgetNode = {
        id: "w-grid-0",
        widgetType: "lane-column",
        x: 100,
        y: 200,
        width: 150,
        height: 50,
        zIndex: 100,
        customSettings: {
          gridId: "grid-anim-test",
          gridLane: 0,
          targetIndex: 0,
          bindingMode: "position",
          columnKey: "driver.name",
        },
      };

      const parentMock = {
        heat: { objectId: "heat-100" },
        driverRankings: new Map([["driver-a", 1]]),
        heatDrivers: [{ objectId: "driver-a", laneIndex: 0 }],
      };

      fixture.componentRef.setInput("isCustomizing", true);
      fixture.componentRef.setInput("widget", gridWidget);
      fixture.componentRef.setInput("parentComponent", parentMock);
      fixture.detectChanges();

      expect(component.isGridAnimating).toBeFalse();
    });

    it("should animate custom widget in grid when position rank changes", async () => {
      const customWidget0: AbsoluteWidgetNode = {
        id: "w-c0",
        widgetType: "custom:gauge" as any,
        x: 100,
        y: 200,
        width: 150,
        height: 50,
        zIndex: 100,
        customSettings: {
          gridId: "grid-anim-test",
          gridLane: 0,
          targetIndex: 0,
          bindingMode: "position",
        },
      };

      const customWidget1: AbsoluteWidgetNode = {
        id: "w-c1",
        widgetType: "custom:gauge" as any,
        x: 100,
        y: 260,
        width: 150,
        height: 50,
        zIndex: 100,
        customSettings: {
          gridId: "grid-anim-test",
          gridLane: 1,
          targetIndex: 1,
          bindingMode: "position",
        },
      };

      const parentMock = {
        heat: { objectId: "heat-100" },
        driverRankings: new Map([
          ["driver-a", 1],
          ["driver-b", 2],
        ]),
        heatDrivers: [
          { objectId: "driver-a", laneIndex: 0 },
          { objectId: "driver-b", laneIndex: 1 },
        ],
      };

      LaneGridAnimationHelper.recordPosition(
        customWidget0,
        "driver-a",
        "heat-100",
      );
      LaneGridAnimationHelper.recordPosition(
        customWidget1,
        "driver-b",
        "heat-100",
      );
      await Promise.resolve();

      fixture.componentRef.setInput("isCustomizing", false);
      fixture.componentRef.setInput("widget", customWidget0);
      fixture.componentRef.setInput("parentComponent", parentMock);
      fixture.detectChanges();

      expect(component.isGridAnimating).toBeFalse();

      parentMock.driverRankings.set("driver-b", 1);
      parentMock.driverRankings.set("driver-a", 2);
      fixture.componentRef.setInput("parentComponent", { ...parentMock });
      fixture.detectChanges();

      expect(component.isGridAnimating).toBeTrue();
      jasmine.clock().tick(300);
      expect(component.isGridAnimating).toBeFalse();
    });

    it("should compute auto-calculated flags and display correct resize handles", () => {
      mockParent.gridSession = () => ({
        gridId: "grid-test",
        sourceLaneIndex: 0,
      });
      const vertWidget: AbsoluteWidgetNode = {
        id: "w-vert",
        widgetType: "lane-column",
        x: 100,
        y: 200,
        width: 150,
        height: 50,
        zIndex: 100,
        customSettings: {
          gridId: "grid-test",
          gridLane: 0,
          gridDirection: "vertical",
        },
      };

      fixture.componentRef.setInput("isCustomizing", true);
      fixture.componentRef.setInput("widget", vertWidget);
      fixture.detectChanges();

      expect(component.isHeightAutoCalculated).toBeTrue();
      expect(component.isWidthAutoCalculated).toBeFalse();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector(".resize-handle.e")).toBeTruthy();
      expect(el.querySelector(".resize-handle.w")).toBeTruthy();
      expect(el.querySelector(".resize-handle.n")).toBeNull();
      expect(el.querySelector(".resize-handle.s")).toBeNull();

      const horizWidget: AbsoluteWidgetNode = {
        ...vertWidget,
        id: "w-horiz",
        customSettings: {
          gridId: "grid-test",
          gridLane: 0,
          gridDirection: "horizontal",
        },
      };

      fixture.componentRef.setInput("widget", horizWidget);
      fixture.detectChanges();

      expect(component.isHeightAutoCalculated).toBeFalse();
      expect(component.isWidthAutoCalculated).toBeTrue();
      expect(el.querySelector(".resize-handle.n")).toBeTruthy();
      expect(el.querySelector(".resize-handle.s")).toBeTruthy();
      expect(el.querySelector(".resize-handle.e")).toBeNull();
      expect(el.querySelector(".resize-handle.w")).toBeNull();

      const noMirrorWidget: AbsoluteWidgetNode = {
        ...vertWidget,
        id: "w-nomirror",
        customSettings: {
          gridId: "grid-test",
          gridLane: 0,
          gridDirection: "vertical",
          mirrorRows: false,
        },
      };
      fixture.componentRef.setInput("widget", noMirrorWidget);
      fixture.detectChanges();
      expect(component.isHeightAutoCalculated).toBeFalse();
      expect(component.isWidthAutoCalculated).toBeFalse();
    });

    it("should correctly determine shouldRenderAsLaneColumn", () => {
      expect(
        component.shouldRenderAsLaneColumn({
          id: "w1",
          widgetType: "lane-column",
        } as any),
      ).toBeTrue();

      expect(
        component.shouldRenderAsLaneColumn({
          id: "w1b",
          widgetType: "last-lap-time-indicator",
        } as any),
      ).toBeTrue();

      expect(
        component.shouldRenderAsLaneColumn({
          id: "w1c",
          widgetType: "overall-last-lap-time-indicator",
        } as any),
      ).toBeTrue();

      expect(
        component.shouldRenderAsLaneColumn({
          id: "w2",
          widgetType: "timer",
        } as any),
      ).toBeFalse();

      // Custom widget without grid/insets
      expect(
        component.shouldRenderAsLaneColumn({
          id: "w3",
          widgetType: "custom:gauge" as any,
          customSettings: {},
        } as any),
      ).toBeFalse();

      // Custom widget with insets
      expect(
        component.shouldRenderAsLaneColumn({
          id: "w4",
          widgetType: "custom:gauge" as any,
          customSettings: {
            insets: { "top-right": "bestLapTime" },
          },
        } as any),
      ).toBeTrue();

      // Custom widget with gridId
      expect(
        component.shouldRenderAsLaneColumn({
          id: "w5",
          widgetType: "custom:gauge" as any,
          customSettings: {
            gridId: "grid-123",
          },
        } as any),
      ).toBeTrue();

      // Custom widget with bindingMode
      expect(
        component.shouldRenderAsLaneColumn({
          id: "w6",
          widgetType: "custom:gauge" as any,
          customSettings: {
            bindingMode: "position",
          },
        } as any),
      ).toBeTrue();
    });

    it("should prevent modification of grid cells and headers before grid is selected", () => {
      mockParent.gridSession = () => null;

      const gridCellWidget: AbsoluteWidgetNode = {
        id: "w-cell-0",
        widgetType: "lane-column",
        x: 100,
        y: 200,
        width: 150,
        height: 50,
        zIndex: 100,
        customSettings: {
          gridId: "grid-unselected",
          gridLane: 0,
        },
      };

      fixture.componentRef.setInput("isCustomizing", true);
      fixture.componentRef.setInput("widget", gridCellWidget);
      fixture.detectChanges();

      expect(component.isWidgetInGrid).toBeTrue();
      expect(component.isGridSelected).toBeFalse();
      expect(component.canModifyWidget).toBeFalse();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector(".customizing-widget-overlay")).toBeNull();
      expect(el.querySelector(".resize-handle")).toBeNull();
      expect(
        el.querySelector(".widget-wrapper.grid-cell-unselected"),
      ).toBeTruthy();

      // Attempts to drag, resize, or remove when unselected should be blocked
      const mockEvent = new PointerEvent("pointerdown", {
        clientX: 100,
        clientY: 200,
      });
      component.onDragStart(mockEvent);
      expect(gridCellWidget.x).toBe(100);

      component.onResizeStart(mockEvent, "e");
      expect(gridCellWidget.width).toBe(150);

      component.removeWidget(mockEvent);
      expect(mockParent.removeWidget).not.toHaveBeenCalled();

      // Now select the grid
      mockParent.gridSession = () => ({
        gridId: "grid-unselected",
        sourceLaneIndex: 0,
        mirrorRows: true,
      });
      fixture.detectChanges();

      expect(component.isGridSelected).toBeTrue();
      expect(component.canModifyWidget).toBeTrue();
      expect(el.querySelector(".customizing-widget-overlay")).toBeTruthy();
      expect(el.querySelector(".resize-handle")).toBeTruthy();
      expect(
        el.querySelector(".widget-wrapper.grid-cell-unselected"),
      ).toBeNull();
    });

    it("should prevent modification of column headers before grid is selected and allow when selected", () => {
      mockParent.gridSession = () => null;

      const headerWidget: AbsoluteWidgetNode = {
        id: "w-header-col1",
        widgetType: "lane-column",
        x: 100,
        y: 50,
        width: 150,
        height: 36,
        zIndex: 105,
        customSettings: {
          gridId: "grid-header-test",
          isHeaderWidget: true,
          gridMasterId: "master-col1",
        },
      };

      fixture.componentRef.setInput("isCustomizing", true);
      fixture.componentRef.setInput("widget", headerWidget);
      fixture.detectChanges();

      expect(component.isWidgetInGrid).toBeTrue();
      expect(component.isGridSelected).toBeFalse();
      expect(component.canModifyWidget).toBeFalse();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector(".customizing-widget-overlay")).toBeNull();
      expect(el.querySelector(".resize-handle")).toBeNull();

      // Selecting the grid enables header modifications and calls onMasterWidgetModified on drag/resize
      mockParent.gridSession = () => ({
        gridId: "grid-header-test",
        sourceLaneIndex: 0,
      });
      mockParent.onMasterWidgetModified = jasmine.createSpy(
        "onMasterWidgetModified",
      );
      fixture.detectChanges();

      expect(component.isGridSelected).toBeTrue();
      expect(component.canModifyWidget).toBeTrue();
      expect(el.querySelector(".customizing-widget-overlay")).toBeTruthy();

      // Trigger drag and pointerup
      const pointerEvent = new PointerEvent("pointerdown", {
        clientX: 100,
        clientY: 50,
      });
      component.onDragStart(pointerEvent);
      document.dispatchEvent(
        new PointerEvent("pointermove", { clientX: 110, clientY: 60 }),
      );
      document.dispatchEvent(new PointerEvent("pointerup"));

      expect(mockParent.onMasterWidgetModified).toHaveBeenCalledWith(
        headerWidget,
      );
    });

    it("should correctly determine isFuelWidgetHidden based on fuel options and parent status", () => {
      const fuelWidget: AbsoluteWidgetNode = {
        id: "fuel-gauge",
        widgetType: "progress-gauge",
        x: 10,
        y: 10,
        width: 100,
        height: 50,
        zIndex: 1,
        customSettings: {
          gaugeType: "fuel",
        },
      };

      fixture.componentRef.setInput("widget", fuelWidget);
      fixture.componentRef.setInput("isCustomizing", false);

      // When parent.isFuelRace is true
      mockParent.isFuelRace = true;
      expect(component.isFuelWidgetHidden).toBeFalse();

      // When parent.isFuelRace is false
      mockParent.isFuelRace = false;
      expect(component.isFuelWidgetHidden).toBeTrue();

      // When customizing or in editor mode, never hidden
      fixture.componentRef.setInput("isCustomizing", true);
      expect(component.isFuelWidgetHidden).toBeFalse();

      fixture.componentRef.setInput("isCustomizing", false);
      mockParent.isLayoutCustomizing = true;
      expect(component.isFuelWidgetHidden).toBeFalse();
      mockParent.isLayoutCustomizing = false;

      // Fallback to parent.race when isFuelRace property is undefined
      delete mockParent.isFuelRace;
      mockParent.race = {
        fuel_options: { enabled: true },
      };
      expect(component.isFuelWidgetHidden).toBeFalse();

      mockParent.race = {
        fuel_options: { enabled: false },
      };
      expect(component.isFuelWidgetHidden).toBeTrue();
    });

    it("should resolve border styles and set border css variables and classes", () => {
      // Default timer widget has border enabled
      expect(component.borderStyles.borderStyle).toBe("solid");
      expect(component.borderStyles.borderColor).toBe("#dddddd");
      expect(component.hasWidgetBorder).toBeTrue();

      fixture.detectChanges();
      const wrapperEl = fixture.nativeElement.querySelector(".widget-wrapper");
      expect(wrapperEl.classList.contains("has-widget-border")).toBeTrue();
      expect(wrapperEl.classList.contains("no-widget-border")).toBeFalse();
      expect(wrapperEl.style.getPropertyValue("--widget-border-style")).toBe(
        "solid",
      );
      expect(wrapperEl.style.getPropertyValue("--widget-border-color")).toBe(
        "#dddddd",
      );
      expect(wrapperEl.style.getPropertyValue("--widget-border-width")).toBe(
        "2px",
      );
      expect(wrapperEl.style.getPropertyValue("--widget-border-radius")).toBe(
        "8px",
      );

      // Custom border settings disabling border
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        customSettings: {
          showBorder: false,
          borderStyle: "dashed",
          borderColor: "#ff0000",
          borderWidth: 4,
          borderRadius: 16,
        },
      });
      fixture.detectChanges();
      expect(component.hasWidgetBorder).toBeFalse();
      expect(component.borderStyles.borderStyle).toBe("none");
      expect(wrapperEl.classList.contains("no-widget-border")).toBeTrue();
      expect(wrapperEl.classList.contains("has-widget-border")).toBeFalse();

      // Custom border settings enabling border
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        customSettings: {
          showBorder: true,
          borderStyle: "dashed",
          borderColor: "#ff0000",
          borderWidth: 4,
          borderRadius: 16,
        },
      });
      fixture.detectChanges();
      expect(component.hasWidgetBorder).toBeTrue();
      expect(component.borderStyles.borderStyle).toBe("dashed");
      expect(component.borderStyles.borderColor).toBe("#ff0000");
      expect(wrapperEl.classList.contains("has-widget-border")).toBeTrue();
      expect(wrapperEl.style.getPropertyValue("--widget-border-style")).toBe(
        "dashed",
      );
      expect(wrapperEl.style.getPropertyValue("--widget-border-color")).toBe(
        "#ff0000",
      );
      expect(wrapperEl.style.getPropertyValue("--widget-border-width")).toBe(
        "4px",
      );
      expect(wrapperEl.style.getPropertyValue("--widget-border-radius")).toBe(
        "16px",
      );
    });

    it("applies custom timer status font sizes even when scaleMode is auto", () => {
      mockParent.autoStatusLabel = "RD_AUTO_STARTING";
      mockParent.isWarmup = true;
      mockParent.isCooldown = false;
      fixture.componentRef.setInput("isCustomizing", false);
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "timer",
        width: 420,
        height: 220,
        scaleMode: "auto",
        customSettings: {
          autoStartingFontSize: 34,
          warmupFontSize: 29,
        },
      });
      fixture.detectChanges();

      const statusEl = fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement;
      const warmupEl = fixture.nativeElement.querySelector(
        ".warmup-label",
      ) as HTMLElement;
      expect(statusEl).not.toBeNull();
      expect(warmupEl).not.toBeNull();
      expect(getComputedStyle(statusEl).fontSize).toBe("34px");
      expect(getComputedStyle(warmupEl).fontSize).toBe("29px");

      mockParent.autoStatusLabel = "RD_AUTO_ADVANCING";
      mockParent.isWarmup = false;
      mockParent.isCooldown = true;
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "timer",
        width: 420,
        height: 220,
        scaleMode: "auto",
        customSettings: {
          autoAdvancingFontSize: 41,
          cooldownFontSize: 25,
        },
      });
      fixture.detectChanges();

      const advancingEl = fixture.nativeElement.querySelector(
        ".status-label",
      ) as HTMLElement;
      const cooldownEl = fixture.nativeElement.querySelector(
        ".cooldown-label",
      ) as HTMLElement;
      expect(getComputedStyle(advancingEl).fontSize).toBe("41px");
      expect(getComputedStyle(cooldownEl).fontSize).toBe("25px");
    });
  });
});
