import { Pipe, PipeTransform } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { BrowserAnimationsModule } from "@angular/platform-browser/animations";
import { Router } from "@angular/router";
import { RouterTestingModule } from "@angular/router/testing";
import { of } from "rxjs";
import { DataService } from "@app/data.service";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { CustomUiService } from "@app/services/custom-ui.service";

import { DisplayClient } from "./display-client";

@Pipe({
  name: "translate",
  standalone: true,
})
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

describe("DisplayClient", () => {
  let component: DisplayClient;
  let fixture: ComponentFixture<DisplayClient>;
  let customUiServiceSpy: jasmine.SpyObj<CustomUiService>;
  let dataServiceSpy: jasmine.SpyObj<DataService>;
  let router: Router;

  beforeEach(async () => {
    customUiServiceSpy = jasmine.createSpyObj("CustomUiService", [
      "getCustomUIs",
      "initialize",
    ]);
    customUiServiceSpy.getCustomUIs.and.returnValue([
      { entity_id: "layout1", name: "Layout 1" } as any,
      { entity_id: "layout2", name: "Layout 2" } as any,
    ]);
    customUiServiceSpy.initialize.and.returnValue(Promise.resolve());

    dataServiceSpy = jasmine.createSpyObj("DataService", ["getCustomUIs"]);
    dataServiceSpy.getCustomUIs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [
        DisplayClient,
        RouterTestingModule,
        BrowserAnimationsModule,
        MockTranslatePipe,
      ],
      providers: [
        { provide: CustomUiService, useValue: customUiServiceSpy },
        { provide: DataService, useValue: dataServiceSpy },
      ],
    })
      .overrideComponent(DisplayClient, {
        remove: { imports: [TranslatePipe] },
        add: { imports: [MockTranslatePipe] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(DisplayClient);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, "navigate");
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should load layouts on init", () => {
    expect(customUiServiceSpy.getCustomUIs).toHaveBeenCalled();
    expect(component.layouts.length).toBe(2);
    expect(component.selectedLayoutId).toBe("layout1");
  });

  it("should call customUiService.initialize() when getCustomUIs() is initially empty", async () => {
    customUiServiceSpy.getCustomUIs.and.returnValues(
      [],
      [{ entity_id: "layout3", name: "Layout 3", is_default: true } as any],
    );
    await component.loadLayouts();
    expect(customUiServiceSpy.initialize).toHaveBeenCalled();
    expect(component.layouts.length).toBe(1);
    expect(component.selectedLayoutId).toBe("layout3");
  });

  it("should fallback to dataService.getCustomUIs() when initialize throws", async () => {
    customUiServiceSpy.getCustomUIs.and.returnValue([]);
    customUiServiceSpy.initialize.and.returnValue(Promise.reject("error"));
    dataServiceSpy.getCustomUIs.and.returnValue(
      of([{ entity_id: "layout_fallback", name: "Layout Fallback" } as any]),
    );

    await component.loadLayouts();
    expect(component.layouts.length).toBe(1);
    expect(component.selectedLayoutId).toBe("layout_fallback");
  });

  it("should not navigate if no layout is selected", () => {
    component.selectedLayoutId = "";
    component.launchDisplay();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it("should navigate to default-raceday with layoutId query param when a layout is selected", () => {
    component.selectedLayoutId = "layout1";
    component.launchDisplay();
    expect(router.navigate).toHaveBeenCalledWith(["/default-raceday"], {
      queryParams: { layoutId: "layout1" },
    });
  });
});
