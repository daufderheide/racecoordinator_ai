import { CommonModule } from "@angular/common";
import { Pipe, PipeTransform } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { BehaviorSubject } from "rxjs";
import { Role } from "@app/models/role";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { AuthService } from "@app/services/auth.service";
import { NavigationService } from "@app/services/navigation.service";

import { RacedayActionButtonComponent } from "./raceday-action-button.component";

@Pipe({ name: "translate", standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

describe("RacedayActionButtonComponent", () => {
  let component: RacedayActionButtonComponent;
  let fixture: ComponentFixture<RacedayActionButtonComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let canGoBackSubject: BehaviorSubject<boolean>;
  let canGoForwardSubject: BehaviorSubject<boolean>;
  let mockNavService: any;

  const mockWidget: AbsoluteWidgetNode = {
    id: "test",
    widgetType: "action-start-resume",
    x: 0,
    y: 0,
    width: 10,
    height: 10,
    zIndex: 100,
  };

  const mockParent = {
    isUIEditorMode: () => false,
    isStartResumeDisabled: true,
  };

  beforeEach(async () => {
    canGoBackSubject = new BehaviorSubject<boolean>(false);
    canGoForwardSubject = new BehaviorSubject<boolean>(false);
    mockNavService = {
      canGoBack$: canGoBackSubject.asObservable(),
      canGoBack: () => canGoBackSubject.value,
      goBack: jasmine.createSpy("goBack"),
      canGoForward$: canGoForwardSubject.asObservable(),
      canGoForward: () => canGoForwardSubject.value,
      goForward: jasmine.createSpy("goForward"),
    };

    authServiceSpy = jasmine.createSpyObj("AuthService", [], {
      currentRole: Role.DIRECTOR,
    });

    await TestBed.configureTestingModule({
      imports: [CommonModule, MockTranslatePipe, RacedayActionButtonComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: NavigationService, useValue: mockNavService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayActionButtonComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput("widget", mockWidget);
    fixture.componentRef.setInput("parent", mockParent);
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should apply custom font size when customSettings has fontSize in auto mode", () => {
    fixture.componentRef.setInput("widget", {
      ...mockWidget,
      scaleMode: "auto",
      customSettings: {
        fontSize: 24,
      },
    });
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector("button");
    expect(btn.style.fontSize).toBe("24px");
  });

  it("should be enabled in UI editor mode regardless of race state", () => {
    mockParent.isUIEditorMode = () => true;
    mockParent.isStartResumeDisabled = true;
    expect(component.isActionDisabled).toBeFalse();
  });

  it("should be disabled if user is a viewer", () => {
    mockParent.isUIEditorMode = () => false;
    authServiceSpy = jasmine.createSpyObj("AuthService", [], {
      currentRole: Role.VIEWER,
    });
    // Need to recreate component with new spy
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [CommonModule, MockTranslatePipe, RacedayActionButtonComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: NavigationService, useValue: mockNavService },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RacedayActionButtonComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("widget", mockWidget);
    fixture.componentRef.setInput("parent", mockParent);

    expect(component.isActionDisabled).toBeTrue();
  });

  it("should be disabled if parent action is disabled and not in UI editor mode", () => {
    mockParent.isUIEditorMode = () => false;
    mockParent.isStartResumeDisabled = true;
    expect(component.isActionDisabled).toBeTrue();
  });

  it("should be enabled if parent action is enabled and not in UI editor mode", () => {
    mockParent.isUIEditorMode = () => false;
    mockParent.isStartResumeDisabled = false;
    expect(component.isActionDisabled).toBeFalse();
  });

  describe("action-back button widget", () => {
    const backWidget: AbsoluteWidgetNode = {
      ...mockWidget,
      widgetType: "action-back",
    };

    it("should be disabled when there is nowhere to navigate back to", () => {
      canGoBackSubject.next(false);
      mockParent.isUIEditorMode = () => false;
      fixture.componentRef.setInput("widget", backWidget);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeTrue();
    });

    it("should be enabled when there is navigation history to go back to", () => {
      canGoBackSubject.next(true);
      mockParent.isUIEditorMode = () => false;
      fixture.componentRef.setInput("widget", backWidget);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeFalse();
    });

    it("should remain enabled in UI editor mode even if there is nowhere to navigate back to", () => {
      canGoBackSubject.next(false);
      mockParent.isUIEditorMode = () => true;
      fixture.componentRef.setInput("widget", backWidget);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeFalse();
    });

    it("should allow a viewer to use the back button if navigation history exists", () => {
      canGoBackSubject.next(true);
      mockParent.isUIEditorMode = () => false;
      authServiceSpy = jasmine.createSpyObj("AuthService", [], {
        currentRole: Role.VIEWER,
      });
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [
          CommonModule,
          MockTranslatePipe,
          RacedayActionButtonComponent,
        ],
        providers: [
          { provide: AuthService, useValue: authServiceSpy },
          { provide: NavigationService, useValue: mockNavService },
        ],
      }).compileComponents();
      fixture = TestBed.createComponent(RacedayActionButtonComponent);
      component = fixture.componentInstance;
      fixture.componentRef.setInput("widget", backWidget);
      fixture.componentRef.setInput("parent", mockParent);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeFalse();
    });

    it("should call onFileMenuSelect('BACK') when clicked and enabled", () => {
      canGoBackSubject.next(true);
      mockParent.isUIEditorMode = () => false;
      const onFileMenuSelectSpy = jasmine.createSpy("onFileMenuSelect");
      const parentWithMenu = {
        ...mockParent,
        onFileMenuSelect: onFileMenuSelectSpy,
      };
      fixture.componentRef.setInput("parent", parentWithMenu);
      fixture.componentRef.setInput("widget", backWidget);
      fixture.detectChanges();

      const event = new Event("click");
      spyOn(event, "stopPropagation");
      component.onClick(event);

      expect(event.stopPropagation).toHaveBeenCalled();
      expect(onFileMenuSelectSpy).toHaveBeenCalledWith("BACK");
    });

    it("should not call onFileMenuSelect when clicked and disabled", () => {
      canGoBackSubject.next(false);
      mockParent.isUIEditorMode = () => false;
      const onFileMenuSelectSpy = jasmine.createSpy("onFileMenuSelect");
      const parentWithMenu = {
        ...mockParent,
        onFileMenuSelect: onFileMenuSelectSpy,
      };
      fixture.componentRef.setInput("parent", parentWithMenu);
      fixture.componentRef.setInput("widget", backWidget);
      fixture.detectChanges();

      const event = new Event("click");
      spyOn(event, "stopPropagation");
      component.onClick(event);

      expect(event.stopPropagation).toHaveBeenCalled();
      expect(onFileMenuSelectSpy).not.toHaveBeenCalled();
    });
  });

  describe("action-forward button widget", () => {
    const forwardWidget: AbsoluteWidgetNode = {
      ...mockWidget,
      widgetType: "action-forward",
    };

    it("should be disabled when there is nowhere to navigate forward to", () => {
      canGoForwardSubject.next(false);
      mockParent.isUIEditorMode = () => false;
      fixture.componentRef.setInput("widget", forwardWidget);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeTrue();
    });

    it("should be enabled when there is navigation history to go forward to", () => {
      canGoForwardSubject.next(true);
      mockParent.isUIEditorMode = () => false;
      fixture.componentRef.setInput("widget", forwardWidget);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeFalse();
    });

    it("should remain enabled in UI editor mode even if there is nowhere to navigate forward to", () => {
      canGoForwardSubject.next(false);
      mockParent.isUIEditorMode = () => true;
      fixture.componentRef.setInput("widget", forwardWidget);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeFalse();
    });

    it("should allow a viewer to use the forward button if navigation history exists", () => {
      canGoForwardSubject.next(true);
      mockParent.isUIEditorMode = () => false;
      authServiceSpy = jasmine.createSpyObj("AuthService", [], {
        currentRole: Role.VIEWER,
      });
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [
          CommonModule,
          MockTranslatePipe,
          RacedayActionButtonComponent,
        ],
        providers: [
          { provide: AuthService, useValue: authServiceSpy },
          { provide: NavigationService, useValue: mockNavService },
        ],
      }).compileComponents();
      fixture = TestBed.createComponent(RacedayActionButtonComponent);
      component = fixture.componentInstance;
      fixture.componentRef.setInput("widget", forwardWidget);
      fixture.componentRef.setInput("parent", mockParent);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeFalse();
    });

    it("should call onFileMenuSelect('FORWARD') when clicked and enabled", () => {
      canGoForwardSubject.next(true);
      mockParent.isUIEditorMode = () => false;
      const onFileMenuSelectSpy = jasmine.createSpy("onFileMenuSelect");
      const parentWithMenu = {
        ...mockParent,
        onFileMenuSelect: onFileMenuSelectSpy,
      };
      fixture.componentRef.setInput("parent", parentWithMenu);
      fixture.componentRef.setInput("widget", forwardWidget);
      fixture.detectChanges();

      const event = new Event("click");
      spyOn(event, "stopPropagation");
      component.onClick(event);

      expect(event.stopPropagation).toHaveBeenCalled();
      expect(onFileMenuSelectSpy).toHaveBeenCalledWith("FORWARD");
    });

    it("should not call onFileMenuSelect when clicked and disabled", () => {
      canGoForwardSubject.next(false);
      mockParent.isUIEditorMode = () => false;
      const onFileMenuSelectSpy = jasmine.createSpy("onFileMenuSelect");
      const parentWithMenu = {
        ...mockParent,
        onFileMenuSelect: onFileMenuSelectSpy,
      };
      fixture.componentRef.setInput("parent", parentWithMenu);
      fixture.componentRef.setInput("widget", forwardWidget);
      fixture.detectChanges();

      const event = new Event("click");
      spyOn(event, "stopPropagation");
      component.onClick(event);

      expect(event.stopPropagation).toHaveBeenCalled();
      expect(onFileMenuSelectSpy).not.toHaveBeenCalled();
    });
  });

  describe("action-close button widget", () => {
    const closeWidget: AbsoluteWidgetNode = {
      ...mockWidget,
      widgetType: "action-close",
    };

    it("should never be disabled even for viewer or outside editor", () => {
      mockParent.isUIEditorMode = () => false;
      fixture.componentRef.setInput("widget", closeWidget);
      fixture.detectChanges();

      expect(component.isActionDisabled).toBeFalse();
    });

    it("should call onFileMenuSelect('CLOSE') when clicked", () => {
      mockParent.isUIEditorMode = () => false;
      const onFileMenuSelectSpy = jasmine.createSpy("onFileMenuSelect");
      const parentWithMenu = {
        ...mockParent,
        onFileMenuSelect: onFileMenuSelectSpy,
      };
      fixture.componentRef.setInput("parent", parentWithMenu);
      fixture.componentRef.setInput("widget", closeWidget);
      fixture.detectChanges();

      const event = new Event("click");
      spyOn(event, "stopPropagation");
      component.onClick(event);

      expect(event.stopPropagation).toHaveBeenCalled();
      expect(onFileMenuSelectSpy).toHaveBeenCalledWith("CLOSE");
    });

    it("should fallback to window.close when parent has no onFileMenuSelect", () => {
      spyOn(window, "close");
      fixture.componentRef.setInput("parent", {});
      fixture.componentRef.setInput("widget", closeWidget);
      fixture.detectChanges();

      const event = new Event("click");
      spyOn(event, "stopPropagation");
      component.onClick(event);

      expect(window.close).toHaveBeenCalled();
    });
  });

  describe("Widget Actions and Labels", () => {
    const actionTests = [
      {
        widgetType: "action-start-resume",
        label: "RD_MENU_START_RESUME",
        action: "START_RESUME",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-pause",
        label: "RD_MENU_PAUSE",
        action: "PAUSE",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-next-heat",
        label: "RD_MENU_NEXT_HEAT",
        action: "NEXT_HEAT",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-restart-heat",
        label: "RD_MENU_RESTART",
        action: "RESTART_HEAT",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-defer-heat",
        label: "RD_MENU_DEFER",
        action: "DEFER_HEAT",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-skip-heat",
        label: "RD_MENU_SKIP_HEAT",
        action: "SKIP_HEAT",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-skip-race",
        label: "RD_MENU_SKIP_RACE",
        action: "SKIP_RACE",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-add-lap",
        label: "RD_MENU_ADD_LAP",
        action: "ADD_LAP",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-modify-heats",
        label: "RD_MENU_MODIFY",
        action: "MODIFY",
        method: "onMenuSelect",
      },
      {
        widgetType: "action-export-pdf",
        label: "RD_MENU_EXPORT_PDF",
        action: "EXPORT_PDF",
        method: "onFileMenuSelect",
      },
      {
        widgetType: "action-export-csv",
        label: "RD_MENU_EXPORT_CSV",
        action: "EXPORT_CSV",
        method: "onFileMenuSelect",
      },
      {
        widgetType: "action-export-xls",
        label: "RD_MENU_EXPORT_XLS",
        action: "EXPORT_XLS",
        method: "onFileMenuSelect",
      },
      {
        widgetType: "action-open-heat-results",
        label: "RD_WIN_HEAT_RESULTS",
        action: "HEAT_RESULTS",
        method: "onWindowsMenuSelect",
      },
      {
        widgetType: "action-open-trajectory",
        label: "GTD_TOOLTIP",
        action: undefined,
        method: "openHeatTrajectoryForWidget",
      },
      {
        widgetType: "action-open-race-results",
        label: "RD_WIN_RACE_RESULTS",
        action: "RACE_RESULTS",
        method: "onWindowsMenuSelect",
      },
      {
        widgetType: "action-open-season-results",
        label: "RD_WIN_SEASON_RESULTS",
        action: "SEASON_RESULTS",
        method: "onWindowsMenuSelect",
      },
      {
        widgetType: "action-open-prediction-results",
        label: "RD_WIN_PREDICTION_RESULTS",
        action: "PREDICTION_RESULTS",
        method: "onWindowsMenuSelect",
      },
      {
        widgetType: "action-open-elo-rankings",
        label: "RD_WIN_ELO_RANKINGS",
        action: "ELO_RANKINGS",
        method: "onWindowsMenuSelect",
      },
      {
        widgetType: "action-open-driver-results",
        label: "RD_WIN_DRIVER_RESULTS",
        action: undefined,
        method: "openDriverResults",
      },
      {
        widgetType: "action-open-elo-explorer",
        label: "RD_BTN_ELO_EXPLORER",
        action: undefined,
        method: "openEloExplorer",
      },
      {
        widgetType: "action-refresh-elo",
        label: "GEN_REFRESH",
        action: undefined,
        method: "refreshEloData",
      },
      {
        widgetType: "action-refresh-predictions",
        label: "RD_PRED_REFRESH",
        action: true,
        method: "refreshPredictionsData",
      },
      {
        widgetType: "action-master-power-on",
        label: "RD_MENU_MAIN_POWER_ON",
        action: true,
        method: "onTrackPowerMainSelect",
      },
      {
        widgetType: "action-master-power-off",
        label: "RD_MENU_MAIN_POWER_OFF",
        action: false,
        method: "onTrackPowerMainSelect",
      },
      {
        widgetType: "action-back",
        label: "RD_MENU_BACK",
        action: "BACK",
        method: "onFileMenuSelect",
      },
      {
        widgetType: "action-forward",
        label: "RD_MENU_FORWARD",
        action: "FORWARD",
        method: "onFileMenuSelect",
      },
      {
        widgetType: "action-close",
        label: "RD_MENU_CLOSE",
        action: "CLOSE",
        method: "onFileMenuSelect",
      },
    ];

    actionTests.forEach((testCase) => {
      it(`should return correct label and dispatch correct event for ${testCase.widgetType}`, () => {
        // Setup mock widget
        const testWidget: AbsoluteWidgetNode = {
          ...mockWidget,
          widgetType: testCase.widgetType as any,
        };
        fixture.componentRef.setInput("widget", testWidget);

        // Ensure action is not disabled
        mockParent.isUIEditorMode = () => true;

        // Setup spy on the parent component method
        const methodSpy = jasmine.createSpy(testCase.method);
        (mockParent as any)[testCase.method] = methodSpy;
        fixture.componentRef.setInput("parent", mockParent);

        fixture.detectChanges();

        // Test label
        expect(component.actionLabelKey).toBe(testCase.label);

        // Test click
        const event = new Event("click");
        spyOn(event, "stopPropagation");
        component.onClick(event);

        expect(event.stopPropagation).toHaveBeenCalled();
        if (testCase.action !== undefined) {
          expect(methodSpy).toHaveBeenCalledWith(testCase.action);
        } else {
          expect(methodSpy).toHaveBeenCalled();
        }
      });
    });

    it("should check isMainPowerDisabled for master power action buttons", () => {
      const parentWithPower = {
        isUIEditorMode: () => false,
        isMainPowerDisabled: true,
      };
      fixture.componentRef.setInput("parent", parentWithPower);

      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "action-master-power-on" as any,
      });
      expect(component.isActionDisabled).toBeTrue();

      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "action-master-power-off" as any,
      });
      expect(component.isActionDisabled).toBeTrue();

      parentWithPower.isMainPowerDisabled = false;
      expect(component.isActionDisabled).toBeFalse();
    });

    it("should render correct Material Icons and CSS classes for navigation/close buttons", () => {
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "action-back" as any,
      });
      fixture.detectChanges();
      let btn = fixture.nativeElement.querySelector("button");
      expect(btn.classList.contains("browser-nav-btn")).toBeTrue();
      expect(btn.classList.contains("back-btn")).toBeTrue();
      expect(btn.querySelector(".material-icons")?.textContent?.trim()).toBe(
        "arrow_back",
      );

      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "action-forward" as any,
      });
      fixture.detectChanges();
      btn = fixture.nativeElement.querySelector("button");
      expect(btn.classList.contains("browser-nav-btn")).toBeTrue();
      expect(btn.classList.contains("forward-btn")).toBeTrue();
      expect(btn.querySelector(".material-icons")?.textContent?.trim()).toBe(
        "arrow_forward",
      );

      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "action-close" as any,
      });
      fixture.detectChanges();
      btn = fixture.nativeElement.querySelector("button");
      expect(btn.classList.contains("browser-nav-btn")).toBeTrue();
      expect(btn.classList.contains("close-btn")).toBeTrue();
      expect(btn.querySelector(".material-icons")?.textContent?.trim()).toBe(
        "close",
      );
    });
  });
  // https://github.com/daufderheide/racecoordinator_ai/issues/679
  describe("action-race-again button widget", () => {
    const raceAgainWidget: AbsoluteWidgetNode = {
      ...mockWidget,
      widgetType: "action-race-again",
    };
    const parentWith = (disabled: boolean) => ({
      isUIEditorMode: () => false,
      isRaceAgainDisabled: disabled,
      onFileMenuSelect: jasmine.createSpy("onFileMenuSelect"),
    });

    it("should use the Race Again label", () => {
      fixture.componentRef.setInput("widget", raceAgainWidget);
      fixture.componentRef.setInput("parent", parentWith(false));
      fixture.detectChanges();
      expect(component.actionLabelKey).toBe("RD_MENU_RACE_AGAIN");
    });

    it("should follow the parent's Race Again availability", () => {
      fixture.componentRef.setInput("widget", raceAgainWidget);
      fixture.componentRef.setInput("parent", parentWith(true));
      fixture.detectChanges();
      expect(component.isActionDisabled).toBeTrue();

      fixture.componentRef.setInput("parent", parentWith(false));
      fixture.detectChanges();
      expect(component.isActionDisabled).toBeFalse();
    });

    it("should open the File menu Race Again action when clicked and enabled", () => {
      const parent = parentWith(false);
      fixture.componentRef.setInput("widget", raceAgainWidget);
      fixture.componentRef.setInput("parent", parent);
      fixture.detectChanges();

      component.onClick(new Event("click"));

      expect(parent.onFileMenuSelect).toHaveBeenCalledWith("RACE_AGAIN");
    });

    it("should do nothing when clicked while Race Again is not available", () => {
      const parent = parentWith(true);
      fixture.componentRef.setInput("widget", raceAgainWidget);
      fixture.componentRef.setInput("parent", parent);
      fixture.detectChanges();

      component.onClick(new Event("click"));

      expect(parent.onFileMenuSelect).not.toHaveBeenCalled();
    });
  });

  describe("unified text configuration and vertical alignment", () => {
    it("applies typography and horizontal/vertical offset to inner text without moving the button", () => {
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "action-start-resume",
        customSettings: {
          alignment: "left",
          horizontalOffset: 7,
          verticalAlignment: "top",
          verticalOffset: 4,
          fontWeight: "bold",
          fontStyle: "italic",
          letterSpacing: 2,
          textTransform: "uppercase",
        },
      });
      fixture.componentRef.setInput("parent", {
        isUIEditorMode: () => false,
        isStartResumeDisabled: false,
      });
      fixture.detectChanges();

      const btn = fixture.nativeElement.querySelector("button") as HTMLElement;
      const textSpan = btn.querySelector(".action-button-text") as HTMLElement;
      expect(btn.style.justifyContent).toBe("flex-start");
      expect(btn.style.alignItems).toBe("flex-start");
      expect(btn.style.fontWeight).toBe("bold");
      expect(btn.style.fontStyle).toBe("italic");
      expect(btn.style.letterSpacing).toBe("2px");
      expect(btn.style.textTransform).toBe("uppercase");
      expect(btn.style.left).toBe("");
      expect(btn.style.top).toBe("");
      expect(textSpan.style.position).toBe("relative");
      expect(textSpan.style.left).toBe("7px");
      expect(textSpan.style.top).toBe("4px");
    });

    it("renders ghost material icon button when displayMode is icon", () => {
      const parent = {
        isUIEditorMode: () => false,
        onFileMenuSelect: jasmine.createSpy("onFileMenuSelect"),
      };
      fixture.componentRef.setInput("widget", {
        ...mockWidget,
        widgetType: "action-export-pdf",
        customSettings: {
          displayMode: "icon",
          textColor: "#00e5ff",
        },
      });
      fixture.componentRef.setInput("parent", parent);
      fixture.detectChanges();

      const btn = fixture.nativeElement.querySelector("button") as HTMLElement;
      expect(btn.classList.contains("action-icon-ghost-btn")).toBeTrue();
      expect(btn.querySelector(".material-icons")?.textContent?.trim()).toBe(
        "picture_as_pdf",
      );
      expect(btn.style.backgroundColor).toBe("");

      btn.click();
      expect(parent.onFileMenuSelect).toHaveBeenCalledWith("EXPORT_PDF");
    });
  });
});
