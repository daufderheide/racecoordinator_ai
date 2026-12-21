import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { Observable, of } from "rxjs";
import { catchError } from "rxjs/operators";
import { DataService } from "@app/data.service";
import { getClientVersion } from "@app/version";

export interface ScrubbedLogsResponse {
  logs: string;
  lineCount: number;
  available: boolean;
}

export interface GithubUserLookupResponse {
  exists: boolean;
  statusCode?: number;
  login?: string;
  name?: string;
  avatarUrl?: string;
  error?: string;
}

export interface BugScreenshotPayload {
  filename: string;
  contentType: string;
  dataBase64: string;
}

export interface BugReportSubmitPayload {
  title: string;
  body: string;
  githubUsername?: string;
  includeLogs: boolean;
  logs?: string;
  screenshots: BugScreenshotPayload[];
}

export interface BugReportSubmitResponse {
  ok: boolean;
  statusCode?: number;
  issueNumber?: number;
  issueUrl?: string;
  reportId?: string;
  error?: string;
}

export interface BugReportPrefill {
  title?: string;
  body?: string;
  pageName?: string;
  includeLogs?: boolean;
}

const GITHUB_USERNAME_STORAGE_KEY = "rc_bug_report_github_user";

const ROUTE_PAGE_NAMES: { prefix: string; name: string }[] = [
  { prefix: "/raceday-setup", name: "Raceday Setup" },
  { prefix: "/default-raceday", name: "Raceday" },
  { prefix: "/raceday", name: "Raceday" },
  { prefix: "/driver-editor", name: "Driver Editor" },
  { prefix: "/team-editor", name: "Team Editor" },
  { prefix: "/car-editor", name: "Slot Car Editor" },
  { prefix: "/car-stats", name: "Car Stats" },
  { prefix: "/track-editor", name: "Track Editor" },
  { prefix: "/race-editor", name: "Race Editor" },
  { prefix: "/event-editor", name: "Event Editor" },
  { prefix: "/season-editor", name: "Season Editor" },
  { prefix: "/ui-editor", name: "UI Editor" },
  { prefix: "/layout-editor", name: "Layout Editor" },
  { prefix: "/asset-manager", name: "Asset Manager" },
  { prefix: "/custom-rotation-editor", name: "Custom Rotation Editor" },
  { prefix: "/database-manager", name: "Database Manager" },
  { prefix: "/elo-explorer", name: "ELO Explorer" },
  { prefix: "/elo-rankings", name: "ELO Rankings" },
  { prefix: "/driver-station", name: "Driver Station" },
  { prefix: "/driver-view", name: "Driver View" },
  { prefix: "/heat-results", name: "Heat Results" },
  { prefix: "/modify-heats", name: "Modify Heats" },
  { prefix: "/race-results", name: "Race Results" },
  { prefix: "/season-results", name: "Season Results" },
  { prefix: "/prediction-results", name: "Prediction Results" },
  { prefix: "/driver-results", name: "Driver Results" },
  { prefix: "/display-client", name: "Display Client" },
];

@Injectable({
  providedIn: "root",
})
export class BugReportService {
  private http = inject(HttpClient);
  private dataService = inject(DataService, { optional: true });
  private router = inject(Router, { optional: true });

  readonly isOpen = signal(false);
  readonly activePageName = signal("Raceday Setup");
  readonly prefillData = signal<BugReportPrefill | null>(null);

  open(explicitPageName?: string, prefill?: BugReportPrefill): void {
    const pageName =
      prefill?.pageName ||
      explicitPageName ||
      this.resolveShortPageName(this.router?.url || "");
    this.prefillData.set(prefill || null);
    this.activePageName.set(pageName);
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
    this.prefillData.set(null);
  }

  resolveShortPageName(url: string): string {
    const cleanPath = (url || "").split("?")[0].split("#")[0].trim();
    if (!cleanPath || cleanPath === "/") {
      return "Raceday Setup";
    }
    const match = ROUTE_PAGE_NAMES.find(
      (entry) =>
        cleanPath === entry.prefix || cleanPath.startsWith(`${entry.prefix}/`),
    );
    if (match) {
      return match.name;
    }
    const segment = cleanPath.replace(/^\/+/, "").split("/")[0];
    if (!segment) {
      return "Raceday Setup";
    }
    return segment
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  getBrowserOsSummary(): string {
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    let browser = "Unknown Browser";
    if (/Edg\//i.test(ua)) {
      browser = "Edge";
    } else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) {
      browser = "Chrome";
    } else if (/Firefox\//i.test(ua)) {
      browser = "Firefox";
    } else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) {
      browser = "Safari";
    }

    let os = "Unknown OS";
    if (/Windows/i.test(ua)) {
      os = "Windows";
    } else if (/Mac OS X|Macintosh/i.test(ua)) {
      os = "macOS";
    } else if (/Linux/i.test(ua)) {
      os = "Linux";
    }
    return `${browser} on ${os}`;
  }

  buildDefaultTitle(pageName: string): string {
    return `[${pageName || "Race Coordinator AI"}] -- `;
  }

  buildDefaultBody(pageName: string, serverVersion: string): string {
    const clientVersion = getClientVersion(serverVersion);
    const resolvedServer = serverVersion || "unknown";
    const envSummary = this.getBrowserOsSummary();
    return [
      "### What happened?",
      "",
      "",
      "### Steps to reproduce",
      "1. ",
      "",
      "### Environment",
      `- Page: ${pageName}`,
      `- Client Version: ${clientVersion}`,
      `- Server Version: ${resolvedServer}`,
      `- Browser / OS: ${envSummary}`,
    ].join("\n");
  }

  getSavedGithubUsername(): string {
    try {
      return localStorage.getItem(GITHUB_USERNAME_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  }

  saveGithubUsername(username: string): void {
    try {
      const cleaned = (username || "").trim().replace(/^@+/, "");
      if (cleaned) {
        localStorage.setItem(GITHUB_USERNAME_STORAGE_KEY, cleaned);
      } else {
        localStorage.removeItem(GITHUB_USERNAME_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  getServerVersion(): Observable<string> {
    if (!this.dataService?.getServerVersion) {
      return of("");
    }
    return this.dataService.getServerVersion().pipe(catchError(() => of("")));
  }

  private getBaseUrl(): string {
    return this.dataService?.getBaseUrl?.() || this.dataService?.baseUrl || "";
  }

  getScrubbedLogs(): Observable<ScrubbedLogsResponse> {
    return this.http.get<ScrubbedLogsResponse>(
      `${this.getBaseUrl()}/api/bug-report/logs`,
    );
  }

  lookupGithubUser(username: string): Observable<GithubUserLookupResponse> {
    const params = new HttpParams().set("username", username);
    return this.http.get<GithubUserLookupResponse>(
      `${this.getBaseUrl()}/api/bug-report/github-user`,
      { params },
    );
  }

  submitBugReport(
    payload: BugReportSubmitPayload,
  ): Observable<BugReportSubmitResponse> {
    return this.http.post<BugReportSubmitResponse>(
      `${this.getBaseUrl()}/api/bug-report/submit`,
      payload,
    );
  }
}
