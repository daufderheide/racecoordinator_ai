import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { NoopAnimationsModule } from "@angular/platform-browser/animations";
import { DataService } from "@app/data.service";
import { AssistantService } from "@app/services/assistant.service";
import { TranslationService } from "@app/services/translation.service";

import { AssistantDrawerComponent } from "./assistant-drawer.component";

describe("AssistantDrawerComponent", () => {
  let fixture: ComponentFixture<AssistantDrawerComponent>;
  let component: AssistantDrawerComponent;
  let assistant: AssistantService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssistantDrawerComponent, NoopAnimationsModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: DataService, useValue: { baseUrl: "" } },
        {
          provide: TranslationService,
          useValue: {
            translate: (k: string) => k,
            getCurrentLanguageValue: () => "en",
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AssistantDrawerComponent);
    component = fixture.componentInstance;
    assistant = TestBed.inject(AssistantService);
  });

  it("renders drawer when opened and switches to settings panel", async () => {
    expect(fixture.nativeElement.querySelector("#assistant-drawer")).toBeNull();
    assistant.isOpen.set(true);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#assistant-drawer"),
    ).not.toBeNull();

    component.showSettings.set(true);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#assistant-settings-panel"),
    ).not.toBeNull();
  });
});
