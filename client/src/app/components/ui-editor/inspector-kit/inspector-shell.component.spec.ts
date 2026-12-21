import { Component } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import { WIDGET_SCHEMAS } from "@app/components/ui-editor/inspector-schemas/widget-schemas";
import { DataService } from "@app/data.service";
import { FontService } from "@app/services/font.service";

import { resetInspectorFormMemory } from "./inspector-form.component";
import {
  InspectorShellComponent,
  PANEL_THEME_STORAGE_KEY,
  readPanelTheme,
} from "./inspector-shell.component";

@Component({
  standalone: true,
  imports: [InspectorShellComponent],
  template: `
    <app-inspector-shell
      [widget]="widget"
      [schema]="schema"
      [customUi]="customUi"
      [availableColumns]="availableColumns"
      displayName="Records"
      typeLabelKey="UE_WIDGET_TYPE_RECORDS"
      (widgetChange)="changes = changes + 1; changedWidget = $event"
      (widgetLiveChange)="
        liveChanges = liveChanges + 1; liveChangedWidget = $event
      "
      (inputFocus)="focused = focused + 1"
      (inputBlur)="blurred = blurred + 1"
      (deleteWidget)="deleted = true"
      (previous)="moves.push(-1)"
      (next)="moves.push(1)"
      (undo)="undone = true"
    >
      <div class="legacy-marker">old inspector</div>
    </app-inspector-shell>
  `,
})
class HostComponent {
  widget: any = {
    id: "w1",
    widgetType: "records",
    x: 0,
    y: 0,
    width: 300,
    height: 200,
    customSettings: {
      showRaceRecordLap: true,
      showRaceRecordScore: true,
      showCurrentRaceBest: true,
      showHeatBest: true,
      headerFontFamily: "",
      headerFontSize: 17,
      headerTextColor: "",
      valueFontFamily: "",
      valueFontSize: 19,
      valueTextColor: "",
      backgroundColor: "",
      showBorder: true,
      borderStyle: "solid",
      borderColor: "#ffffff",
      borderWidth: 1,
      borderRadius: 6,
    },
  };
  schema: any = WIDGET_SCHEMAS["records"];
  customUi: any = null;
  availableColumns: { key: string; label: string }[] = [];
  changes = 0;
  changedWidget: any = null;
  liveChanges = 0;
  liveChangedWidget: any = null;
  focused = 0;
  blurred = 0;
  deleted = false;
  undone = false;
  moves: number[] = [];
}

