import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import { EloSyncModalComponent } from "./elo-sync-modal.component";

describe("EloSyncModalComponent", () => {
  let fixture: ComponentFixture<EloSyncModalComponent>;
  let component: EloSyncModalComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EloSyncModalComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: { translate: (k: string) => k },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EloSyncModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("visible", true);
    fixture.componentRef.setInput("canEdit", true);
    fixture.componentRef.setInput("status", {
      enabled: true,
      cloud_enabled: true,
      hub_url: "https://hub.example.dev",
      club_id: "austin-club",
      track_id: "trk-1",
      track_name: "Garage 1",
      has_track_key: true,
      track_key_hint: "••••1234",
      auto_sync: true,
      last_sync_at: 1000,
      last_sync_status: "SYNCED",
      last_sync_error: "",
      pending_count: 2,
      synced_races_count: 5,
      synced_drivers_count: 8,
      conflicts: [],
    });
    fixture.detectChanges();
  });

  it("should populate fields from status and emit saveConfig", () => {
    const saveSpy = jasmine.createSpy("saveConfig");
    component.saveConfig.subscribe(saveSpy);
    component.clubId.set("ohio-club");
    component.trackKey.set("new-secret");
    component.onSaveConfig();

    expect(saveSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        enabled: true,
        cloud_enabled: true,
        club_id: "ohio-club",
        track_key: "new-secret",
      }),
    );
  });

  it("should disable Save when clean and disable Sync/USB actions while dirty", () => {
    const saveBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-save-config-btn",
    );
    const syncBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-cloud-now-btn",
    );
    const relayBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-relay-usb-btn",
    );
    const expBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-export-usb-btn",
    );
    const impBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-import-usb-btn",
    );

    // Clean + valid saved config: Save disabled, USB/Cloud actions enabled
    expect(component.isDirty()).toBeFalse();
    expect(saveBtn.disabled).toBeTrue();
    expect(syncBtn.disabled).toBeFalse();
    expect(relayBtn.disabled).toBeFalse();
    expect(expBtn.disabled).toBeFalse();
    expect(impBtn.disabled).toBeFalse();
    expect(
      fixture.nativeElement.querySelector("#sync-unsaved-hint"),
    ).toBeNull();

    // Per-action checkboxes should NOT mark settings dirty
    component.exportAllLocal.set(true);
    component.pushAllOnSync.set(true);
    fixture.detectChanges();
    expect(component.isDirty()).toBeFalse();
    expect(saveBtn.disabled).toBeTrue();
    expect(syncBtn.disabled).toBeFalse();

    // Editing a persisted setting marks dirty, enables Save, disables actions
    component.hubUrl.set("https://new-worker.workers.dev");
    fixture.detectChanges();
    expect(component.isDirty()).toBeTrue();
    expect(saveBtn.disabled).toBeFalse();
    expect(syncBtn.disabled).toBeTrue();
    expect(relayBtn.disabled).toBeTrue();
    expect(expBtn.disabled).toBeTrue();
    expect(impBtn.disabled).toBeTrue();
    expect(
      fixture.nativeElement.querySelector("#sync-unsaved-hint"),
    ).toBeTruthy();

    // Saving updates status so dirty clears again
    const current = component.status()!;
    fixture.componentRef.setInput("status", {
      ...current,
      hub_url: "https://new-worker.workers.dev",
    });
    fixture.detectChanges();
    expect(component.isDirty()).toBeFalse();
    expect(saveBtn.disabled).toBeTrue();
    expect(syncBtn.disabled).toBeFalse();
    expect(expBtn.disabled).toBeFalse();
  });

  it("should disable Cloud and USB actions when saved settings are incomplete or disabled", () => {
    const current = component.status()!;
    fixture.componentRef.setInput("status", {
      ...current,
      hub_url: "",
    });
    fixture.detectChanges();

    const syncBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-cloud-now-btn",
    );
    const expBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-export-usb-btn",
    );
    expect(syncBtn.disabled).toBeTrue();
    expect(expBtn.disabled).toBeFalse();

    fixture.componentRef.setInput("status", {
      ...current,
      enabled: false,
      hub_url: "",
    });
    fixture.detectChanges();
    expect(component.isUsbReady()).toBeFalse();
    expect(component.isCloudReady()).toBeFalse();
  });

  it("should emit syncNow and exportBundle actions", () => {
    const syncSpy = jasmine.createSpy("syncNow");
    const exportSpy = jasmine.createSpy("exportBundle");
    component.syncNow.subscribe(syncSpy);
    component.exportBundle.subscribe(exportSpy);

    const syncBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-cloud-now-btn",
    );
    const expBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-export-usb-btn",
    );
    expect(syncBtn).toBeTruthy();
    expect(expBtn).toBeTruthy();
    syncBtn.click();
    expBtn.click();

    expect(syncSpy).toHaveBeenCalledWith(false);
    expect(exportSpy).toHaveBeenCalledWith(false);
  });
});
