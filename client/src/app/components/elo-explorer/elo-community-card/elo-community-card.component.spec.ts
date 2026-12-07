import { ComponentFixture, TestBed } from "@angular/core/testing";
import { of, throwError } from "rxjs";
import {
  EloCommunityStatus,
  EloExplorerService,
} from "@app/services/elo-explorer.service";
import { TranslationService } from "@app/services/translation.service";

import { EloCommunityCardComponent } from "./elo-community-card.component";

describe("EloCommunityCardComponent", () => {
  let fixture: ComponentFixture<EloCommunityCardComponent>;
  let component: EloCommunityCardComponent;
  let elo: jasmine.SpyObj<EloExplorerService>;

  const status = (over: Partial<EloCommunityStatus> = {}): EloCommunityStatus => ({
    available: true,
    enabled: false,
    registered: false,
    club_id: "",
    club_name: "",
    club_location: "",
    website_url: "",
    last_sent_at: 0,
    last_status: "IDLE",
    last_error: "",
    ...over,
  });

  const el = (sel: string) =>
    fixture.nativeElement.querySelector(sel) as HTMLElement | null;

  async function create(st: EloCommunityStatus, canEdit = true) {
    elo = jasmine.createSpyObj("EloExplorerService", [
      "getCommunityStatus",
      "updateCommunity",
      "sendCommunityNow",
    ]);
    elo.getCommunityStatus.and.returnValue(of(st));
    await TestBed.configureTestingModule({
      imports: [EloCommunityCardComponent],
      providers: [
        { provide: EloExplorerService, useValue: elo },
        { provide: TranslationService, useValue: { translate: (k: string) => k } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(EloCommunityCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("canEdit", canEdit);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it("says the website isn't available yet when there's no hub", async () => {
    await create(status({ available: false }));
    expect(el("#elo-community-state")?.textContent).toContain("ELO_COMMUNITY_STATE_SOON");
    expect(el("#elo-community-enabled")).toBeNull();
  });

  it("needs a club name before it can switch on", async () => {
    await create(status());
    component.enabled.set(true);
    fixture.detectChanges();
    expect(component.canSave()).toBeFalse();
    component.clubName.set("Basement Raceway");
    expect(component.canSave()).toBeTrue();
  });

  it("saves the settings and shows the new status", async () => {
    await create(status());
    elo.updateCommunity.and.returnValue(
      of(
        status({
          enabled: true,
          registered: true,
          club_name: "Basement Raceway",
          website_url: "https://example.test/#/club/basement",
        }),
      ),
    );
    component.enabled.set(true);
    component.clubName.set("  Basement Raceway ");
    component.clubLocation.set("Ohio");
    component.save();
    fixture.detectChanges();
    expect(elo.updateCommunity).toHaveBeenCalledWith({
      enabled: true,
      club_name: "Basement Raceway",
      club_location: "Ohio",
    });
    expect(el("#elo-community-state")?.textContent).toContain("ELO_COMMUNITY_STATE_ON");
    expect(el("#elo-community-website")?.getAttribute("href")).toBe(
      "https://example.test/#/club/basement",
    );
    expect(component.isDirty()).toBeFalse();
  });

  it("sends now only when shared and saved", async () => {
    await create(status({ enabled: true, registered: true, club_name: "Basement" }));
    expect(component.canSend()).toBeTrue();
    elo.sendCommunityNow.and.returnValue(
      of(status({ enabled: true, registered: true, club_name: "Basement", last_sent_at: 5, last_status: "SENT" })),
    );
    component.sendNow();
    expect(elo.sendCommunityNow).toHaveBeenCalled();
    expect(component.status()?.last_sent_at).toBe(5);

    component.clubName.set("Other");
    expect(component.canSend()).toBeFalse();
  });

  it("shows an error when saving fails", async () => {
    await create(status());
    elo.updateCommunity.and.returnValue(throwError(() => new Error("offline")));
    component.enabled.set(true);
    component.clubName.set("Basement");
    component.save();
    fixture.detectChanges();
    expect(component.error()).toBe("ELO_COMMUNITY_ERROR_SAVE");
    expect(component.busy()).toBeFalse();
  });

  it("is read-only for someone who can't edit", async () => {
    await create(status(), false);
    expect((el("#elo-community-enabled") as HTMLInputElement).disabled).toBeTrue();
    expect(component.canSave()).toBeFalse();
  });
});
