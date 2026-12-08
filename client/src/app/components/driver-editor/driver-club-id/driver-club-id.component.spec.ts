import { HttpErrorResponse } from "@angular/common/http";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { BehaviorSubject, of, throwError } from "rxjs";
import { Role } from "@app/models/role";
import { AuthService } from "@app/services/auth.service";
import {
  EloClubPerson,
  EloDriverClubId,
  EloExplorerService,
  EloSyncStatus,
} from "@app/services/elo-explorer.service";
import { TranslationService } from "@app/services/translation.service";

import { DriverClubIdComponent } from "./driver-club-id.component";

describe("DriverClubIdComponent", () => {
  let fixture: ComponentFixture<DriverClubIdComponent>;
  let component: DriverClubIdComponent;
  let elo: jasmine.SpyObj<EloExplorerService>;
  let role: BehaviorSubject<Role>;

  const alice: EloClubPerson = {
    uid: "uid-there",
    name: "Alice Sprint",
    nickname: "Ally",
    home_track: "Track A",
    here: false,
  };
  const view = (links: EloClubPerson[] = []): EloDriverClubId => ({
    driver_id: "d1",
    uid: "uid-here",
    sync_enabled: true,
    links,
  });

  const el = (selector: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(selector);

  function open(driverId = "d1"): void {
    fixture.componentRef.setInput("driverId", driverId);
    fixture.detectChanges();
  }

  function paste(uid: string): void {
    component.pasted = uid;
    component.onPasted();
    component.check();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    elo = jasmine.createSpyObj("EloExplorerService", [
      "getDriverClubId",
      "lookupClubPerson",
      "linkDriverClubId",
      "answerSyncPerson",
    ]);
    elo.getDriverClubId.and.returnValue(of(view()));
    role = new BehaviorSubject<Role>(Role.DIRECTOR);

    await TestBed.configureTestingModule({
      imports: [DriverClubIdComponent],
      providers: [
        { provide: EloExplorerService, useValue: elo },
        { provide: AuthService, useValue: { currentRole$: role } },
        {
          provide: TranslationService,
          useValue: {
            translate: (key: string) => key,
            getCurrentLanguage: () => "en",
            translationsLoaded: () => true,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DriverClubIdComponent);
    component = fixture.componentInstance;
  });

  it("shows the driver's Club Sync id with a Copy button", () => {
    open();
    expect(elo.getDriverClubId).toHaveBeenCalledWith("d1");
    expect(el("#driver-club-id-value")?.textContent).toContain("uid-here");
    expect(el("#driver-club-id-copy-btn")).not.toBeNull();
  });

  it("copies the id", () => {
    const write = jasmine.createSpy("writeText").and.resolveTo();
    spyOnProperty(navigator, "clipboard", "get").and.returnValue({
      writeText: write,
    } as unknown as Clipboard);
    open();
    el("#driver-club-id-copy-btn")!.click();
    fixture.detectChanges();
    expect(write).toHaveBeenCalledWith("uid-here");
    expect(el("#driver-club-id-copy-btn")?.textContent).toContain(
      "DE_CLUB_ID_COPIED",
    );
  });

  it("shows nothing for a driver that isn't saved yet, or when the server can't say", () => {
    open("new");
    expect(elo.getDriverClubId).not.toHaveBeenCalled();
    expect(el("#driver-club-id-section")).toBeNull();

    elo.getDriverClubId.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );
    open("d9");
    expect(el("#driver-club-id-section")).toBeNull();
  });

  it("looks a pasted id up and links it", () => {
    elo.lookupClubPerson.and.returnValue(of(alice));
    elo.linkDriverClubId.and.returnValue(of(view([alice])));
    open();

    paste("  uid-there ");
    expect(elo.lookupClubPerson).toHaveBeenCalledWith("uid-there");
    expect(el("#driver-club-id-preview")?.textContent).toContain(
      "Alice Sprint",
    );

    el("#driver-club-id-link-btn")!.click();
    fixture.detectChanges();
    expect(elo.linkDriverClubId).toHaveBeenCalledWith("d1", "uid-there");
    expect(el("#driver-club-id-links")?.textContent).toContain("Track A");
    expect(el("#driver-club-id-preview")).toBeNull();
    expect(component.pasted).toBe("");
  });

  it("refuses this driver's own id without asking the server", () => {
    open();
    paste("UID-HERE");
    expect(elo.lookupClubPerson).not.toHaveBeenCalled();
    expect(el("#driver-club-id-error")?.textContent).toContain(
      "DE_CLUB_ID_ERROR_OWN",
    );
  });

  it("explains an unknown id and an id of another driver of this PC", () => {
    open();
    elo.lookupClubPerson.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );
    paste("uid-unknown");
    expect(el("#driver-club-id-error")?.textContent).toContain(
      "DE_CLUB_ID_ERROR_UNKNOWN",
    );
    expect(el("#driver-club-id-preview")).toBeNull();

    elo.lookupClubPerson.and.returnValue(of({ ...alice, here: true }));
    paste("uid-local");
    expect(el("#driver-club-id-error")?.textContent).toContain(
      "DE_CLUB_ID_ERROR_HERE",
    );
    expect(el("#driver-club-id-preview")).toBeNull();
  });

  it("unlinks with a Different people answer", () => {
    elo.getDriverClubId.and.returnValue(of(view([alice])));
    elo.answerSyncPerson.and.returnValue(of({} as EloSyncStatus));
    open();

    (el("#driver-club-id-links .btn-club-id") as HTMLButtonElement).click();

    expect(elo.answerSyncPerson).toHaveBeenCalledWith(
      "uid-here",
      "uid-there",
      false,
    );
    expect(elo.getDriverClubId).toHaveBeenCalledTimes(2);
  });

  it("lets only a director link and unlink", () => {
    role.next(Role.VIEWER);
    elo.getDriverClubId.and.returnValue(of(view([alice])));
    open();
    expect(el("#driver-club-id-value")).not.toBeNull();
    expect(el("#driver-club-id-input")).toBeNull();
    expect(el("#driver-club-id-links .btn-club-id")).toBeNull();
  });

  it("hides linking while Club Sync is off", () => {
    elo.getDriverClubId.and.returnValue(of({ ...view(), sync_enabled: false }));
    open();
    expect(el("#driver-club-id-value")).not.toBeNull();
    expect(el("#driver-club-id-input")).toBeNull();
  });
});
