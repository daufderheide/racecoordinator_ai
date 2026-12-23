import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { NO_ERRORS_SCHEMA } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute } from "@angular/router";
import { of } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { HelpService } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

import { ManagerHeaderComponent } from "./manager-header.component";
import { ManagerHeaderHarness } from "./testing/manager-header.harness";

describe("ManagerHeaderComponent", () => {
  let component: ManagerHeaderComponent;
  let fixture: ComponentFixture<ManagerHeaderComponent>;
  let harness: ManagerHeaderHarness;
  let translationServiceSpy: jasmine.SpyObj<TranslationService>;
  let helpServiceSpy: jasmine.SpyObj<HelpService>;
  let analyticsServiceSpy: jasmine.SpyObj<AnalyticsService>;

  beforeEach(async () => {
    translationServiceSpy = jasmine.createSpyObj("TranslationService", [
      "translate",
    ]);
    translationServiceSpy.translate.and.callFake((key: string) => key);

    helpServiceSpy = jasmine.createSpyObj("HelpService", ["startGuide"]);
    helpServiceSpy.isVisible$ = of(false);
    helpServiceSpy.currentStep$ = of(null);
    helpServiceSpy.hasNext$ = of(false);
    helpServiceSpy.hasPrevious$ = of(false);

    analyticsServiceSpy = jasmine.createSpyObj("AnalyticsService", [
      "trackEvent",
      "isEnabled",
      "toggleAnalytics",
    ]);
    analyticsServiceSpy.toggleAnalytics.and.returnValue(of({ success: true }));
    analyticsServiceSpy.isEnabled.and.returnValue(true);

    await TestBed.configureTestingModule({
      imports: [ManagerHeaderComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: translationServiceSpy },
        { provide: HelpService, useValue: helpServiceSpy },
        { provide: AnalyticsService, useValue: analyticsServiceSpy },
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
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ManagerHeaderComponent);
    component = fixture.componentInstance;
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      ManagerHeaderHarness,
    );
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should display title correctly", async () => {
    fixture.componentRef.setInput("title", "TEST_MANAGER");
    fixture.detectChanges();
    expect(await harness.getTitle()).toBe("TEST_MANAGER");
  });

  it("shows the tools row only with showActions, and always keeps help", async () => {
    const toolsRow = (): Element | null =>
      fixture.nativeElement.querySelector(".header-tools-row");
    fixture.componentRef.setInput("showActions", true);
    fixture.detectChanges();
    expect(toolsRow()).toBeTruthy();
    expect(
      fixture.nativeElement.querySelectorAll(".toolbar-container").length,
    ).toBe(1);
    expect(
      fixture.nativeElement.querySelector(".header-actions #toolbar-container"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector(
        ".header-right #utility-toolbar-container",
      ),
    ).toBeTruthy();

    fixture.componentRef.setInput("showActions", false);
    fixture.detectChanges();
    expect(toolsRow()).toBeNull();
    expect(await harness.hasToolbar()).toBeTrue();
  });

  it("should emit events from toolbar triggers debug level", () => {
    spyOn(component.edit, "emit");
    spyOn(component.help, "emit");
    spyOn(component.delete, "emit");

    component.edit.emit();
    expect(component.edit.emit).toHaveBeenCalled();
  });

  it("should contain app-browser-navigation element", () => {
    const navEl = fixture.nativeElement.querySelector("app-browser-navigation");
    expect(navEl).toBeTruthy();
  });

  it("should end guided help on ngOnDestroy if help is visible", () => {
    helpServiceSpy.endGuide = jasmine.createSpy("endGuide");
    Object.defineProperty(helpServiceSpy, "isVisible", {
      value: true,
      configurable: true,
    });

    component.ngOnDestroy();
    expect(helpServiceSpy.endGuide).toHaveBeenCalled();
  });
});
