import { signal } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { of, throwError } from "rxjs";
import { BugReportService } from "@app/services/bug-report.service";
import { TranslationService } from "@app/services/translation.service";

import { BugReportModalComponent } from "./bug-report-modal.component";

describe("BugReportModalComponent", () => {
  let component: BugReportModalComponent;
  let fixture: ComponentFixture<BugReportModalComponent>;
  let isOpenSignal: ReturnType<typeof signal<boolean>>;
  let activePageSignal: ReturnType<typeof signal<string>>;
  let prefillSignal: ReturnType<typeof signal<any>>;
  let bugReportServiceSpy: jasmine.SpyObj<BugReportService> & {
    isOpen: typeof isOpenSignal;
    activePageName: typeof activePageSignal;
    prefillData: typeof prefillSignal;
  };
  let translationServiceSpy: jasmine.SpyObj<TranslationService>;

  beforeEach(async () => {
    isOpenSignal = signal(false);
    activePageSignal = signal("Track Editor");
    prefillSignal = signal(null);

    const spy = jasmine.createSpyObj("BugReportService", [
      "close",
      "buildDefaultTitle",
      "buildDefaultBody",
      "getSavedGithubUsername",
      "saveGithubUsername",
      "getServerVersion",
      "getScrubbedLogs",
      "lookupGithubUser",
      "submitBugReport",
    ]);
    spy.isOpen = isOpenSignal;
    spy.activePageName = activePageSignal;
    spy.prefillData = prefillSignal;
    spy.buildDefaultTitle.and.callFake((p: string) => `[${p}] -- `);
    spy.buildDefaultBody.and.callFake(
      (p: string, v: string) => `Page: ${p}\nServer: ${v}`,
    );
    spy.getSavedGithubUsername.and.returnValue("");
    spy.getServerVersion.and.returnValue(of("1.2.0"));
    spy.getScrubbedLogs.and.returnValue(
      of({ logs: "INFO scrubbed log", lineCount: 1, available: true }),
    );
    spy.lookupGithubUser.and.returnValue(
      of({ exists: true, login: "daufderheide", name: "Dave" }),
    );
    spy.submitBugReport.and.returnValue(
      of({
        ok: true,
        issueNumber: 321,
        issueUrl:
          "https://github.com/daufderheide/racecoordinator_ai/issues/321",
      }),
    );
    bugReportServiceSpy = spy as any;

    translationServiceSpy = jasmine.createSpyObj("TranslationService", [
      "translate",
    ]);
    translationServiceSpy.translate.and.callFake((key: string) => key);

    await TestBed.configureTestingModule({
      imports: [BugReportModalComponent],
      providers: [
        { provide: BugReportService, useValue: bugReportServiceSpy },
        { provide: TranslationService, useValue: translationServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BugReportModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should prefill subject and body when opened", fakeAsync(() => {
    isOpenSignal.set(true);
    fixture.detectChanges();
    tick();

    expect(component.title).toBe("[Track Editor] -- ");
    expect(component.body).toContain("Page: Track Editor");
    expect(component.body).toContain("Server: 1.2.0");
    expect(component.includeLogs).toBeTrue();
    expect(component.scrubbedLogs).toBe("INFO scrubbed log");
  }));

  it("should block submit if GitHub username lookup reports not_found", fakeAsync(() => {
    bugReportServiceSpy.lookupGithubUser.and.returnValue(
      throwError(() => ({ status: 404 })),
    );
    isOpenSignal.set(true);
    fixture.detectChanges();
    tick();

    component.githubUsername = "forum-handle-not-on-github";
    component.verifyGithubUsername();
    tick();

    expect(component.githubLookupState).toBe("not_found");
    expect(component.canSubmit).toBeFalse();

    // Clearing username re-enables submit
    component.githubUsername = "";
    component.onGithubUsernameChange();
    expect(component.canSubmit).toBeTrue();
  }));

  it("should submit report and show returned GitHub issue number and URL", fakeAsync(() => {
    isOpenSignal.set(true);
    fixture.detectChanges();
    tick();

    component.title = "[Track Editor] -- Test bug";
    component.githubUsername = "@daufderheide";
    component.verifyGithubUsername();
    tick();
    expect(component.githubLookupState).toBe("found");

    component.submit();
    tick();

    expect(bugReportServiceSpy.saveGithubUsername).toHaveBeenCalledWith(
      "daufderheide",
    );
    expect(bugReportServiceSpy.submitBugReport).toHaveBeenCalledWith(
      jasmine.objectContaining({
        title: "[Track Editor] -- Test bug",
        githubUsername: "daufderheide",
        includeLogs: true,
        logs: "INFO scrubbed log",
      }),
    );
    expect(component.createdIssueNumber).toBe(321);
    expect(component.createdIssueUrl).toBe(
      "https://github.com/daufderheide/racecoordinator_ai/issues/321",
    );
  }));

  it("should omit logs when user opts out", fakeAsync(() => {
    isOpenSignal.set(true);
    fixture.detectChanges();
    tick();

    component.includeLogs = false;
    component.submit();
    tick();

    expect(bugReportServiceSpy.submitBugReport).toHaveBeenCalledWith(
      jasmine.objectContaining({
        includeLogs: false,
        logs: "",
      }),
    );
  }));

  it("should validate screenshot MIME type and size limits", () => {
    const invalidFile = new File(["<svg/>"], "bad.svg", {
      type: "image/svg+xml",
    });
    component.addScreenshotFiles([invalidFile]);
    expect(component.screenshotError).toBe("BUG_REPORT_ERR_IMAGE_TYPE");
    expect(component.screenshots.length).toBe(0);
  });

  it("should preserve custom prefill title/body and fill server version placeholder", fakeAsync(() => {
    prefillSignal.set({
      title: "[AI Assistant (track-editor)] Bad interface answer",
      body: "### Question\nWhat interfaces?\n- Server Version: pending\n- Client: 1.2.0",
      pageName: "AI Assistant (Track Editor)",
      includeLogs: true,
    });
    activePageSignal.set("AI Assistant (Track Editor)");
    isOpenSignal.set(true);
    fixture.detectChanges();
    tick();

    expect(component.title).toBe(
      "[AI Assistant (track-editor)] Bad interface answer",
    );
    expect(component.body).toContain("### Question");
    expect(component.body).toContain("- Server Version: 1.2.0");
    expect(component.body).not.toContain("- Server Version: pending");
  }));
});
