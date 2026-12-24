import {
  ChangeDetectorRef,
  Component,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  ViewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Subscription } from "rxjs";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  BugReportService,
  BugScreenshotPayload,
  GithubUserLookupResponse,
} from "@app/services/bug-report.service";
import { TranslationService } from "@app/services/translation.service";

export interface ScreenshotItem extends BugScreenshotPayload {
  previewUrl: string;
  sizeBytes: number;
}

const MAX_SCREENSHOTS = 5;
const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

@Component({
  standalone: true,
  selector: "app-bug-report-modal",
  templateUrl: "./bug-report-modal.component.html",
  styleUrls: ["./bug-report-modal.component.css"],
  imports: [FormsModule, TranslatePipe],
})
export class BugReportModalComponent implements OnDestroy {
  @ViewChild("bugDialog") dialogRef?: ElementRef<HTMLDialogElement>;

  public bugReportService = inject(BugReportService);
  private translationService = inject(TranslationService);
  private cdr = inject(ChangeDetectorRef);

  title = "";
  body = "";
  githubUsername = "";
  includeLogs = true;
  scrubbedLogs = "";
  logLineCount = 0;
  logsAvailable = false;
  logsLoading = false;
  showLogsPreview = false;

  screenshots: ScreenshotItem[] = [];
  screenshotError = "";
  isDragOver = false;

  githubLookupState: "idle" | "checking" | "found" | "not_found" | "error" =
    "idle";
  githubLookupResult: GithubUserLookupResponse | null = null;
  private lastVerifiedHandle = "";
  private hasCustomPrefillBody = false;

  isSubmitting = false;
  submitError = "";
  createdIssueNumber: number | null = null;
  createdIssueUrl = "";
  linkCopied = false;

  private subs: Subscription[] = [];

