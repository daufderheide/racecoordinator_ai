import { CommonModule } from "@angular/common";
import { Component, input, output } from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";

import { DiffReviewController } from "./diff-review.controller";

@Component({
  standalone: true,
  selector: "app-editor-diff-banner",
  imports: [CommonModule, TranslatePipe],
  host: {
    "[style.display]": "controller().isReviewing ? 'block' : 'none'",
  },
  template: `
    @if (controller().isReviewing) {
      <div
        class="diff-review-banner"
        id="editor-diff-review-banner"
        role="region"
      >
        <div class="diff-banner-left">
          <span class="material-icons diff-banner-icon">difference</span>
          <div class="diff-banner-text">
            <span class="diff-banner-title">{{
              "ASSISTANT_DIFF_BANNER_TITLE" | translate
            }}</span>
            <span class="diff-banner-summary">
              {{
                "ASSISTANT_DIFF_BANNER_COUNTS"
                  | translate
                    : {
                        accepted: controller().acceptedCount,
                        rejected: controller().rejectedCount,
                        pending: controller().pendingCount,
                      }
              }}
            </span>
          </div>
        </div>
        <div class="diff-banner-actions">
          <button
            type="button"
            id="diff-accept-all-btn"
            class="diff-btn secondary"
            (click)="acceptAll.emit()"
          >
            <span class="material-icons">done_all</span>
            <span>{{ "ASSISTANT_DIFF_ACCEPT_ALL" | translate }}</span>
          </button>
          <button
            type="button"
            id="diff-reject-all-btn"
            class="diff-btn danger-ghost"
            (click)="rejectAll.emit()"
          >
            <span class="material-icons">close</span>
            <span>{{ "ASSISTANT_DIFF_REJECT_ALL" | translate }}</span>
          </button>
          <button
            type="button"
            id="diff-cancel-btn"
            class="diff-btn secondary"
            (click)="cancel.emit()"
          >
            <span>{{ "ASSISTANT_DIFF_CANCEL" | translate }}</span>
          </button>
          <button
            type="button"
            id="diff-finish-btn"
            class="diff-btn primary"
            (click)="finish.emit()"
          >
            <span class="material-icons">check</span>
            <span>{{
              "ASSISTANT_DIFF_FINISH"
                | translate: { count: controller().acceptedCount }
            }}</span>
          </button>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .diff-review-banner {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 14px;
        margin-bottom: 12px;
        border-radius: 8px;
        background: rgba(56, 189, 248, 0.12);
        border: 1px solid rgba(56, 189, 248, 0.45);
        color: #f8fafc;
      }
      .diff-banner-left {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .diff-banner-icon {
        font-size: 22px;
        color: #38bdf8;
      }
      .diff-banner-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .diff-banner-title {
        font-weight: 600;
        font-size: 0.95rem;
      }
      .diff-banner-summary {
        font-size: 0.8rem;
        color: #cbd5e1;
      }
      .diff-banner-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .diff-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 0.85rem;
        font-weight: 500;
        cursor: pointer;
        border: 1px solid transparent;
        transition:
          background 0.15s ease,
          border-color 0.15s ease;
      }
      .diff-btn .material-icons {
        font-size: 16px;
      }
      .diff-btn.primary {
        background: #0284c7;
        color: #ffffff;
        border-color: #38bdf8;
      }
      .diff-btn.primary:hover {
        background: #0369a1;
      }
      .diff-btn.secondary {
        background: rgba(15, 23, 42, 0.65);
        color: #e2e8f0;
        border-color: rgba(148, 163, 184, 0.35);
      }
      .diff-btn.secondary:hover {
        background: rgba(56, 189, 248, 0.15);
      }
      .diff-btn.danger-ghost {
        background: transparent;
        color: #ef4444;
      }
      .diff-btn.danger-ghost:hover {
        background: rgba(239, 68, 68, 0.15);
      }
    `,
  ],
})
export class EditorDiffBannerComponent {
  controller = input.required<DiffReviewController>();
  acceptAll = output<void>();
  rejectAll = output<void>();
  cancel = output<void>();
  finish = output<void>();
}
