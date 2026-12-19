import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { Component, input, output } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { of, Subject } from "rxjs";
import { HelpService } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

import { CustomSelectComponent } from "../custom-select/custom-select.component";
import { EditorTitleComponent } from "./editor-title.component";
import { EditorTitleHarness } from "./testing/editor-title.harness";

@Component({
  selector: "app-toolbar",
  standalone: true,
  template: '<button id="help-track-btn" (click)="help.emit()">Help</button>',
})
class MockToolbarComponent {
  showUndo = input<boolean>(true);
  showRedo = input<boolean>(true);
  showHelp = input<boolean>(true);
  showAdd = input<boolean>(false);
  showDelete = input<boolean>(false);
  showCopy = input<boolean>(false);
  showReset = input<boolean>(false);
  resetTitleKey = input<string>("DBM_BTN_RESET");
  resetDisabledTooltipKey = input<string>("");
  disabledReset = input<boolean>(false);
  showClear = input<boolean>(false);
  clearTitleKey = input<string>("UI_EDITOR_CLEAR_LAYOUT");
  clearDisabledTooltipKey = input<string>("");
  disabledClear = input<boolean>(false);
  isSaving = input<boolean>(false);
  undoManager = input<any>();
  helpSteps = input<any[]>([]);
  helpTitle = input<string>("");
  helpRecordName = input<string | undefined>();
  isHeatsEqual = input<boolean | undefined>(undefined);
  showExpandCollapse = input<boolean>(false);
  allExpanded = input<boolean>(false);
  help = output<void>();
  add = output<void>();
  delete = output<void>();
  copy = output<void>();
  reset = output<void>();
  clear = output<void>();
  expandCollapse = output<void>();
}

import { Pipe, PipeTransform } from "@angular/core";
@Pipe({ name: "translate" })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

