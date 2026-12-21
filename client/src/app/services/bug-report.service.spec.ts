import {
  HttpClientTestingModule,
  HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { of } from "rxjs";
import { DataService } from "@app/data.service";

import deJson from "../../assets/i18n/de.json";
import enJson from "../../assets/i18n/en.json";
import esJson from "../../assets/i18n/es.json";
import frJson from "../../assets/i18n/fr.json";
import itJson from "../../assets/i18n/it.json";
import nlJson from "../../assets/i18n/nl.json";
import ptJson from "../../assets/i18n/pt.json";
import { BugReportService } from "./bug-report.service";

describe("BugReportService", () => {
  let service: BugReportService;
  let httpMock: HttpTestingController;
  let mockRouter: { url: string };
  let mockDataService: {
    baseUrl: string;
    getBaseUrl: () => string;
    getServerVersion: jasmine.Spy;
  };

  beforeEach(() => {
    localStorage.clear();
    mockRouter = { url: "/track-editor?id=t1" };
    mockDataService = {
      baseUrl: "http://localhost:7070",
      getBaseUrl: () => "http://localhost:7070",
      getServerVersion: jasmine
        .createSpy("getServerVersion")
        .and.returnValue(of("1.2.0")),
    };

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        BugReportService,
        { provide: Router, useValue: mockRouter },
        { provide: DataService, useValue: mockDataService },
      ],
    });

    service = TestBed.inject(BugReportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("should resolve short page names from routes", () => {
    expect(service.resolveShortPageName("/track-editor?id=t1")).toBe(
      "Track Editor",
    );
    expect(service.resolveShortPageName("/raceday-setup")).toBe(
      "Raceday Setup",
    );
    expect(service.resolveShortPageName("/default-raceday")).toBe("Raceday");
    expect(service.resolveShortPageName("/elo-explorer")).toBe("ELO Explorer");
    expect(service.resolveShortPageName("/")).toBe("Raceday Setup");
  });

  it("should open modal with derived page name and build title/body template", () => {
    service.open();
    expect(service.isOpen()).toBeTrue();
    expect(service.activePageName()).toBe("Track Editor");
    expect(service.buildDefaultTitle("Track Editor")).toBe(
      "[Track Editor] -- ",
    );

    const body = service.buildDefaultBody("Track Editor", "1.2.0");
    expect(body).toContain("### What happened?");
    expect(body).toContain("### Steps to reproduce");
    expect(body).toContain("Page: Track Editor");
    expect(body).toContain("Server Version: 1.2.0");
  });

  it("should persist and clear GitHub username in localStorage", () => {
    service.saveGithubUsername("@daufderheide");
    expect(service.getSavedGithubUsername()).toBe("daufderheide");
    service.saveGithubUsername("");
    expect(service.getSavedGithubUsername()).toBe("");
  });

  it("should fetch scrubbed logs, lookup GitHub user, and submit report", () => {
    service.getScrubbedLogs().subscribe((res) => {
      expect(res.available).toBeTrue();
      expect(res.logs).toBe("scrubbed");
    });
    const logsReq = httpMock.expectOne(
      "http://localhost:7070/api/bug-report/logs",
    );
    expect(logsReq.request.method).toBe("GET");
    logsReq.flush({ logs: "scrubbed", lineCount: 1, available: true });

    service.lookupGithubUser("daufderheide").subscribe((res) => {
      expect(res.exists).toBeTrue();
      expect(res.login).toBe("daufderheide");
    });
    const userReq = httpMock.expectOne(
      "http://localhost:7070/api/bug-report/github-user?username=daufderheide",
    );
    expect(userReq.request.method).toBe("GET");
    userReq.flush({ exists: true, login: "daufderheide", name: "Dave" });

    service
      .submitBugReport({
        title: "[Track Editor] -- Bug",
        body: "Body",
        includeLogs: true,
        screenshots: [],
      })
      .subscribe((res) => {
        expect(res.ok).toBeTrue();
        expect(res.issueNumber).toBe(101);
      });
    const submitReq = httpMock.expectOne(
      "http://localhost:7070/api/bug-report/submit",
    );
    expect(submitReq.request.method).toBe("POST");
    submitReq.flush({
      ok: true,
      issueNumber: 101,
      issueUrl: "https://github.com/daufderheide/racecoordinator_ai/issues/101",
    });
  });

  it("should store and clear prefill data when opened with a prefill payload", () => {
    service.open("Ignored Page", {
      title: "[AI Assistant] Bad reply",
      body: "### Exact Prompt\nTest",
      pageName: "AI Assistant (Track Editor)",
      includeLogs: false,
    });

    expect(service.isOpen()).toBeTrue();
    expect(service.activePageName()).toBe("AI Assistant (Track Editor)");
    expect(service.prefillData()?.title).toBe("[AI Assistant] Bad reply");
    expect(service.prefillData()?.includeLogs).toBeFalse();

    service.close();
    expect(service.isOpen()).toBeFalse();
    expect(service.prefillData()).toBeNull();
  });

  it("should have identical Report a Bug menu labels without ellipses across Raceday Setup, Raceday, and all 7 languages", () => {
    const i18nFiles = [
      { lang: "en", json: enJson },
      { lang: "de", json: deJson },
      { lang: "es", json: esJson },
      { lang: "fr", json: frJson },
      { lang: "it", json: itJson },
      { lang: "nl", json: nlJson },
      { lang: "pt", json: ptJson },
    ];

    for (const { lang, json } of i18nFiles) {
      const rds = (json as Record<string, string>)["RDS_MENU_REPORT_BUG"];
      const rd = (json as Record<string, string>)["RD_MENU_REPORT_BUG"];
      const toolbar = (json as Record<string, string>)["TOOLBAR_REPORT_BUG"];

      expect(rds)
        .withContext(`RDS_MENU_REPORT_BUG in ${lang}.json`)
        .toBeTruthy();
      expect(rd).withContext(`RD_MENU_REPORT_BUG in ${lang}.json`).toBeTruthy();
      expect(rds.endsWith("..."))
        .withContext(`RDS_MENU_REPORT_BUG ellipsis in ${lang}.json`)
        .toBeFalse();
      expect(rd.endsWith("..."))
        .withContext(`RD_MENU_REPORT_BUG ellipsis in ${lang}.json`)
        .toBeFalse();
      expect(rds)
        .withContext(
          `RDS_MENU_REPORT_BUG vs RD_MENU_REPORT_BUG in ${lang}.json`,
        )
        .toBe(rd);
      expect(rds)
        .withContext(
          `RDS_MENU_REPORT_BUG vs TOOLBAR_REPORT_BUG in ${lang}.json`,
        )
        .toBe(toolbar);
    }
  });
});