  constructor() {
    effect(() => {
      const open = this.bugReportService.isOpen();
      if (open) {
        this.onOpened();
      } else {
        this.closeNativeDialog();
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
    this.closeNativeDialog();
  }

  private onOpened(): void {
    const pageName = this.bugReportService.activePageName();
    this.resetFormState(pageName);
    this.showNativeDialog();
    this.loadInitialData(pageName);
  }

  private resetFormState(pageName: string): void {
    const prefill = this.bugReportService.prefillData?.() || null;
    this.title =
      prefill?.title ?? this.bugReportService.buildDefaultTitle(pageName);
    this.hasCustomPrefillBody = Boolean(prefill?.body);
    this.body =
      prefill?.body ?? this.bugReportService.buildDefaultBody(pageName, "");
    this.githubUsername = this.bugReportService.getSavedGithubUsername();
    this.includeLogs = prefill?.includeLogs ?? true;
    this.scrubbedLogs = "";
    this.logLineCount = 0;
    this.logsAvailable = false;
    this.logsLoading = true;
    this.showLogsPreview = false;
    this.screenshots = [];
    this.screenshotError = "";
    this.isDragOver = false;
    this.githubLookupState = "idle";
    this.githubLookupResult = null;
    this.lastVerifiedHandle = "";
    this.isSubmitting = false;
    this.submitError = "";
    this.createdIssueNumber = null;
    this.createdIssueUrl = "";
    this.linkCopied = false;
  }

  private loadInitialData(pageName: string): void {
    this.subs.forEach((s) => s.unsubscribe());
    this.subs = [];

    const defaultTemplateBeforeLoad = this.body;
    this.subs.push(
      this.bugReportService.getServerVersion().subscribe((serverVersion) => {
        if (!serverVersion) {
          return;
        }
        // Only update the template if the user hasn't started editing it yet
        if (this.hasCustomPrefillBody) {
          if (
            this.body === defaultTemplateBeforeLoad &&
            this.body.includes("- Server Version: pending")
          ) {
            this.body = this.body.replace(
              "- Server Version: pending",
              `- Server Version: ${serverVersion}`,
            );
            this.cdr.detectChanges();
          }
          return;
        }
        if (this.body === defaultTemplateBeforeLoad) {
          this.body = this.bugReportService.buildDefaultBody(
            pageName,
            serverVersion,
          );
          this.cdr.detectChanges();
        }
      }),
    );

    this.subs.push(
      this.bugReportService.getScrubbedLogs().subscribe({
        next: (res) => {
          this.logsLoading = false;
          this.logsAvailable = !!res?.available;
          this.scrubbedLogs = res?.logs || "";
          this.logLineCount = res?.lineCount || 0;
          this.cdr.detectChanges();
        },
        error: () => {
          this.logsLoading = false;
          this.logsAvailable = false;
          this.scrubbedLogs = "";
          this.logLineCount = 0;
          this.cdr.detectChanges();
        },
      }),
    );

    if (this.githubUsername) {
      this.verifyGithubUsername();
    }
  }

  private showNativeDialog(): void {
    setTimeout(() => {
      const dialog = this.dialogRef?.nativeElement;
      if (dialog && !dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
      this.cdr.detectChanges();
    }, 0);
  }

  private closeNativeDialog(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog && dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    if (!this.isSubmitting) {
      this.close();
    }
  }

  close(): void {
    if (this.isSubmitting) {
      return;
    }
    this.bugReportService.close();
  }

  onGithubUsernameChange(): void {
    const cleaned = this.cleanGithubHandle(this.githubUsername);
    if (cleaned !== this.lastVerifiedHandle) {
      this.githubLookupState = "idle";
      this.githubLookupResult = null;
    }
  }

  verifyGithubUsername(): void {
    const cleaned = this.cleanGithubHandle(this.githubUsername);
    if (!cleaned) {
      this.githubLookupState = "idle";
      this.githubLookupResult = null;
      this.lastVerifiedHandle = "";
      return;
    }
    if (
      cleaned === this.lastVerifiedHandle &&
      this.githubLookupState !== "error"
    ) {
      return;
    }

    this.githubLookupState = "checking";
    this.githubLookupResult = null;
    this.cdr.detectChanges();

    this.subs.push(
      this.bugReportService.lookupGithubUser(cleaned).subscribe({
        next: (res) => {
          this.lastVerifiedHandle = cleaned;
          if (res?.exists) {
            this.githubLookupState = "found";
            this.githubLookupResult = res;
          } else {
            this.githubLookupState = "not_found";
            this.githubLookupResult = res;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.lastVerifiedHandle = cleaned;
          if (err?.status === 404 || err?.status === 400) {
            this.githubLookupState = "not_found";
          } else {
            this.githubLookupState = "error";
          }
          this.githubLookupResult = null;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  private cleanGithubHandle(value: string): string {
    return (value || "").trim().replace(/^@+/, "");
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input?.files && input.files.length > 0) {
      this.addScreenshotFiles(Array.from(input.files));
      input.value = "";
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.addScreenshotFiles(Array.from(files));
    }
  }

  onPaste(event: ClipboardEvent): void {
    const items = event.clipboardData?.items;
    if (!items) {
      return;
    }
    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          imageFiles.push(file);
        }
      }
    }
    if (imageFiles.length > 0) {
      event.preventDefault();
      this.addScreenshotFiles(imageFiles);
    }
  }

  addScreenshotFiles(files: File[]): void {
    this.screenshotError = "";
    for (const file of files) {
      if (this.screenshots.length >= MAX_SCREENSHOTS) {
        this.screenshotError = this.translationService.translate(
          "BUG_REPORT_ERR_MAX_SCREENSHOTS",
          { max: MAX_SCREENSHOTS },
        );
        break;
      }
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        this.screenshotError = this.translationService.translate(
          "BUG_REPORT_ERR_IMAGE_TYPE",
        );
        continue;
      }
      if (file.size > MAX_SCREENSHOT_BYTES) {
        this.screenshotError = this.translationService.translate(
          "BUG_REPORT_ERR_IMAGE_SIZE",
        );
        continue;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        const base64Idx = dataUrl.indexOf("base64,");
        const dataBase64 =
          base64Idx >= 0 ? dataUrl.slice(base64Idx + 7) : dataUrl;
        this.screenshots.push({
          filename:
            file.name || `screenshot-${this.screenshots.length + 1}.png`,
          contentType: file.type,
          dataBase64,
          previewUrl: dataUrl,
          sizeBytes: file.size,
        });
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  removeScreenshot(index: number): void {
    this.screenshots.splice(index, 1);
    this.screenshotError = "";
  }

  toggleLogsPreview(): void {
    this.showLogsPreview = !this.showLogsPreview;
  }

  get canSubmit(): boolean {
    if (this.isSubmitting) {
      return false;
    }
    if (!this.title.trim() || !this.body.trim()) {
      return false;
    }
    if (this.githubLookupState === "not_found") {
      return false;
    }
    return true;
  }

  submit(): void {
    if (!this.canSubmit) {
      return;
    }

    const cleanedHandle = this.cleanGithubHandle(this.githubUsername);
    this.bugReportService.saveGithubUsername(cleanedHandle);

    this.isSubmitting = true;
    this.submitError = "";
    this.cdr.detectChanges();

    this.subs.push(
      this.bugReportService
        .submitBugReport({
          title: this.title.trim(),
          body: this.body.trim(),
          githubUsername: cleanedHandle || undefined,
          includeLogs: this.includeLogs,
          logs: this.includeLogs ? this.scrubbedLogs : "",
          screenshots: this.screenshots.map((s) => ({
            filename: s.filename,
            contentType: s.contentType,
            dataBase64: s.dataBase64,
          })),
        })
        .subscribe({
          next: (res) => {
            this.isSubmitting = false;
            if (res?.ok && res.issueNumber) {
              this.createdIssueNumber = res.issueNumber;
              this.createdIssueUrl = res.issueUrl || "";
            } else {
              this.submitError =
                res?.error ||
                this.translationService.translate("BUG_REPORT_ERR_SUBMIT");
            }
            this.cdr.detectChanges();
          },
          error: (err) => {
            this.isSubmitting = false;
            this.submitError =
              err?.error?.error ||
              err?.message ||
              this.translationService.translate("BUG_REPORT_ERR_SUBMIT");
            this.cdr.detectChanges();
          },
        }),
    );
  }

  copyIssueUrl(): void {
    if (!this.createdIssueUrl || typeof navigator === "undefined") {
      return;
    }
    navigator.clipboard?.writeText(this.createdIssueUrl).then(() => {
      this.linkCopied = true;
      this.cdr.detectChanges();
    });
  }
}