describe("EditorTitleComponent", () => {
  let component: EditorTitleComponent;
  let fixture: ComponentFixture<EditorTitleComponent>;
  let harness: EditorTitleHarness;
  let mockRouter: any;
  let mockTranslationService: any;

  beforeEach(async () => {
    mockRouter = jasmine.createSpyObj("Router", ["navigate"], {
      events: new Subject(),
      url: "/driver-editor",
    });
    mockTranslationService = jasmine.createSpyObj("TranslationService", [
      "translate",
    ]);
    mockTranslationService.translate.and.callFake((key: string) => key);

    await TestBed.configureTestingModule({
      imports: [EditorTitleComponent, MockToolbarComponent, MockTranslatePipe],
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({}),
            snapshot: {
              queryParamMap: {
                get: jasmine.createSpy("get").and.returnValue(null),
              },
            },
          },
        },
      ],
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(EditorTitleComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("titleKey", "TEST_TITLE");
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      EditorTitleHarness,
    );
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should display title", async () => {
    fixture.detectChanges();
    expect(await harness.getTitle()).toBe("TEST_TITLE");
    expect(await harness.getItemName()).toBeNull();
  });

  it("should not display item name if itemName is whitespace only", async () => {
    fixture.componentRef.setInput("itemName", "   ");
    fixture.detectChanges();
    expect(await harness.getTitle()).toBe("TEST_TITLE");
    expect(await harness.getItemName()).toBeNull();
  });

  it("should display item name when provided and update reactively", async () => {
    fixture.componentRef.setInput("itemName", "Grand Prix 2026");
    fixture.detectChanges();
    expect(await harness.getItemName()).toBe("Grand Prix 2026");
    expect(await harness.getTitle()).toContain("TEST_TITLE");

    // Dynamic update
    fixture.componentRef.setInput("itemName", "Championship Finals");
    fixture.detectChanges();
    expect(await harness.getItemName()).toBe("Championship Finals");
  });

  it("should emit help event on click", async () => {
    spyOn(component.help, "emit");
    await harness.clickHelp();
    expect(component.help.emit).toHaveBeenCalled();
  });

  it("should forward isHeatsEqual input", () => {
    fixture.componentRef.setInput("isHeatsEqual", true);
    fixture.detectChanges();
    expect(component.isHeatsEqual()).toBeTrue();
  });

  it("shows no preview badge by default", () => {
    expect(
      fixture.nativeElement.querySelector("#editor-preview-badge"),
    ).toBeNull();
  });

  it("shows a large preview badge next to the title when asked", () => {
    fixture.componentRef.setInput("showPreviewBadge", true);
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector(
      ".page-title #editor-preview-badge .preview-badge",
    );
    expect(badge).not.toBeNull();
    expect(badge.classList).toContain("large");
  });

  it("should contain app-browser-navigation element", () => {
    const navEl = fixture.nativeElement.querySelector("app-browser-navigation");
    expect(navEl).toBeTruthy();
  });

  it("should apply has-zoom class to header when showZoom is true", () => {
    const headerEl = fixture.nativeElement.querySelector(".header");
    expect(headerEl.classList.contains("has-zoom")).toBeFalse();

    fixture.componentRef.setInput("showZoom", true);
    fixture.detectChanges();
    expect(headerEl.classList.contains("has-zoom")).toBeTrue();
  });

  it("should set title attribute on item-name element to trimmedItemName", () => {
    fixture.componentRef.setInput("itemName", "  Custom Rotation  ");
    fixture.detectChanges();

    const itemNameEl = fixture.nativeElement.querySelector(".item-name");
    expect(itemNameEl).toBeTruthy();
    expect(itemNameEl.getAttribute("title")).toBe("Custom Rotation");
  });

  describe("Object Review Navigation & Expand/Collapse", () => {
    const testItems = [
      { id: "item-1", name: "Item 1" },
      { id: "item-2", name: "Item 2" },
      { id: "item-3", name: "Item 3" },
    ];

    beforeEach(() => {
      fixture.componentRef.setInput("items", testItems);
      fixture.componentRef.setInput("selectedId", "item-1");
      fixture.detectChanges();
    });

    it("should configure custom select with extendToPageBottom", () => {
      const selectDebug = fixture.debugElement.query(
        By.css("#editor-object-selector"),
      );
      expect(selectDebug).toBeTruthy();
      const selectComponent =
        selectDebug.componentInstance as CustomSelectComponent;
      expect(selectComponent.extendToPageBottom()).toBeTrue();
    });

    it("should configure custom select with fitWidestOption and widestLabel matching longest item", () => {
      const selectDebug = fixture.debugElement.query(
        By.css("#editor-object-selector"),
      );
      const selectComponent =
        selectDebug.componentInstance as CustomSelectComponent;
      expect(selectComponent.fitWidestOption()).toBeTrue();
      expect(selectComponent.widestLabel()).toBe("Item 1");

      fixture.componentRef.setInput("items", [
        { id: "i1", name: "Short" },
        { id: "i2", name: "Super Extended Track Name Championship" },
        { id: "i3", name: "Medium Item" },
      ]);
      fixture.detectChanges();

      expect(component.longestItemName()).toBe(
        "Super Extended Track Name Championship",
      );
      expect(selectComponent.widestLabel()).toBe(
        "Super Extended Track Name Championship",
      );
    });

    it("should display prev/next buttons and item counter", async () => {
      expect(await harness.getItemCounter()).toContain("1 / 3");
      expect(await harness.isPreviousDisabled()).toBeTrue();
      expect(await harness.isNextDisabled()).toBeFalse();
    });

    it("should enable both buttons for middle item", async () => {
      fixture.componentRef.setInput("selectedId", "item-2");
      fixture.detectChanges();

      expect(await harness.getItemCounter()).toContain("2 / 3");
      expect(await harness.isPreviousDisabled()).toBeFalse();
      expect(await harness.isNextDisabled()).toBeFalse();
    });

    it("should disable next button on last item", async () => {
      fixture.componentRef.setInput("selectedId", "item-3");
      fixture.detectChanges();

      expect(await harness.getItemCounter()).toContain("3 / 3");
      expect(await harness.isPreviousDisabled()).toBeFalse();
      expect(await harness.isNextDisabled()).toBeTrue();
    });

    it("should disable both navigation buttons in edit mode", async () => {
      fixture.componentRef.setInput("selectedId", "item-2");
      fixture.componentRef.setInput("isEditMode", true);
      fixture.detectChanges();

      expect(await harness.isPreviousDisabled()).toBeTrue();
      expect(await harness.isNextDisabled()).toBeTrue();
    });

    it("should emit selectedIdChange when clicking next and previous", async () => {
      spyOn(component.selectedIdChange, "emit");

      await harness.clickNext();
      expect(component.selectedIdChange.emit).toHaveBeenCalledWith("item-2");

      fixture.componentRef.setInput("selectedId", "item-2");
      fixture.detectChanges();

      await harness.clickPrevious();
      expect(component.selectedIdChange.emit).toHaveBeenCalledWith("item-1");
    });

    it("should advance on ArrowRight, ], and E keys in read-only mode", () => {
      spyOn(component.selectedIdChange, "emit");

      // ArrowRight
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).toHaveBeenCalledWith("item-2");

      // ]
      (component.selectedIdChange.emit as jasmine.Spy).calls.reset();
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "]", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).toHaveBeenCalledWith("item-2");

      // E
      (component.selectedIdChange.emit as jasmine.Spy).calls.reset();
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "e", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).toHaveBeenCalledWith("item-2");
    });

    it("should go to previous on ArrowLeft, [, and Q keys in read-only mode", () => {
      fixture.componentRef.setInput("selectedId", "item-3");
      fixture.detectChanges();

      spyOn(component.selectedIdChange, "emit");

      // ArrowLeft
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowLeft", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).toHaveBeenCalledWith("item-2");

      // [
      (component.selectedIdChange.emit as jasmine.Spy).calls.reset();
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "[", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).toHaveBeenCalledWith("item-2");

      // Q
      (component.selectedIdChange.emit as jasmine.Spy).calls.reset();
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "q", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).toHaveBeenCalledWith("item-2");
    });

    it("should ignore keyboard navigation when isEditMode is true", () => {
      fixture.componentRef.setInput("isEditMode", true);
      fixture.detectChanges();

      spyOn(component.selectedIdChange, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }),
      );
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "e", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).not.toHaveBeenCalled();
    });

    it("should ignore keyboard navigation when an input is focused", () => {
      const inputEl = document.createElement("input");
      document.body.appendChild(inputEl);
      inputEl.focus();

      spyOn(component.selectedIdChange, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).not.toHaveBeenCalled();

      document.body.removeChild(inputEl);
    });

    it("should ignore keyboard navigation when help overlay container is present in DOM", () => {
      const overlayEl = document.createElement("div");
      overlayEl.className = "help-overlay-container";
      document.body.appendChild(overlayEl);

      spyOn(component.selectedIdChange, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).not.toHaveBeenCalled();

      document.body.removeChild(overlayEl);
    });

    it("should ignore keyboard navigation when helpService is visible", () => {
      const helpService = TestBed.inject(HelpService);
      helpService.startGuide([{ title: "Step", content: "Info" }]);

      spyOn(component.selectedIdChange, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }),
      );
      expect(component.selectedIdChange.emit).not.toHaveBeenCalled();

      helpService.endGuide();
    });

    it("should ignore keyboard navigation when metaKey or ctrlKey is held", () => {
      spyOn(component.selectedIdChange, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          cancelable: true,
        }),
      );
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          metaKey: true,
          cancelable: true,
        }),
      );
      expect(component.selectedIdChange.emit).not.toHaveBeenCalled();
    });

    it("should emit expandCollapse on X key press when showExpandCollapse is true", () => {
      fixture.componentRef.setInput("showExpandCollapse", true);
      fixture.detectChanges();

      spyOn(component.expandCollapse, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "x", cancelable: true }),
      );
      expect(component.expandCollapse.emit).toHaveBeenCalled();
    });

    it("should not emit expandCollapse on X key when showExpandCollapse is false", () => {
      fixture.componentRef.setInput("showExpandCollapse", false);
      fixture.detectChanges();

      spyOn(component.expandCollapse, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "x", cancelable: true }),
      );
      expect(component.expandCollapse.emit).not.toHaveBeenCalled();
    });

    it("should toggle edit mode via Cmd+E and Ctrl+E when showEdit is true", () => {
      fixture.componentRef.setInput("showEdit", true);
      fixture.componentRef.setInput("isEditMode", false);
      fixture.detectChanges();

      spyOn(component.edit, "emit");

      // Cmd+E (Mac)
      const cmdEvent = new KeyboardEvent("keydown", {
        key: "e",
        metaKey: true,
        cancelable: true,
      });
      window.dispatchEvent(cmdEvent);
      expect(component.edit.emit).toHaveBeenCalledTimes(1);
      expect(cmdEvent.defaultPrevented).toBeTrue();

      // Ctrl+E (Windows/Linux) in edit mode
      fixture.componentRef.setInput("isEditMode", true);
      fixture.detectChanges();

      const ctrlEvent = new KeyboardEvent("keydown", {
        key: "E",
        ctrlKey: true,
        cancelable: true,
      });
      window.dispatchEvent(ctrlEvent);
      expect(component.edit.emit).toHaveBeenCalledTimes(2);
      expect(ctrlEvent.defaultPrevented).toBeTrue();
    });

    it("should toggle edit mode via Cmd/Ctrl+E even when an input element is focused", () => {
      fixture.componentRef.setInput("showEdit", true);
      fixture.detectChanges();

      const inputEl = document.createElement("input");
      document.body.appendChild(inputEl);
      inputEl.focus();

      spyOn(component.edit, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          cancelable: true,
        }),
      );
      expect(component.edit.emit).toHaveBeenCalled();

      document.body.removeChild(inputEl);
    });

    it("should not toggle edit mode via Cmd/Ctrl+E when showEdit is false", () => {
      fixture.componentRef.setInput("showEdit", false);
      fixture.detectChanges();

      spyOn(component.edit, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          metaKey: true,
          cancelable: true,
        }),
      );
      expect(component.edit.emit).not.toHaveBeenCalled();
    });

    it("should not toggle edit mode via Cmd/Ctrl+E when disabledEdit is true", () => {
      fixture.componentRef.setInput("showEdit", true);
      fixture.componentRef.setInput("disabledEdit", true);
      fixture.detectChanges();

      spyOn(component.edit, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          metaKey: true,
          cancelable: true,
        }),
      );
      expect(component.edit.emit).not.toHaveBeenCalled();
    });

    it("should not toggle edit mode via Cmd/Ctrl+E when isSaving is true", () => {
      fixture.componentRef.setInput("showEdit", true);
      fixture.componentRef.setInput("isSaving", true);
      fixture.detectChanges();

      spyOn(component.edit, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          metaKey: true,
          cancelable: true,
        }),
      );
      expect(component.edit.emit).not.toHaveBeenCalled();
    });

    it("should not toggle edit mode via Cmd/Ctrl+E when modal dialog is open", () => {
      fixture.componentRef.setInput("showEdit", true);
      fixture.detectChanges();

      const modalEl = document.createElement("div");
      modalEl.className = "modal-backdrop";
      document.body.appendChild(modalEl);

      spyOn(component.edit, "emit");
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          cancelable: true,
        }),
      );
      expect(component.edit.emit).not.toHaveBeenCalled();

      document.body.removeChild(modalEl);
    });

    it("should not toggle edit mode when Shift or Alt is pressed with Cmd/Ctrl+E", () => {
      fixture.componentRef.setInput("showEdit", true);
      fixture.detectChanges();

      spyOn(component.edit, "emit");

      // Cmd+Shift+E
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          metaKey: true,
          shiftKey: true,
          cancelable: true,
        }),
      );
      expect(component.edit.emit).not.toHaveBeenCalled();

      // Ctrl+Alt+E
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          altKey: true,
          cancelable: true,
        }),
      );
      expect(component.edit.emit).not.toHaveBeenCalled();
    });

    it("should not scroll containers back to top when advancing or going to previous", async () => {
      const mockContainer = document.createElement("div");
      mockContainer.className = "sections-wrapper";
      mockContainer.scrollTo = jasmine.createSpy("scrollTo");
      document.body.appendChild(mockContainer);

      try {
        await harness.clickNext();
        expect(mockContainer.scrollTo).not.toHaveBeenCalled();

        component.selectPrevious();
        expect(mockContainer.scrollTo).not.toHaveBeenCalled();
      } finally {
        document.body.removeChild(mockContainer);
      }
    });

    it("should emit reset and clear events from component", () => {
      spyOn(component.reset, "emit");
      spyOn(component.clear, "emit");

      component.onReset();
      expect(component.reset.emit).toHaveBeenCalled();

      component.onClear();
      expect(component.clear.emit).toHaveBeenCalled();
    });

    it("should end guided help on ngOnDestroy if help is visible", () => {
      const helpService = TestBed.inject(HelpService);
      spyOn(helpService, "endGuide");
      Object.defineProperty(helpService, "isVisible", {
        value: true,
        configurable: true,
      });

      component.ngOnDestroy();
      expect(helpService.endGuide).toHaveBeenCalled();
    });
  });

  describe("Editing label, record finder and overview button", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      id: `d${i}`,
      name: `Driver ${i}`,
    }));
    const q = (sel: string) => fixture.nativeElement.querySelector(sel);

    it("says which record is being edited in front of the picker", () => {
      fixture.componentRef.setInput("items", many.slice(0, 2));
      fixture.componentRef.setInput("selectedId", "d1");
      fixture.detectChanges();
      const label = q(".header-tools-left #editor-editing-label");
      expect(label?.textContent?.trim()).toBe("EDITOR_EDITING_LABEL");
      expect(q(".header-tools-left #editor-object-selector")).toBeTruthy();
    });

    it("also labels a lone record name", () => {
      fixture.componentRef.setInput("itemName", "Rotation A");
      fixture.detectChanges();
      expect(q("#editor-editing-label")).toBeTruthy();
    });

    it("hides the label when there is no record or the page turns it off", () => {
      expect(q("#editor-editing-label")).toBeNull();
      fixture.componentRef.setInput("itemName", "Rotation A");
      fixture.componentRef.setInput("editingLabelKey", "");
      fixture.detectChanges();
      expect(q("#editor-editing-label")).toBeNull();
    });

    it("shows Viewing in view mode and Editing in edit mode when showEdit is on", () => {
      fixture.componentRef.setInput("items", many.slice(0, 2));
      fixture.componentRef.setInput("selectedId", "d1");
      fixture.componentRef.setInput("showEdit", true);
      fixture.componentRef.setInput("isEditMode", false);
      fixture.detectChanges();
      expect(q("#editor-editing-label")?.textContent?.trim()).toBe(
        "EDITOR_VIEWING_LABEL",
      );

      fixture.componentRef.setInput("isEditMode", true);
      fixture.detectChanges();
      expect(q("#editor-editing-label")?.textContent?.trim()).toBe(
        "EDITOR_EDITING_LABEL",
      );
    });

    it("gives the picker a find box only for long lists", () => {
      fixture.componentRef.setInput("items", many.slice(0, 3));
      fixture.detectChanges();
      expect(component.pickerSearchable()).toBeFalse();
      fixture.componentRef.setInput("items", many);
      fixture.detectChanges();
      expect(component.pickerSearchable()).toBeTrue();
      const select = fixture.debugElement
        .query(By.directive(CustomSelectComponent))
        .injector.get(CustomSelectComponent);
      expect(select.searchable()).toBeTrue();
      expect(select.searchPlaceholder()).toBe("EDITOR_PICKER_SEARCH");
    });

    it("shows the typed name of a record that isn't saved yet", () => {
      fixture.componentRef.setInput("items", many.slice(0, 2));
      fixture.componentRef.setInput("selectedId", "new");
      fixture.componentRef.setInput("itemName", " New Driver ");
      fixture.detectChanges();
      expect(component.pickerPlaceholder()).toBe("New Driver");
      fixture.componentRef.setInput("selectedId", "d0");
      fixture.detectChanges();
      expect(component.pickerPlaceholder()).toBe("");
    });

    it("has no overview button unless the page asks for one", () => {
      expect(q("#overview-back-btn")).toBeNull();
    });

    it("shows the overview button at the start of the tool row and emits on click", () => {
      spyOn(component.overview, "emit");
      fixture.componentRef.setInput("overviewKey", "OV_BACK_TEAMS");
      fixture.componentRef.setInput("items", many.slice(0, 2));
      fixture.detectChanges();
      const btn = q(
        ".header-tools-left #overview-back-btn",
      ) as HTMLButtonElement;
      expect(btn).toBeTruthy();
      expect(btn.textContent).toContain("OV_BACK_TEAMS");
      expect(q(".header-tools-left").firstElementChild?.id).toBe(
        "overview-back-btn",
      );
      btn.click();
      expect(component.overview.emit).toHaveBeenCalled();
    });

    it("shows the overview button even without a record picker", () => {
      fixture.componentRef.setInput("showItemNav", false);
      fixture.componentRef.setInput("overviewKey", "OV_BACK_TEAMS");
      fixture.detectChanges();
      expect(q("#overview-back-btn")).toBeTruthy();
      expect(q("#editor-object-nav")).toBeNull();
    });

    it("disables the overview button while editing", () => {
      spyOn(component.overview, "emit");
      fixture.componentRef.setInput("overviewKey", "OV_BACK_CARS");
      fixture.componentRef.setInput("disabledOverview", true);
      fixture.detectChanges();
      expect(
        (q("#overview-back-btn") as HTMLButtonElement).disabled,
      ).toBeTrue();
      component.onOverview();
      expect(component.overview.emit).not.toHaveBeenCalled();
    });
  });
});
