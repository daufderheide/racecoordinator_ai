import { ComponentFixture, TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import { EloExplorerService } from "@app/services/elo-explorer.service";
import { TranslationService } from "@app/services/translation.service";

import { EloSyncModalComponent } from "./elo-sync-modal.component";

describe("EloSyncModalComponent", () => {
  let fixture: ComponentFixture<EloSyncModalComponent>;
  let component: EloSyncModalComponent;
  const mockEloService = jasmine.createSpyObj("EloExplorerService", [
    "getSyncKey",
  ]);

  beforeEach(async () => {
    mockEloService.getSyncKey.calls.reset();
    mockEloService.getSyncKey.and.returnValue(of({ track_key: "secret-1234" }));

    await TestBed.configureTestingModule({
      imports: [EloSyncModalComponent],
      providers: [
        {
          provide: EloExplorerService,
          useValue: mockEloService,
        },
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
      default_hub_available: true,
      using_default_hub: false,
      club_id: "austin-club",
      club_name: "Austin Club",
      track_id: "trk-1",
      location: "Austin, TX",
      has_track_key: true,
      track_key_hint: "••••1234",
      website_url: "https://site.example.test/#/club/austin-club",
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

  it("should not render legacy community card and should emit club_name and location", () => {
    expect(
      fixture.nativeElement.querySelector("#elo-community-card"),
    ).toBeNull();

    const saveSpy = jasmine.createSpy("saveConfig");
    component.saveConfig.subscribe(saveSpy);
    component.clubName.set("Ohio Club");
    component.location.set("Cleveland, OH");
    component.trackKey.set("new-secret");
    component.onSaveConfig();

    expect(saveSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        enabled: true,
        cloud_enabled: true,
        club_name: "Ohio Club",
        location: "Cleveland, OH",
        track_key: "new-secret",
      }),
    );
  });

  it("should require club_name when sync is enabled", () => {
    component.clubName.set("   ");
    fixture.detectChanges();
    const saveBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-save-config-btn",
    );
    expect(component.isFormValid()).toBeFalse();
    expect(saveBtn.disabled).toBeTrue();

    component.location.set("");
    component.clubName.set("New Club");
    fixture.detectChanges();
    expect(component.isFormValid()).toBeTrue();
    expect(saveBtn.disabled).toBeFalse();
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

  it("should allow Cloud actions when hub_url is blank and default hub is available", () => {
    const current = component.status()!;
    fixture.componentRef.setInput("status", {
      ...current,
      hub_url: "",
      default_hub_available: true,
      using_default_hub: true,
    });
    fixture.detectChanges();

    const syncBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-cloud-now-btn",
    );
    const expBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-export-usb-btn",
    );
    expect(syncBtn.disabled).toBeFalse();
    expect(expBtn.disabled).toBeFalse();

    fixture.componentRef.setInput("status", {
      ...current,
      hub_url: "",
      default_hub_available: false,
      using_default_hub: false,
    });
    fixture.detectChanges();
    expect(component.isCloudReady()).toBeFalse();
    expect(syncBtn.disabled).toBeTrue();

    fixture.componentRef.setInput("status", {
      ...current,
      enabled: false,
      hub_url: "",
    });
    fixture.detectChanges();
    expect(component.isUsbReady()).toBeFalse();
    expect(component.isCloudReady()).toBeFalse();
  });

  it("should reveal saved access key without marking dirty and render website link", () => {
    const websiteLink: HTMLAnchorElement = fixture.nativeElement.querySelector(
      "#sync-open-website-btn",
    );
    expect(websiteLink).toBeTruthy();
    expect(websiteLink.getAttribute("href")).toBe(
      "https://site.example.test/#/club/austin-club",
    );

    const toggleBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      "#sync-toggle-key-btn",
    );
    toggleBtn.click();
    fixture.detectChanges();

    expect(mockEloService.getSyncKey).toHaveBeenCalled();
    expect(component.trackKey()).toBe("secret-1234");
    expect(component.isDirty()).toBeFalse();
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
    syncBtn.click();
    expBtn.click();

    expect(syncSpy).toHaveBeenCalledWith(false);
    expect(exportSpy).toHaveBeenCalledWith(false);
  });
});
