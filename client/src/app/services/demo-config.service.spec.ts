import { TestBed } from "@angular/core/testing";
import { IDemoConfig } from "@app/proto/antigravity";
import { SettingsService } from "@app/services/settings.service";

import { DemoConfigService } from "./demo-config.service";

describe("DemoConfigService", () => {
  let service: DemoConfigService;
  let settings: { demoConfig?: IDemoConfig };
  let settingsService: jasmine.SpyObj<SettingsService>;

  beforeEach(() => {
    settings = {
      demoConfig: { minLapTimeMs: 2500, numSegments: 3 },
    };
    settingsService = jasmine.createSpyObj("SettingsService", [
      "getSettings",
      "saveSettings",
    ]);
    settingsService.getSettings.and.callFake(() => settings as any);

    TestBed.configureTestingModule({
      providers: [{ provide: SettingsService, useValue: settingsService }],
    });
    service = TestBed.inject(DemoConfigService);
  });

  it("reads saved demoConfig when opened", () => {
    expect(service.isOpen()).toBeFalse();
    service.open();
    expect(service.isOpen()).toBeTrue();
    expect(service.config()).toEqual({ minLapTimeMs: 2500, numSegments: 3 });
  });

  it("closes without saving on close()", () => {
    service.open();
    service.close();
    expect(service.isOpen()).toBeFalse();
    expect(settingsService.saveSettings).not.toHaveBeenCalled();
  });

  it("persists demoConfig to SettingsService and closes on save()", () => {
    const updated: IDemoConfig = { minLapTimeMs: 4100, numSegments: 4 };
    service.open();
    service.save(updated);

    expect(service.isOpen()).toBeFalse();
    expect(service.config()).toEqual(updated);
    expect(settings.demoConfig).toEqual(updated);
    expect(settingsService.saveSettings).toHaveBeenCalledWith(settings as any);
  });

  it("starts the demo only after Start Demo saves the settings", () => {
    const start = jasmine.createSpy("start");
    service.openForStart(start);
    expect(service.isOpen()).toBeTrue();
    expect(service.startMode()).toBeTrue();
    expect(start).not.toHaveBeenCalled();

    service.save({ minLapTimeMs: 3000 });
    expect(settingsService.saveSettings).toHaveBeenCalled();
    expect(start).toHaveBeenCalledTimes(1);
    expect(service.isOpen()).toBeFalse();
    expect(service.startMode()).toBeFalse();
  });

  it("starts nothing when the settings are cancelled", () => {
    const start = jasmine.createSpy("start");
    service.openForStart(start);
    service.close();
    service.save({});
    expect(start).not.toHaveBeenCalled();
  });

  it("opens in plain settings mode after a start was cancelled", () => {
    service.openForStart(() => undefined);
    service.close();
    service.open();
    expect(service.startMode()).toBeFalse();
  });
});
