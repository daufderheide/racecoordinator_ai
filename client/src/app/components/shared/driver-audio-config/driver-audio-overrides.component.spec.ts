import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";

import { DriverAudioOverridesComponent } from "./driver-audio-overrides.component";

describe("DriverAudioOverridesComponent", () => {
  let component: DriverAudioOverridesComponent;
  let fixture: ComponentFixture<DriverAudioOverridesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DriverAudioOverridesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DriverAudioOverridesComponent);
    component = fixture.componentInstance;
  });

  it("renders hint when hintKey is provided and forwards events from app-driver-audio-config", () => {
    fixture.componentRef.setInput("hintKey", "RE_DRIVER_AUDIO_OVERRIDES_HINT");
    fixture.componentRef.setInput("overrideDescriptionKey", "");
    fixture.componentRef.setInput("idPrefix", "race-driver-audio");
    fixture.componentRef.setInput("overrides", {
      lapAudio: { type: "tts", url: "", text: "{driverName}" },
    });
    fixture.detectChanges();

    const hint = fixture.nativeElement.querySelector(
      ".driver-audio-overrides-hint",
    );
    expect(hint).not.toBeNull();

    const configDe = fixture.debugElement.query(
      By.css("app-driver-audio-config"),
    );
    expect(configDe).not.toBeNull();
    expect(configDe.componentInstance.isOverrideMode()).toBeTrue();
    expect(configDe.componentInstance.idPrefix()).toBe("race-driver-audio");
    expect(configDe.componentInstance.overrideDescriptionKey()).toBe("");

    const overrideSpy = jasmine.createSpy("overrideChange");
    const resetSpy = jasmine.createSpy("resetAllOverrides");
    const noneSpy = jasmine.createSpy("setAllOverridesToNone");
    component.overrideChange.subscribe(overrideSpy);
    component.resetAllOverrides.subscribe(resetSpy);
    component.setAllOverridesToNone.subscribe(noneSpy);

    configDe.componentInstance.overrideChange.emit({
      key: "bestLapAudio",
      config: { type: "none", url: "", text: "" },
    });
    configDe.componentInstance.resetAllOverrides.emit();
    configDe.componentInstance.setAllOverridesToNone.emit({
      lapAudio: { type: "none", url: "", text: "" },
    });

    expect(overrideSpy).toHaveBeenCalledWith({
      key: "bestLapAudio",
      config: { type: "none", url: "", text: "" },
    });
    expect(resetSpy).toHaveBeenCalled();
    expect(noneSpy).toHaveBeenCalledWith({
      lapAudio: { type: "none", url: "", text: "" },
    });
  });

  it("omits hint paragraph when hintKey is empty", () => {
    fixture.detectChanges();
    const hint = fixture.nativeElement.querySelector(
      ".driver-audio-overrides-hint",
    );
    expect(hint).toBeNull();
  });
});
