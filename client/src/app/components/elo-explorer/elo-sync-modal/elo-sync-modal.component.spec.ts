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

  describe("same person questions (#1328)", () => {
    const question = {
      local_id: "dB1",
      local_name: "Dave",
      local_nickname: "Speedy",
      remote_name: "Dave",
      remote_nickname: "Dave",
      home_track: "Track A",
      conflict_type: "NAME_COLLISION",
      uid_a: "uid-here",
      uid_b: "uid-there",
    };
    const link = {
      uid_a: "uid-1",
      uid_b: "uid-2",
      name_a: "Alice",
      nickname_a: "Ally",
      here_a: true,
      name_b: "Alice",
      nickname_b: "Ally",
      home_track_b: "Track A",
    };

    function show(extra: Record<string, unknown>) {
      fixture.componentRef.setInput("status", {
        ...component.status()!,
        ...extra,
      });
      fixture.detectChanges();
    }

    it("answers Same person and Different people with both driver ids", () => {
      show({ conflicts: [question] });
      const answers: unknown[] = [];
      component.answerPerson.subscribe((a) => answers.push(a));

      const buttons: HTMLButtonElement[] = Array.from(
        fixture.nativeElement.querySelectorAll("#elo-sync-questions .person-btn"),
      );
      expect(buttons.length).toBe(2);
      buttons[0].click();
      buttons[1].click();

      expect(answers).toEqual([
        { uidA: "uid-here", uidB: "uid-there", same: true },
        { uidA: "uid-here", uidB: "uid-there", same: false },
      ]);
      expect(
        fixture.nativeElement.querySelector("#elo-sync-questions").textContent,
      ).toContain("Track A");
    });

    it("shows the old hint for drivers from an older app", () => {
      show({
        conflicts: [{ ...question, uid_a: undefined, uid_b: undefined }],
      });
      expect(
        fixture.nativeElement.querySelector("#elo-sync-questions .person-btn"),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector(
          "#elo-sync-questions .person-hint",
        ),
      ).not.toBeNull();
    });

    it("hides the answer buttons from someone who can't edit", () => {
      fixture.componentRef.setInput("canEdit", false);
      show({ conflicts: [question], linked_people: [link] });
      expect(fixture.nativeElement.querySelector(".person-btn")).toBeNull();
    });

    it("lists linked drivers and unlinks one", () => {
      show({ linked_people: [link] });
      const answers: unknown[] = [];
      component.answerPerson.subscribe((a) => answers.push(a));

      const linked = fixture.nativeElement.querySelector("#elo-sync-linked");
      expect(linked.textContent).toContain("Track A");
      linked.querySelector(".person-btn").click();

      expect(answers).toEqual([{ uidA: "uid-1", uidB: "uid-2", same: false }]);
    });

    it("marks a question about the same name and nickname as an exact match", () => {
      show({
        conflicts: [
          question,
          { ...question, local_id: "d2", conflict_type: "EXACT_MATCH" },
        ],
      });
      const tags = fixture.nativeElement.querySelectorAll(
        "#elo-sync-questions .exact-match",
      );
      expect(tags.length).toBe(1);
      expect(tags[0].textContent).toContain("ELO_SYNC_EXACT_MATCH");
    });

    it("shows neither list when there's nothing to answer or unlink", () => {
      show({ conflicts: [], linked_people: [] });
      expect(fixture.nativeElement.querySelector("#elo-sync-questions")).toBeNull();
      expect(fixture.nativeElement.querySelector("#elo-sync-linked")).toBeNull();
    });
  });

  it("shares lap times only when the club switches it on (#1328)", () => {
    const box: HTMLInputElement = fixture.nativeElement.querySelector(
      "#sync-lap-times-checkbox",
    );
    expect(box).not.toBeNull();
    expect(component.sendLapTimes()).toBeFalse();
    expect(component.isDirty()).toBeFalse();

    const saveSpy = jasmine.createSpy("saveConfig");
    component.saveConfig.subscribe(saveSpy);
    component.sendLapTimes.set(true);
    expect(component.isDirty()).toBeTrue();
    component.onSaveConfig();
    expect(saveSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({ send_lap_times: true }),
    );

    fixture.componentRef.setInput("status", {
      ...component.status()!,
      send_lap_times: true,
    });
    fixture.detectChanges();
    expect(component.sendLapTimes()).toBeTrue();
    expect(component.isDirty()).toBeFalse();
  });
});