describe("InspectorShellComponent", () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  beforeEach(async () => {
    resetInspectorFormMemory();
    try {
      localStorage.removeItem(PANEL_THEME_STORAGE_KEY);
    } catch {
      // ignore
    }
    const dataSpy = jasmine.createSpyObj("DataService", [
      "listAssets",
      "getServerUrl",
    ]);
    dataSpy.listAssets.and.returnValue(of([]));
    dataSpy.getServerUrl.and.returnValue("http://localhost");
    const fontSpy = jasmine.createSpyObj("FontService", ["loadLocalFonts"], {
      availableFonts: () => ["Inter"],
    });
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        { provide: FontService, useValue: fontSpy },
        { provide: DataService, useValue: dataSpy },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    try {
      localStorage.removeItem(PANEL_THEME_STORAGE_KEY);
    } catch {
      // ignore
    }
  });

  const q = (sel: string) =>
    fixture.nativeElement.querySelector(sel) as HTMLElement | null;

  it("starts yellow and stores the dark choice", () => {
    expect(q(".kit-panel")!.getAttribute("data-panel-theme")).toBe("yellow");
    q("#kit-theme-toggle")!.click();
    fixture.detectChanges();
    expect(q(".kit-panel")!.getAttribute("data-panel-theme")).toBe("dark");
    expect(localStorage.getItem(PANEL_THEME_STORAGE_KEY)).toBe("dark");
    expect(readPanelTheme()).toBe("dark");
  });

  it("reads yellow for anything that isn't 'dark'", () => {
    localStorage.setItem(PANEL_THEME_STORAGE_KEY, "purple");
    expect(readPanelTheme()).toBe("yellow");
  });

  it("shows the widget name, the new form and not the old inspector", () => {
    expect(q(".inspector-widget-subtitle")!.textContent!.trim()).toBe(
      "Records",
    );
    expect(q("app-inspector-form")).not.toBeNull();
    expect(q(".legacy-marker")).toBeNull();
    expect(q("#kit-search")).not.toBeNull();
  });

  it("shows the old inspector as 'All settings' for widgets without a schema", () => {
    host.schema = null;
    fixture.detectChanges();
    expect(q("app-inspector-form")).toBeNull();
    expect(q(".kit-folder-legacy .legacy-marker")!.textContent).toContain(
      "old inspector",
    );
    expect(q("#kit-search")).toBeNull();
  });

  it("runs the schema's onOpen once per selected widget and saves what it changed", () => {
    let runs = 0;
    host.schema = {
      ...WIDGET_SCHEMAS["records"],
      onOpen: (s: Record<string, any>) => {
        runs++;
        s["migrated"] = true;
        return true;
      },
    };
    host.widget = { ...host.widget, id: "w9" };
    fixture.detectChanges();
    expect(runs).toBe(1);
    expect(host.changes).toBe(1);
    expect(host.changedWidget.customSettings.migrated).toBeTrue();
    // the same widget again (e.g. a fresh copy after a save): no second run
    host.widget = { ...host.widget };
    fixture.detectChanges();
    expect(runs).toBe(1);
  });

  it("stores a change for a widget created without customSettings", () => {
    // Regression: Branding Image and QR Code have no customSettings, and the
    // form silently dropped every change.
    host.widget = {
      id: "w2",
      widgetType: "qr",
      x: 0,
      y: 0,
      width: 200,
      height: 200,
    };
    host.schema = WIDGET_SCHEMAS["qr"];
    fixture.detectChanges();
    q("#kit-folder-frame")!.click();
    fixture.detectChanges();
    (q("#kit-showBorder") as HTMLButtonElement).click();
    expect(host.changes).toBe(1);
    // QR has the panel card defaults: the border starts on, one click turns it off
    expect(host.changedWidget.customSettings.showBorder).toBe(false);
  });

  it("passes changes, delete and previous/next up to the editor", () => {
    (q("#kit-showHeatBest") as HTMLButtonElement).click();
    q(".inspector-delete-btn")!.click();
    q("#kit-prev-widget")!.click();
    q("#kit-next-widget")!.click();
    expect(host.changes).toBe(1);
    expect(host.changedWidget).toBe(host.widget);
    expect(host.widget.customSettings.showHeatBest).toBeFalse();
    expect(host.deleted).toBeTrue();
    expect(host.moves).toEqual([-1, 1]);
  });

  it("doesn't save the widget again when a typed position bubbles its native change event", () => {
    // Regression: an output named `change` also caught the input's own DOM
    // `change` event, which saved the stale widget copy over the new X.
    q("#kit-folder-layout")!.click();
    fixture.detectChanges();
    const x = q("#kit-position-0") as HTMLInputElement;
    x.value = "120";
    x.dispatchEvent(new Event("change", { bubbles: true }));
    expect(host.changes).toBe(0);
  });

  it("counts changed settings on the Changed chip and filters on it", () => {
    host.widget.customSettings.showHeatBest = false;
    host.widget.customSettings.borderWidth = 4;
    fixture.detectChanges();
    expect(q(".kit-chip-count")!.textContent!.trim()).toBe("2");
    q("#kit-only-changed")!.click();
    fixture.detectChanges();
    const fields = Array.from(
      fixture.nativeElement.querySelectorAll("[data-field]"),
    ).map((e: any) => e.dataset.field);
    expect(fields).toEqual(["showHeatBest", "borderWidth"]);
  });

  it("offers Undo after a reset and passes it to the editor", () => {
    host.widget.customSettings.showHeatBest = false;
    fixture.detectChanges();
    (
      q('[data-field="showHeatBest"] [data-reset]') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(q(".kit-toast")).not.toBeNull();
    (q(".kit-toast-undo") as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.undone).toBeTrue();
    expect(q(".kit-toast")).toBeNull();
  });

  it("filters with search and shows a message when nothing matches", () => {
    const input = q("#kit-search") as HTMLInputElement;
    input.value = "zzzz";
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(q(".kit-empty")).not.toBeNull();
  });

  it("jumps to search with '/' and clears it with Esc", () => {
    const input = q("#kit-search") as HTMLInputElement;
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "/" }));
    expect(document.activeElement).toBe(input);
    input.value = "font";
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    fixture.detectChanges();
    expect(input.value).toBe("");
  });

  it("opens image selection modal without trapping fixed positioning inside the inspector panel", () => {
    host.schema = WIDGET_SCHEMAS["image"];
    host.widget = {
      id: "img-1",
      widgetType: "image",
      x: 0,
      y: 0,
      width: 300,
      height: 200,
      customSettings: {
        imageUrl: "",
      },
    };
    fixture.detectChanges();

    const preview = q(".image-preview") as HTMLElement;
    expect(preview).not.toBeNull();
    preview.click();
    fixture.detectChanges();

    const panel = q(".widget-inspector-panel.kit-panel") as HTMLElement;
    const backdrop = q(".modal-backdrop") as HTMLElement;
    expect(panel).not.toBeNull();
    expect(backdrop).not.toBeNull();

    const panelStyle = getComputedStyle(panel);
    const backdropStyle = getComputedStyle(backdrop);
    expect(panelStyle.backdropFilter).toBe("none");
    expect(panelStyle.overflow).toBe("visible");
    expect(panelStyle.zIndex).toBe("200000");
    expect(backdropStyle.position).toBe("fixed");
    expect(backdropStyle.zIndex).toBe("200000");
  });

  it("forwards live text input, focus, and blur outputs from inspector form", () => {
    host.schema = WIDGET_SCHEMAS["heat-info"];
    host.widget = {
      id: "hi-1",
      widgetType: "heat-info",
      x: 0,
      y: 0,
      width: 240,
      height: 80,
      customSettings: {
        showLabel: true,
        customLabel: "",
      },
    };
    fixture.detectChanges();

    const input = q("#kit-customLabel") as HTMLInputElement;
    expect(input).not.toBeNull();
    input.dispatchEvent(new Event("focus"));
    input.value = "Stage";
    input.dispatchEvent(new Event("input"));
    input.dispatchEvent(new Event("blur"));

    expect(host.focused).toBe(1);
    expect(host.liveChanges).toBe(1);
    expect(host.liveChangedWidget).toBe(host.widget);
    expect(host.widget.customSettings.customLabel).toBe("Stage");
    expect(host.changes).toBe(0);
    expect(host.blurred).toBe(1);
  });

  it("applies high-contrast theme tokens to Menu Bar WindowsMenuInspectorComponent in yellow and dark themes", () => {
    host.schema = WIDGET_SCHEMAS["menu-bar"];
    host.widget = {
      id: "menu-1",
      widgetType: "menu-bar",
      x: 0,
      y: 0,
      width: 1920,
      height: 54,
      customSettings: {
        showWindows: true,
      },
    };
    fixture.detectChanges();

    const subtitle = q(".windows-menu-subtitle")!;
    const separatorLabel = q(".windows-menu-separator-label")!;
    const labelInput = q(".windows-menu-label-input") as HTMLInputElement;
    const actionBtn = q(".windows-menu-actions .ghost-icon-btn")!;
    const dangerBtn = q(".windows-menu-header .ghost-danger-btn")!;

    expect(subtitle).not.toBeNull();
    expect(separatorLabel).not.toBeNull();
    expect(labelInput).not.toBeNull();
    expect(actionBtn).not.toBeNull();
    expect(dangerBtn).not.toBeNull();

    // Yellow theme: dark text/icons on yellow/light-input surfaces (never white on yellow)
    expect(getComputedStyle(subtitle).color).toBe("rgb(74, 63, 0)");
    expect(getComputedStyle(separatorLabel).color).toBe("rgb(74, 63, 0)");
    expect(getComputedStyle(labelInput).color).toBe("rgb(0, 0, 0)");
    expect(getComputedStyle(labelInput).backgroundColor).toBe(
      "rgba(255, 255, 255, 0.92)",
    );
    expect(getComputedStyle(actionBtn).color).toBe("rgb(0, 0, 0)");
    expect(getComputedStyle(dangerBtn).color).toBe("rgb(185, 28, 28)");

    // Switch to dark theme
    q("#kit-theme-toggle")!.click();
    fixture.detectChanges();

    expect(getComputedStyle(subtitle).color).toBe("rgb(124, 138, 160)");
    expect(getComputedStyle(separatorLabel).color).toBe("rgb(124, 138, 160)");
    expect(getComputedStyle(labelInput).color).toBe("rgb(248, 250, 252)");
    expect(getComputedStyle(actionBtn).color).toBe("rgb(203, 213, 225)");
    expect(getComputedStyle(dangerBtn).color).toBe("rgb(239, 68, 68)");
  });

  it("applies high-contrast theme tokens to ImageSelectorComponent empty drop hint in yellow and dark themes", () => {
    host.schema = WIDGET_SCHEMAS["image"];
    host.widget = {
      id: "img-empty",
      widgetType: "image",
      x: 0,
      y: 0,
      width: 300,
      height: 200,
      customSettings: {
        imageUrl: "",
      },
    };
    fixture.detectChanges();

    const dropHint = q("app-image-selector .drop-hint")!;
    expect(dropHint).not.toBeNull();
    expect(getComputedStyle(dropHint).color).toBe("rgb(74, 63, 0)");

    q("#kit-theme-toggle")!.click();
    fixture.detectChanges();

    expect(getComputedStyle(dropHint).color).toBe("rgb(124, 138, 160)");
  });

  it("applies high-contrast theme tokens to LaneViewInspectorComponent in yellow and dark themes", () => {
    host.customUi = {
      columnsJson: JSON.stringify(["name", "lastLapTime"]),
    };
    host.availableColumns = [
      { key: "name", label: "Name" },
      { key: "lastLapTime", label: "Last Lap" },
      { key: "bestLapTime", label: "Best Lap" },
    ];
    host.schema = WIDGET_SCHEMAS["lane-view"];
    host.widget = {
      id: "lv-1",
      widgetType: "lane-view",
      x: 0,
      y: 0,
      width: 600,
      height: 300,
      customSettings: {},
    };
    fixture.detectChanges();

    q("#kit-folder-columns")!.click();
    fixture.detectChanges();

    const colLabel = q(".kit-lane-view-columns .col-label")!;
    const deleteBtn = q(".kit-lane-view-columns .delete-btn")!;
    const dragHandle = q(".kit-lane-view-columns .col-drag-handle")!;

    expect(colLabel).not.toBeNull();
    expect(getComputedStyle(colLabel).color).toBe("rgb(17, 17, 17)");
    expect(getComputedStyle(dragHandle).color).toBe("rgb(74, 63, 0)");
    expect(getComputedStyle(deleteBtn).color).toBe("rgb(185, 28, 28)");

    dragHandle.style.transition = "none";
    deleteBtn.style.transition = "none";
    q("#kit-theme-toggle")!.click();
    fixture.detectChanges();

    expect(getComputedStyle(colLabel).color).toBe("rgb(148, 163, 184)");
    expect(getComputedStyle(dragHandle).color).toBe("rgb(124, 138, 160)");
    expect(getComputedStyle(deleteBtn).color).toBe("rgb(239, 68, 68)");
  });

  it("applies high-contrast theme tokens to LaneColumnInspectorComponent in yellow and dark themes", () => {
    host.schema = WIDGET_SCHEMAS["lane-column"];
    host.widget = {
      id: "lc-1",
      widgetType: "lane-column",
      x: 0,
      y: 0,
      width: 240,
      height: 160,
      customSettings: {
        columnKey: "lastLaps",
        gridId: "grid-1",
        lastLapsShowBorder: true,
        lastLapsBorderColor: "",
      },
    };
    fixture.detectChanges();

    // Default tab on grid widget is 'widget'; switch to 'grid' and 'column' to verify banners/labels
    const scopeTabs = fixture.nativeElement.querySelectorAll(
      ".kit-lane-column .scope-tab",
    ) as NodeListOf<HTMLButtonElement>;
    expect(scopeTabs.length).toBeGreaterThanOrEqual(3);

    // Check widget tab color-picker-placeholder (yellow theme: dark olive, not white)
    const placeholder = q(".kit-lane-column .color-picker-placeholder")!;
    expect(placeholder).not.toBeNull();
    expect(getComputedStyle(placeholder).color).toBe("rgb(74, 63, 0)");

    const geomTitle = q(".kit-lane-column .inspector-geometry-title")!;
    expect(getComputedStyle(geomTitle).color).toBe("rgb(17, 17, 17)");

    // Switch to dark theme and check grid tab banner, title, and checkbox labels
    q("#kit-theme-toggle")!.click();
    fixture.detectChanges();
    scopeTabs[1].click();
    fixture.detectChanges();

    const gridBanner = q(".kit-lane-column .scope-hint-banner.grid-banner")!;
    const gridTitle = q(".kit-lane-column .grid-card-title")!;
    const checkLabel = q(".kit-lane-column .form-check-label")!;
    expect(getComputedStyle(gridBanner).color).toBe("rgb(125, 211, 252)");
    expect(getComputedStyle(gridTitle).color).toBe("rgb(241, 245, 249)");
    expect(getComputedStyle(checkLabel).color).toBe("rgb(241, 245, 249)");
  });
});
